import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { config } from "./config.js";
import { SAMPLE_NOTICES } from "./sampleNotices.js";
import {
  decodeNoticeWithGemini,
  validateNoticeResponse,
  translateNoticeWithGemini,
} from "./gemini.js";
import { detectFileType } from "./fileValidator.js";
import { SimpleLRU } from "./lruCache.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT, 10) || config.port || 5000;

// Security Headers (disable CSP so fonts, media, and video streams load properly)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  })
);

// Stricter CORS configuration
const configuredOrigins = (config.clientOrigin || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

function isLocalhost(origin) {
  try {
    const url = new URL(origin);
    return (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (curl, mobile apps, same-origin, internal calls)
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.trim().replace(/\/$/, "");
      if (configuredOrigins.includes(normalized)) {
        return callback(null, true);
      }
      // Allow localhost in all environments (essential for local dev & single-service production on localhost)
      if (isLocalhost(normalized)) {
        return callback(null, true);
      }
      const corsErr = new Error("CORS origin not allowed");
      corsErr.status = 403;
      return callback(corsErr, false);
    },
    credentials: true,
  })
);

// Global Rate Limiting (120 req / 15 mins)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests from this IP, please try again after 15 minutes.",
    code: "RATE_LIMITED",
  },
});
app.use("/api/", globalLimiter);

// Stricter Rate Limiting for TTS fallback route (20 requests / 15 mins)
const ttsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many TTS audio requests from this IP, please try again later.",
    code: "TTS_RATE_LIMITED",
  },
});

// Reduced request body limits to 100kb (file uploads go through multer)
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// In-Memory Multer Setup (8MB limit, no disk storage)
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
  "image/pjpeg",
  "image/x-png",
  "application/pdf",
  "application/x-pdf",
  "application/acrobat",
  "applications/vnd.pdf",
  "text/pdf",
];

const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
  },
  fileFilter: (req, file, cb) => {
    const rawMime = (file.mimetype || "").toLowerCase().trim();
    const filename = (file.originalname || "").toLowerCase().trim();

    // 1. Direct match with supported image/PDF MIME types
    if (ALLOWED_MIME_TYPES.includes(rawMime)) {
      return cb(null, true);
    }

    // 2. Mobile browsers & file pickers often send generic/blank MIME types
    // (e.g. "application/octet-stream", "binary/octet-stream", "application/download", or "")
    const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) =>
      filename.endsWith(ext)
    );

    const isGenericMime =
      !rawMime ||
      rawMime === "application/octet-stream" ||
      rawMime === "binary/octet-stream" ||
      rawMime === "application/x-download" ||
      rawMime === "application/download";

    if (hasAllowedExtension && (isGenericMime || !rawMime)) {
      return cb(null, true);
    }

    // 3. Any file with an allowed extension (.pdf, .png, .jpg, .jpeg, .webp) from cloud/mobile pickers
    if (hasAllowedExtension) {
      return cb(null, true);
    }

    return cb(
      new Error(
        "Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice."
      )
    );
  },
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  if (config.isProduction) {
    // Production health check exposes no internal flags or model names
    return res.json({ status: "healthy" });
  }
  return res.json({
    status: "healthy",
    demoMode: config.demoMode,
    geminiConfigured: Boolean(config.geminiApiKey),
    model: config.geminiModel,
    timestamp: new Date().toISOString(),
  });
});

// Samples endpoint
app.get("/api/samples", (req, res) => {
  const lang = req.query.lang || "en";
  const safeLang = ["en", "bn", "hi"].includes(lang) ? lang : "en";

  const samples = Object.values(SAMPLE_NOTICES).map((s) => ({
    id: s.id,
    title: s.title,
    label: s.label,
    issuer: s.issuer,
    sampleText: s.sampleText,
    data: s.data[safeLang] || s.data.en,
  }));

  res.json({ samples });
});

