import rateLimit from "express-rate-limit";
import {
  DEFAULT_RATE_LIMIT_MAX,
  DEFAULT_TTS_RATE_LIMIT_MAX,
  ERROR_CODES,
  ERROR_MESSAGES,
  RATE_LIMIT_WINDOW_MS,
} from "../constants.js";

/**
 * Creates Express rate-limiting middlewares for general API and TTS routes.
 *
 * @param {object} [options={}] - Rate limiter overrides.
 * @param {number} [options.rateLimitMax] - Maximum general API requests per window.
 * @param {number} [options.ttsRateLimitMax] - Maximum TTS requests per window.
 * @returns {{
 *   globalLimiter: import("express").RequestHandler,
 *   ttsLimiter: import("express").RequestHandler
 * }} Configured Express rate limiters.
 */
export function createRateLimiters(options = {}) {
  const globalMax = options.rateLimitMax ?? DEFAULT_RATE_LIMIT_MAX;
  const ttsMax = options.ttsRateLimitMax ?? DEFAULT_TTS_RATE_LIMIT_MAX;

  const globalLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: globalMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: ERROR_MESSAGES.RATE_LIMITED,
      code: ERROR_CODES.RATE_LIMITED,
    },
  });

  const ttsLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: ttsMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: ERROR_MESSAGES.TTS_RATE_LIMITED,
      code: ERROR_CODES.TTS_RATE_LIMITED,
    },
  });

  return { globalLimiter, ttsLimiter };
}
