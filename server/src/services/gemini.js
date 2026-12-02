/**
 * @fileoverview Google Gemini AI client wrapper with timeout, retry, and sanitized error handling.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { config as defaultConfig } from "../config.js";
import {
  DEFAULT_GEMINI_TRANSLATE_TIMEOUT_MS,
  ERROR_CODES,
  ERROR_MESSAGES,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_TEMPERATURE,
  normalizeLanguage,
} from "../constants.js";
import { AppError } from "../errors/AppError.js";
import { logger } from "../utils/logger.js";
import { buildDecodeSystemInstruction, buildTranslatePrompt } from "./prompts.js";
import { extractAndParseJson } from "./jsonExtractor.js";
import { validateNoticeResponse } from "./validation.js";

/** @typedef {import("../../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../../shared/noticeSchema.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../../../shared/noticeSchema.js").ServerConfig} ServerConfig */

/**
 * Races an async operation against a timeout, cleaning up timers afterwards.
 *
 * @template T
 * @param {Promise<T>} promise - Promise to wrap.
 * @param {number} timeoutMs - Timeout duration in milliseconds.
 * @returns {Promise<T>} Resolved promise value.
 */
function withTimeout(promise, timeoutMs) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = /** @type {Error & { code?: string }} */ (
        new Error(`Gemini API call timed out after ${timeoutMs} ms.`)
      );
      err.code = ERROR_CODES.TIMEOUT;
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * Determines whether a failed Gemini call should be retried once.
 *
 * @param {any} err - Error caught from first attempt.
 * @returns {boolean} True for timeouts, JSON parse errors, or transient 5xx/network failures.
 */
function isRetryableGeminiError(err) {
  if (!err) return false;
  return Boolean(
    err.code === ERROR_CODES.TIMEOUT ||
    err instanceof SyntaxError ||
    (err.status && err.status >= 500) ||
    (err.message && /5\d{2}|fetch|timeout|network|json/i.test(err.message))
  );
}

/**
 * Builds multipart parts array for Gemini text and inline binary uploads.
 *
 * @param {string | undefined} text - Notice text input.
 * @param {{ buffer?: Buffer, mimetype?: string } | undefined} file - Uploaded document.
 * @returns {Array<Record<string, any>>} Gemini content parts array.
 */
function buildDecodeParts(text, file) {
  const parts = [];
  if (text) parts.push({ text: `<notice_text>\n${text}\n</notice_text>` });
  if (file?.buffer) {
    parts.push({
      inlineData: {
        data: file.buffer.toString("base64"),
        mimeType: file.mimetype,
      },
    });
  }
  return parts;
}

/**
 * Instantiates a JSON-mode Gemini generative model.
 *
 * @param {(apiKey: string) => any} clientFactory - Gemini SDK client factory.
 * @param {ServerConfig} config - Server configuration.
 * @param {string} [systemInstruction] - Optional system prompt.
 * @returns {any} GenerativeModel instance.
 */
function createJsonModel(clientFactory, config, systemInstruction) {
  /** @type {import("@google/generative-ai").ModelParams} */
  const modelParams = {
    model: config.geminiModel,
    generationConfig: {
      temperature: GEMINI_TEMPERATURE,
      maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
      responseMimeType: "application/json",
    },
  };
  if (systemInstruction) modelParams.systemInstruction = systemInstruction;
  return clientFactory(config.geminiApiKey).getGenerativeModel(modelParams);
}

/**
 * Executes a single Gemini generation call and validates the JSON response.
 *
 * @param {any} model - GenerativeModel instance.
 * @param {any} parts - Prompt text or multimodal content parts.
 * @param {number} timeoutMs - Timeout in milliseconds.
 * @param {NoticeLanguage} lang - Output language code.
 * @returns {Promise<NoticeDecodeResponse>} Validated decoded notice response.
 */
async function runDecodeAttempt(model, parts, timeoutMs, lang) {
  const result = await withTimeout(model.generateContent(parts), timeoutMs);
  const parsed = extractAndParseJson(result.response.text(), lang);
  return validateNoticeResponse(parsed);
}

/** @param {unknown} err */
function resolveErrorCode(err) {
  return err && typeof err === "object" && "code" in err ? String(err.code) : "ERR";
}

/**
 * Executes decode attempt with one retry for transient failures.
 *
 * @param {any} model
 * @param {any} parts
 * @param {number} timeoutMs
 * @param {NoticeLanguage} lang
 */
