import { Router } from "express";
import { z } from "zod";
import { detectFileType } from "../fileValidator.js";
import { SimpleLRU } from "../lruCache.js";
import { SAMPLE_NOTICES } from "../sampleNotices.js";
import { validateNoticeResponse } from "../services/validation.js";
import { findMatchingSampleTranslation, matchDemoSampleKey } from "../services/demoMatcher.js";
import {
  ERROR_CODES,
  ERROR_MESSAGES,
  LIMITS,
  TRANSLATION_CACHE_MAX_ENTRIES,
  normalizeLanguage,
} from "../constants.js";
import { AppError } from "../errors/AppError.js";
import { logger } from "../utils/logger.js";

/** @typedef {import("../../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../../shared/noticeSchema.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../../../shared/noticeSchema.js").ServerConfig} ServerConfig */

const DECODE_BODY_SCHEMA = z
  .object({
    text: z.string({ error: "Field 'text' must be a string." }).optional(),
    lang: z.string({ error: "Field 'lang' must be a string." }).optional(),
  })
  .passthrough();

const TRANSLATE_BODY_SCHEMA = z.object({
  noticeData: z.record(z.string(), z.any()),
  targetLang: z.string().optional(),
});

/**
 * Validates decode request inputs and verifies file header magic numbers.
 *
 * @param {string} text - Trimmed text body.
 * @param {Express.Multer.File | undefined} file - Uploaded file buffer.
 * @returns {void}
 */
function assertValidDecodeInput(text, file) {
  if (!file && !text) {
    throw new AppError(400, ERROR_CODES.NO_INPUT, ERROR_MESSAGES.NO_NOTICE_PROVIDED);
  }
  if (text && text.length > LIMITS.MAX_TEXT_LENGTH) {
    throw new AppError(400, ERROR_CODES.TEXT_TOO_LONG, ERROR_MESSAGES.TEXT_TOO_LONG);
  }
  if (!file) return;

  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError(400, ERROR_CODES.EMPTY_FILE, ERROR_MESSAGES.EMPTY_FILE);
  }

  const detectedMime = detectFileType(file.buffer);
  if (!detectedMime) {
    throw new AppError(400, ERROR_CODES.INVALID_FILE_TYPE, ERROR_MESSAGES.INVALID_FILE_TYPE);
  }
  file.mimetype = detectedMime;
}

/**
 * Builds the POST /api/decode route handler.
 *
 * @param {Function} decodeNotice - AI decoder service function.
 * @param {ServerConfig} config - Validated server config.
 * @returns {import("express").RequestHandler} Express request handler.
 */
function makeDecodeHandler(decodeNotice, config) {
  return async (req, res, next) => {
    try {
      const file = req.file;
      const parsedBody = DECODE_BODY_SCHEMA.safeParse(req.body || {});
      if (!parsedBody.success) {
        throw new AppError(400, ERROR_CODES.BAD_REQUEST, "Invalid request payload for decode.");
      }
      const text = parsedBody.data.text ? parsedBody.data.text.trim() : "";
      const lang = normalizeLanguage(parsedBody.data.lang);
      assertValidDecodeInput(text, file);

      if (config.demoMode) {
        const matchKey = matchDemoSampleKey(text, file);
        const sampleEntry = SAMPLE_NOTICES[matchKey] || SAMPLE_NOTICES.tax;
        const sampleData = sampleEntry.data[lang] || SAMPLE_NOTICES.tax.data[lang];
        const validated = validateNoticeResponse(JSON.parse(JSON.stringify(sampleData)));
        return res.json({
          ...validated,
          _demo: true,
          _model: `${config.geminiModel} (Demo Mode)`,
        });
      }

      const decoded = await decodeNotice({ text, file, lang, config });
      return res.json({ ...decoded, _demo: false, _model: config.geminiModel });
    } catch (err) {
      if (err instanceof AppError) return next(err);
      const errCode =
        err && typeof err === "object" && "code" in err ? String(err.code) : "UNKNOWN";
      logger.error("Decode analysis failure", { code: errCode });
      return next(
        new AppError(503, ERROR_CODES.ANALYSIS_UNAVAILABLE, ERROR_MESSAGES.ANALYSIS_UNAVAILABLE)
      );
    }
  };
}