// Helper to chunk text for TTS synthesis without splitting mid-word
function chunkTextForTTS(text, maxLength = 160) {
  if (!text) return [];
  // Split on sentence boundaries (Bengali dari, English dot, exclamation, question mark, newline)
  const sentences = text
    .replace(/([।?!;.\n]+)/g, "$1|")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    if ((currentChunk + " " + sentence).trim().length <= maxLength) {
      currentChunk = (currentChunk ? currentChunk + " " : "") + sentence;
    } else {
      if (currentChunk) chunks.push(currentChunk);
      if (sentence.length <= maxLength) {
        currentChunk = sentence;
      } else {
        const words = sentence.split(/\s+/);
        currentChunk = "";
        for (const w of words) {
          if ((currentChunk + " " + w).trim().length <= maxLength) {
            currentChunk = (currentChunk ? currentChunk + " " : "") + w;
          } else {
            if (currentChunk) chunks.push(currentChunk);
            currentChunk = w;
          }
        }
      }
    }
  }
  if (currentChunk) chunks.push(currentChunk);
  return chunks;
}

// In-memory LRU cache for TTS audio responses (max 50 entries)
const ttsCache = new SimpleLRU(50);

/**
 * Text-to-Speech proxy endpoint (POST /api/tts).
 * Accepts JSON body: { text, lang }
 * Limits text to 600 characters.
 * NOTE: This TTS provider is an unofficial fallback intended only when
 * client-side Web Speech API voices are unavailable.
 */