async function decodeWithRetry(model, parts, timeoutMs, lang) {
  try {
    return await runDecodeAttempt(model, parts, timeoutMs, lang);
  } catch (firstErr) {
    logger.warn("Gemini decode attempt 1 failed", { code: resolveErrorCode(firstErr) });
    if (!isRetryableGeminiError(firstErr)) {
      throw firstErr;
    }
    try {
      return await runDecodeAttempt(model, parts, timeoutMs, lang);
    } catch (secondErr) {
      logger.error("Gemini decode attempt 2 failed", { code: resolveErrorCode(secondErr) });
      throw secondErr;
    }
  }
}

/**
 * Calls Gemini to decode notice text or multimodal documents with timeout, single retry,
 * and strict sanitized errors that never expose API keys or raw internals.
 *
 * @param {object} params - Decode request payload.
 * @param {string} [params.text] - Pasted notice text.
 * @param {Express.Multer.File} [params.file] - Uploaded notice document.
 * @param {string} [params.lang="en"] - Desired output language.
 * @param {ServerConfig} [params.config] - Config override for testing.
 * @param {(apiKey: string) => any} [params.clientFactory] - Optional Gemini client constructor factory.
 * @returns {Promise<NoticeDecodeResponse>} Validated decoded notice response.
 */
export async function decodeNoticeWithGemini({
  text,
  file,
  lang = "en",
  config = defaultConfig,
  clientFactory = (apiKey) => new GoogleGenerativeAI(apiKey),
}) {
  if (!config.geminiApiKey) {
    throw new AppError(
      503,
      ERROR_CODES.SERVICE_UNCONFIGURED,
      "Notice analysis is unavailable because the service is not configured."
    );
  }
  const normalizedLang = normalizeLanguage(lang);
  const model = createJsonModel(
    clientFactory,
    config,
    buildDecodeSystemInstruction(normalizedLang)
  );
  const parts = buildDecodeParts(text, file);
  const timeoutMs = config.geminiTimeoutMs || 60000;

  try {
    return await decodeWithRetry(model, parts, timeoutMs, normalizedLang);
  } catch {
    throw new AppError(503, ERROR_CODES.ANALYSIS_UNAVAILABLE, ERROR_MESSAGES.ANALYSIS_UNAVAILABLE);
  }
}

/**
 * Translates an existing decoded notice result into a target language using Gemini.
 *
 * @param {object} params - Translation input payload.
 * @param {NoticeDecodeResponse} params.noticeData - Existing notice result.
 * @param {string} params.targetLang - Target language code ('en' | 'bn' | 'hi').
 * @param {ServerConfig} [params.config] - Config override for testing.
 * @param {(apiKey: string) => any} [params.clientFactory] - Optional Gemini client constructor factory.
 * @returns {Promise<NoticeDecodeResponse>} Validated translated notice response.
 */
export async function translateNoticeWithGemini({
  noticeData,
  targetLang,
  config = defaultConfig,
  clientFactory = (apiKey) => new GoogleGenerativeAI(apiKey),
}) {
  if (!noticeData || typeof noticeData !== "object") {
    throw new AppError(400, ERROR_CODES.INVALID_NOTICE_DATA, "Invalid noticeData for translation");
  }
  if (!config.geminiApiKey) {
    throw new AppError(
      503,
      ERROR_CODES.SERVICE_UNCONFIGURED,
      "Translation is unavailable because the service is not configured."
    );
  }

  const lang = normalizeLanguage(targetLang);
  const model = createJsonModel(clientFactory, config);

  try {
    const prompt = buildTranslatePrompt(noticeData, lang);
    const result = await withTimeout(
      model.generateContent(prompt),
      DEFAULT_GEMINI_TRANSLATE_TIMEOUT_MS
    );
    const parsed = extractAndParseJson(result.response.text(), lang);
    Object.assign(parsed, {
      verdict: noticeData.verdict,
      urgency: noticeData.urgency,
      deadline: noticeData.deadline,
      daysRemaining: noticeData.daysRemaining,
    });
    return validateNoticeResponse(parsed);
  } catch (err) {
    if (err instanceof AppError) throw err;
    const errCode = err && typeof err === "object" && "code" in err ? String(err.code) : "ERR";
    logger.error("Gemini translation failed", { code: errCode });
    throw new AppError(
      503,
      ERROR_CODES.TRANSLATION_UNAVAILABLE,
      ERROR_MESSAGES.TRANSLATION_UNAVAILABLE
    );
  }
}
