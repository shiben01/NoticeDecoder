import { Router } from "express";
import { z } from "zod";
import { SimpleLRU } from "../lruCache.js";
import {
  ERROR_CODES,
  ERROR_MESSAGES,
  LIMITS,
  TTS_CACHE_MAX_ENTRIES,
  TTS_CHUNK_MAX_LENGTH,
  TTS_CONCURRENCY,
  normalizeLanguage,
} from "../constants.js";
import { AppError } from "../errors/AppError.js";
import { logger } from "../utils/logger.js";

/**
 * Splits a long sentence cleanly on whitespace boundaries without exceeding maxLength.
 *
 * @param {string} sentence - Input sentence exceeding maxLength.
 * @param {number} maxLength - Maximum chunk size.
 * @param {string[]} chunks - Target array receiving finalized chunks.
 * @returns {string} Trailing partial chunk.
 */
function splitLongSentenceWords(sentence, maxLength, chunks) {
  let current = "";
  for (const word of sentence.split(/\s+/)) {
    const candidate = (current ? `${current} ` : "") + word;
    if (candidate.length <= maxLength) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = word;
    }
  }
  return current;
}

/**
 * Splits long text into ordered sentence chunks bounded by maxLength without splitting words.
 *
 * @param {string} text - Clean prose text to chunk.
 * @param {number} [maxLength=160] - Maximum character length per chunk.
 * @returns {string[]} Array of speakable chunks.
 */
export function chunkTextForTTS(text, maxLength = TTS_CHUNK_MAX_LENGTH) {
  if (!text) return [];
  const sentences = text
    .replace(/([।?!;.\n]+)/g, "$1|")
    .split("|")
    .map((segment) => segment.trim())
    .filter(Boolean);

  /** @type {string[]} */
  const chunks = [];
  let current = "";
  for (const sentence of sentences) {
    const candidate = (current ? `${current} ` : "") + sentence;
    if (candidate.length <= maxLength) {
      current = candidate;
      continue;
    }
    if (current) chunks.push(current);
    current =
      sentence.length <= maxLength ? sentence : splitLongSentenceWords(sentence, maxLength, chunks);
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Fetches ordered MP3 audio buffers for TTS chunks using bounded worker concurrency.
 *
 * @param {string[]} chunks - Ordered text chunks.
 * @param {'en' | 'bn' | 'hi'} lang - Language code.
 * @param {typeof fetch} fetchImpl - Fetch implementation for network or mocking.
 * @returns {Promise<Buffer>} Combined MP3 audio buffer.
 */
async function synthesizeTtsChunks(chunks, lang, fetchImpl) {
  const results = new Array(chunks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < chunks.length) {
      const idx = nextIndex++;
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(chunks[idx])}`;
      const res = await fetchImpl(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        },
      });
      if (!res.ok) throw new Error(`TTS provider responded with status ${res.status}`);
      results[idx] = Buffer.from(await res.arrayBuffer());
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(TTS_CONCURRENCY, chunks.length) }, () => worker())
  );
  return Buffer.concat(results);
}

const TTS_BODY_SCHEMA = z.object({
  text: z
    .string({ error: "Missing 'text' in request body." })
    .trim()
    .min(1, "Missing 'text' in request body."),
  lang: z.string().optional(),
});

/**
 * Builds the POST /api/tts handler with cache lookup and upstream fallback synthesis.
 *
 * @param {typeof fetch} fetchImpl - Fetch function.
 * @param {SimpleLRU} cache - Audio buffer cache.
 * @returns {import("express").RequestHandler} Express handler.
 */
function makeTtsPostHandler(fetchImpl, cache) {
  return async (req, res, next) => {
    try {
      const parsedBody = TTS_BODY_SCHEMA.safeParse(req.body || {});
      if (!parsedBody.success) {
        throw new AppError(400, ERROR_CODES.BAD_REQUEST, "Missing 'text' in request body.");
      }
      const rawText = parsedBody.data.text;
      const lang = normalizeLanguage(parsedBody.data.lang);
      if (rawText.length > LIMITS.MAX_TTS_LENGTH) {
        throw new AppError(
          400,
          ERROR_CODES.BAD_REQUEST,
          `Text exceeds the ${LIMITS.MAX_TTS_LENGTH} character limit for TTS audio synthesis.`
        );
      }

      const cacheKey = `${lang}:${rawText}`;
      const cached = cache.get(cacheKey);
      if (cached) {
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Content-Length", cached.length);
        res.setHeader("X-Cache", "HIT");
        return res.send(cached);
      }

      const chunks = chunkTextForTTS(rawText, TTS_CHUNK_MAX_LENGTH);
      if (chunks.length === 0) {
        throw new AppError(400, ERROR_CODES.BAD_REQUEST, "Text has no pronounceable content.");
      }

      const audio = await synthesizeTtsChunks(chunks, lang, fetchImpl);
      cache.set(cacheKey, audio);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", audio.length);
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      res.setHeader("Accept-Ranges", "bytes");
      return res.send(audio);
    } catch (err) {
      if (err instanceof AppError) return next(err);
      const reason = err instanceof Error ? err.message : "Unknown error";
      logger.error("TTS fallback failed", { reason });
      return next(new AppError(503, ERROR_CODES.TTS_UNAVAILABLE, ERROR_MESSAGES.TTS_UNAVAILABLE));
    }
  };
}

/**
 * Creates the TTS fallback proxy router with caching and rate limiting.
 *
 * @param {object} deps - Route dependencies.
 * @param {import("express").RequestHandler} deps.ttsLimiter - Stricter rate limiter middleware.
 * @param {typeof fetch} [deps.fetchImpl=fetch] - Fetch implementation (injectable for tests).
 * @param {SimpleLRU} [deps.cache] - Optional cache override for isolated tests.
 * @returns {import("express").Router} Express router mounted at /api/tts.
 */
export function createTtsRouter({
  ttsLimiter,
  fetchImpl = globalThis.fetch,
  cache = new SimpleLRU(TTS_CACHE_MAX_ENTRIES),
}) {
  const router = Router();
  router.post("/", ttsLimiter, makeTtsPostHandler(fetchImpl, cache));
  return router;
}