app.post("/api/tts", ttsLimiter, async (req, res) => {
  try {
    const rawText =
      req.body && req.body.text ? String(req.body.text).trim() : "";
    const requestedLang =
      req.body && req.body.lang ? String(req.body.lang).toLowerCase() : "en";
    const lang = ["en", "bn", "hi"].includes(requestedLang)
      ? requestedLang
      : "en";

    if (!rawText) {
      return res.status(400).json({ error: "Missing 'text' in request body." });
    }

    if (rawText.length > 600) {
      return res.status(400).json({
        error: "Text exceeds the 600 character limit for TTS audio synthesis.",
      });
    }

    const textToSpeak = rawText;
    const cacheKey = `${lang}:${textToSpeak}`;
    const cachedAudio = ttsCache.get(cacheKey);

    if (cachedAudio) {
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", cachedAudio.length);
      res.setHeader("X-Cache", "HIT");
      return res.send(cachedAudio);
    }

    const chunks = chunkTextForTTS(textToSpeak, 160);
    if (chunks.length === 0) {
      return res
        .status(400)
        .json({ error: "Text has no pronounceable content." });
    }

    // Parallel fetch chunks with concurrency limit of 3, preserving chunk order
    const chunkResults = new Array(chunks.length);
    let nextIndex = 0;

    async function fetchWorker() {
      while (nextIndex < chunks.length) {
        const idx = nextIndex++;
        const chunk = chunks[idx];
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(chunk)}`;
        const response = await fetch(url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
        });

        if (!response.ok) {
          throw new Error(
            `TTS provider responded with status ${response.status}`
          );
        }

        const arrayBuf = await response.arrayBuffer();
        chunkResults[idx] = Buffer.from(arrayBuf);
      }
    }

    const workerCount = Math.min(3, chunks.length);
    await Promise.all(Array.from({ length: workerCount }, () => fetchWorker()));

    const combinedAudio = Buffer.concat(chunkResults);
    ttsCache.set(cacheKey, combinedAudio);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", combinedAudio.length);
    res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    res.setHeader("Accept-Ranges", "bytes");

    return res.send(combinedAudio);
  } catch (err) {
    console.error("[TTS Fallback Error]", err.message);
    return res.status(503).json({
      error: "TTS service is temporarily unavailable.",
      code: "TTS_UNAVAILABLE",
    });
  }
});

// Main Decode Endpoint
app.post("/api/decode", upload.single("file"), async (req, res, next) => {
  try {
    const file = req.file;
    const text = req.body.text ? String(req.body.text).trim() : "";
    const requestedLang = req.body.lang
      ? String(req.body.lang).toLowerCase()
      : "en";
    const lang = ["en", "bn", "hi"].includes(requestedLang)
      ? requestedLang
      : "en";

    // Validate that either text or file is provided
    if (!file && !text) {
      return res.status(400).json({
        error:
          "No notice provided. Please upload a document (JPG, PNG, WEBP, PDF) or paste the notice text.",
      });
    }

    // Input limit: pasted text maximum 20,000 characters
    if (text && text.length > 20000) {
      return res.status(400).json({
        error:
          "Text exceeds the maximum limit of 20,000 characters. Please shorten the text or upload a document.",
        code: "TEXT_TOO_LONG",
      });
    }

    // Verify real file type and non-empty buffer for cloud / Drive uploads
    if (file) {
      if (!file.buffer || file.buffer.length === 0) {
        return res.status(400).json({
          error:
            "Uploaded file is empty (0 bytes). If uploading from Google Drive or cloud storage, please ensure the file is completely downloaded to your device and try again.",
          code: "EMPTY_FILE",
        });
      }

      const detectedMime = detectFileType(file.buffer, file.originalname, file.mimetype);
      if (!detectedMime) {
        return res.status(400).json({
          error:
            "Invalid file format. File header does not match expected JPEG, PNG, WEBP, or PDF format.",
          code: "INVALID_FILE_TYPE",
        });
      }
      file.mimetype = detectedMime;
    }

    // Demo Mode fallback: match bundled sample
    if (config.demoMode) {
      let matchKey = "tax";
      const searchTarget = (
        text + (file ? " " + file.originalname : "")
      ).toLowerCase();

      if (
        searchTarget.includes("certificate") ||
        searchTarget.includes("internship") ||
        searchTarget.includes("completion") ||
        searchTarget.includes("receipt") ||
        searchTarget.includes("marksheet") ||
        searchTarget.includes("degree") ||
        searchTarget.includes("acknowledgment") ||
        searchTarget.includes("resume") ||
        searchTarget.includes("cv") ||
        searchTarget.includes("biodata") ||
        searchTarget.includes("student") ||
        searchTarget.includes("bhowmik")
      ) {
        matchKey = "certificate";
      } else if (
        searchTarget.includes("cyber") ||
        searchTarget.includes("freeze") ||
        searchTarget.includes("arrest") ||
        searchTarget.includes("otp") ||
        searchTarget.includes("nodal.cybercell") ||
        searchTarget.includes("bank")
      ) {
        matchKey = "bank";
      } else if (
        searchTarget.includes("court") ||
        searchTarget.includes("summons") ||
        searchTarget.includes("judge") ||
        searchTarget.includes("pleader") ||
        searchTarget.includes("cnr")
      ) {
        matchKey = "court";
      } else if (
        searchTarget.includes("hospital") ||
        searchTarget.includes("patient") ||
        searchTarget.includes("discharge") ||
        searchTarget.includes("medical")
      ) {
        matchKey = "hospital";
      } else if (
        searchTarget.includes("electricity") ||
        searchTarget.includes("utility") ||
        searchTarget.includes("disconnection") ||
        searchTarget.includes("power") ||
        searchTarget.includes("wbsedcl")
      ) {
        matchKey = "utility";
      }

      const sampleData =
        SAMPLE_NOTICES[matchKey]?.data[lang] || SAMPLE_NOTICES.tax.data[lang];
      const validated = validateNoticeResponse(
        JSON.parse(JSON.stringify(sampleData))
      );
      return res.json({
        ...validated,
        _demo: true,
        _model: `${config.geminiModel} (Demo Mode)`,
      });
    }

    // Real Gemini Execution
    try {
      const decoded = await decodeNoticeWithGemini({ text, file, lang });
      return res.json({
        ...decoded,
        _demo: false,
        _model: config.geminiModel,
      });
    } catch (apiError) {
      // Server-side logging only without exposing internal secrets or user notice data
      console.error(
        `[Gemini Analysis Failed] Code: ${apiError.code || "UNKNOWN"} Status: ${apiError.status || 500}`
      );

      // Return sanitized user-safe error without stack traces, hints, or fake fallback data
      return res.status(503).json({
        error:
          "Notice analysis is temporarily unavailable. Please try again in a moment.",
        code: "ANALYSIS_UNAVAILABLE",
      });
    }
  } catch (err) {
    next(err);
  }
});

// Translation Endpoint for on-the-fly language switching
const translationCache = new SimpleLRU(60);

app.post("/api/translate", async (req, res, next) => {
  try {
    const { noticeData, targetLang } = req.body || {};
    if (!noticeData || typeof noticeData !== "object") {
      return res.status(400).json({
        error: "Missing or invalid 'noticeData' in request body.",
        code: "INVALID_NOTICE_DATA",
      });
    }

    const lang = ["en", "bn", "hi"].includes(targetLang) ? targetLang : "en";

    // Demo Mode handling: check if noticeData matches one of the bundled samples
    if (config.demoMode || noticeData._demo) {
      for (const sample of Object.values(SAMPLE_NOTICES)) {
        if (
          sample.data?.en?.referenceNumber === noticeData.referenceNumber ||
          sample.data?.en?.noticeTitle === noticeData.noticeTitle ||
          sample.data?.[lang]?.noticeTitle === noticeData.noticeTitle
        ) {
          const sampleData = sample.data[lang] || sample.data.en;
          const validated = validateNoticeResponse(
            JSON.parse(JSON.stringify(sampleData))
          );
          return res.json({
            ...validated,
            _demo: true,
            _model: `${config.geminiModel} (Demo Mode)`,
          });
        }
      }
    }

    // Cache check
    const cacheKey = `${lang}:${noticeData.referenceNumber || ""}:${(noticeData.noticeTitle || "").slice(0, 30)}:${(noticeData.simpleSummary || "").slice(0, 50)}`;
    const cached = translationCache.get(cacheKey);
    if (cached) {
      return res.json({ ...cached, _cached: true });
    }

    if (config.demoMode) {
      // If demo mode and unknown custom notice, return noticeData with demo tag
      return res.json({ ...noticeData, _demo: true });
    }

    try {
      const translated = await translateNoticeWithGemini({
        noticeData,
        targetLang: lang,
      });
      translationCache.set(cacheKey, translated);
      return res.json({
        ...translated,
        _demo: false,
        _model: config.geminiModel,
      });
    } catch (apiError) {
      console.error(
        `[Gemini Translation Failed] Code: ${apiError.code || "UNKNOWN"} Status: ${apiError.status || 500}`
      );
      return res.status(503).json({
        error: "Notice translation is temporarily unavailable.",
        code: "TRANSLATION_UNAVAILABLE",
      });
    }
  } catch (err) {
    next(err);
  }
});

// Production static file serving
if (config.isProduction) {
  const distPath = path.resolve(__dirname, "../../client/dist");
  app.use(express.static(distPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

// 404 handler for unmatched API routes
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Endpoint not found", code: "NOT_FOUND" });
});

// Multer, CORS, and General Error Handler
app.use((err, req, res, next) => {
  if (err.status === 403 || err.message === "CORS origin not allowed") {
    return res.status(403).json({
      error: "CORS request rejected: origin not authorized.",
      code: "CORS_FORBIDDEN",
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "File is too large. Please upload a notice under 8 MB.",
        code: "FILE_TOO_LARGE",
      });
    }
    return res.status(400).json({
      error: `Upload error: ${err.message}`,
      code: "UPLOAD_ERROR",
    });
  }

  if (err) {
    return res.status(400).json({
      error: err.message || "An unexpected error occurred during processing.",
      code: "BAD_REQUEST",
    });
  }

  next();
});

// Server listener (only if executed directly as entrypoint, not when imported in tests)
const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith("server.js") ||
    process.argv[1].endsWith("server") ||
    process.argv[1].includes("server.js"));

if (isDirectRun && process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(
      `[NoticeDecoder Server] Running on http://localhost:${PORT} (Production: ${config.isProduction}, Demo Mode: ${config.demoMode}, Model: ${config.geminiModel})`
    );
  });
}

export default app;
