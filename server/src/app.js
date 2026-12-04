import express from "express";
import compression from "compression";
import path from "path";
import { fileURLToPath } from "url";
import { config as defaultConfig } from "./config.js";
import { JSON_BODY_LIMIT } from "./constants.js";
import { createSecurityMiddleware } from "./middleware/security.js";
import { createCorsMiddleware } from "./middleware/cors.js";
import { createRateLimiters } from "./middleware/rateLimit.js";
import { createUploadMiddleware } from "./middleware/upload.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createHealthRouter } from "./routes/health.js";
import { createSamplesRouter } from "./routes/samples.js";
import { createTtsRouter } from "./routes/tts.js";
import { createDecodeRouters } from "./routes/decode.js";
import { decodeNoticeWithGemini, translateNoticeWithGemini } from "./services/gemini.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @typedef {import("../../shared/noticeSchema.js").ServerConfig} ServerConfig */

/**
 * Mounts production static asset serving and SPA index.html fallback (non-/api routes).
 *
 * @param {import("express").Express} app - Express application instance.
 * @param {string} [staticDirOverride] - Optional custom static directory path.
 * @returns {void}
 */
function configureStaticFrontend(app, staticDirOverride) {
  const distPath = staticDirOverride || path.resolve(__dirname, "../../client/dist");
  const indexHtmlPath = path.resolve(distPath, "index.html");
  app.use(
    "/assets",
    express.static(path.join(distPath, "assets"), { maxAge: "1y", immutable: true })
  );
  app.use(
    express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        }
      },
    })
  );
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    return res.sendFile(indexHtmlPath);
  });
}

/**
 * Constructs and configures the Express application without binding a TCP port.
 * Dependencies are injectable to support clean, offline unit testing with Supertest.
 *
 * @param {object} [options={}] - Optional overrides for config, services, rate limits, and static paths.
 * @param {ServerConfig} [options.config] - Validated server config object.
 * @param {Function} [options.decodeNotice] - Custom notice decoder service.
 * @param {Function} [options.translateNotice] - Custom notice translator service.
 * @param {typeof fetch} [options.ttsFetch] - Fetch function used by TTS fallback route.
 * @param {number} [options.rateLimitMax] - Optional general API rate limit override.
 * @param {number} [options.decodeRateLimitMax] - Optional decode/translate rate limit override.
 * @param {number} [options.ttsRateLimitMax] - Optional TTS route rate limit override.
 * @param {string} [options.staticDir] - Optional built client directory override for production mode.
 * @returns {import("express").Express} Configured Express application instance.
 */
export function createApp(options = {}) {
  const cfg = options.config || defaultConfig;
  const app = express();
  app.set("trust proxy", 1);
  const { globalLimiter, decodeLimiter, ttsLimiter } = createRateLimiters({
    rateLimitMax: options.rateLimitMax ?? cfg.rateLimitMax,
    decodeRateLimitMax: options.decodeRateLimitMax,
    ttsRateLimitMax: options.ttsRateLimitMax ?? cfg.ttsRateLimitMax,
  });

  app.use((_req, res, next) => {
    res.setTimeout(Math.max(75000, (cfg.geminiTimeoutMs || 60000) + 15000));
    next();
  });
  app.use(createSecurityMiddleware());
  app.use(compression());
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));
  app.use("/api", createCorsMiddleware(cfg.clientOrigin));
  app.use("/api", globalLimiter);

  const upload = createUploadMiddleware();
  const { decodeRouter, translateRouter } = createDecodeRouters({
    upload,
    decodeNotice: options.decodeNotice || decodeNoticeWithGemini,
    translateNotice: options.translateNotice || translateNoticeWithGemini,
    config: cfg,
  });

  app.use("/api/health", createHealthRouter(cfg));
  app.use("/api/samples", createSamplesRouter());
  app.use("/api/tts", createTtsRouter({ ttsLimiter, fetchImpl: options.ttsFetch }));
  app.use("/api/decode", decodeLimiter, decodeRouter);
  app.use("/api/translate", decodeLimiter, translateRouter);

  if (cfg.isProduction) {
    configureStaticFrontend(app, options.staticDir);
  }
  app.use("/api", notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