/**
 * Builds a deterministic LRU key for cached notice translations.
 *
 * @param {NoticeDecodeResponse} noticeData - Source notice response.
 * @param {NoticeLanguage} lang - Target language code.
 * @returns {string} Cache key string.
 */
function buildTranslationCacheKey(noticeData, lang) {
  const ref = noticeData.referenceNumber || "";
  const title = (noticeData.noticeTitle || "").slice(0, 30);
  const summary = (noticeData.simpleSummary || "").slice(0, 50);
  return `${lang}:${ref}:${title}:${summary}`;
}

/**
 * Resolves a translated notice from demo samples, cache, or the Gemini translator.
 *
 * @param {object} params - Translation resolution inputs.
 * @param {NoticeDecodeResponse} params.noticeData - Existing notice result.
 * @param {string} params.targetLang - Requested target language.
 * @param {ServerConfig} params.config - Server config.
 * @param {SimpleLRU} params.translationCache - Translation cache instance.
 * @param {Function} params.translateNotice - AI translation service function.
 * @returns {Promise<NoticeDecodeResponse>} Translated notice response.
 */
async function resolveTranslationPayload({
  noticeData,
  targetLang,
  config,
  translationCache,
  translateNotice,
}) {
  const lang = normalizeLanguage(targetLang);
  if (config.demoMode || noticeData._demo) {
    const sampleMatch = findMatchingSampleTranslation(noticeData, lang, config.geminiModel);
    if (sampleMatch) return sampleMatch;
  }

  const cacheKey = buildTranslationCacheKey(noticeData, lang);
  const cached = translationCache.get(cacheKey);
  if (cached) return { ...cached, _cached: true };
  if (config.demoMode) return { ...noticeData, _demo: true };

  const translated = await translateNotice({
    noticeData,
    targetLang: lang,
    config,
  });
  translationCache.set(cacheKey, translated);
  return { ...translated, _demo: false, _model: config.geminiModel };
}

/**
 * Builds the POST /api/translate route handler.
 *
 * @param {Function} translateNotice - AI translator service function.
 * @param {ServerConfig} config - Validated server config.
 * @param {SimpleLRU} translationCache - In-memory translation LRU cache.
 * @returns {import("express").RequestHandler} Express request handler.
 */
function makeTranslateHandler(translateNotice, config, translationCache) {
  return async (req, res, next) => {
    try {
      const parsedBody = TRANSLATE_BODY_SCHEMA.safeParse(req.body || {});
      if (!parsedBody.success) {
        throw new AppError(
          400,
          ERROR_CODES.INVALID_NOTICE_DATA,
          "Missing or invalid 'noticeData' in request body."
        );
      }
      const { noticeData, targetLang } = parsedBody.data;

      const payload = await resolveTranslationPayload({
        noticeData: /** @type {NoticeDecodeResponse} */ (noticeData),
        targetLang: targetLang || "en",
        config,
        translationCache,
        translateNotice,
      });
      return res.json(payload);
    } catch (err) {
      if (err instanceof AppError) return next(err);
      const errCode =
        err && typeof err === "object" && "code" in err ? String(err.code) : "UNKNOWN";
      logger.error("Translation failure", { code: errCode });
      return next(
        new AppError(
          503,
          ERROR_CODES.TRANSLATION_UNAVAILABLE,
          ERROR_MESSAGES.TRANSLATION_UNAVAILABLE
        )
      );
    }
  };
}

/**
 * Builds routers handling POST /api/decode and POST /api/translate.
 *
 * @param {object} deps - Route dependencies.
 * @param {import("multer").Multer} deps.upload - Multer upload middleware.
 * @param {Function} deps.decodeNotice - AI decode function.
 * @param {Function} deps.translateNotice - AI translation function.
 * @param {ServerConfig} deps.config - Validated server config.
 * @returns {{ decodeRouter: import("express").Router, translateRouter: import("express").Router }}
 */
export function createDecodeRouters({ upload, decodeNotice, translateNotice, config }) {
  const decodeRouter = Router();
  const translateRouter = Router();
  const translationCache = new SimpleLRU(TRANSLATION_CACHE_MAX_ENTRIES);

  decodeRouter.post("/", upload.single("file"), makeDecodeHandler(decodeNotice, config));
  translateRouter.post("/", makeTranslateHandler(translateNotice, config, translationCache));

  return { decodeRouter, translateRouter };
}
