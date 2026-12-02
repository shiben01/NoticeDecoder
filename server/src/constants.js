/**
 * @fileoverview Centralized constants for server configuration, limits, errors, and validation.
 */

export {
  VALID_VERDICTS,
  VALID_URGENCIES,
  URGENCY,
  VERDICT,
  DOCUMENT_PRIORITY,
  GOI_SCAM_CHANNELS,
  LIMITS,
  normalizeLanguage,
} from "../../shared/noticeSchema.js";

export const DEFAULT_PORT = 5000;
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_CLIENT_ORIGIN = "http://localhost:5173";
export const DEFAULT_NODE_ENV = "development";
export const VALID_NODE_ENVS = /** @type {const} */ (["development", "production", "test"]);

export const JSON_BODY_LIMIT = "100kb";
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const DEFAULT_RATE_LIMIT_MAX = 120;
export const DEFAULT_TTS_RATE_LIMIT_MAX = 20;

export const TTS_CHUNK_MAX_LENGTH = 160;
export const TTS_CONCURRENCY = 3;
export const TTS_CACHE_MAX_ENTRIES = 50;
export const TRANSLATION_CACHE_MAX_ENTRIES = 60;

export const DEFAULT_GEMINI_TIMEOUT_MS = 60000;
export const DEFAULT_GEMINI_TRANSLATE_TIMEOUT_MS = 35000;
export const GEMINI_MAX_OUTPUT_TOKENS = 8192;
export const GEMINI_TEMPERATURE = 0.1;

export const ALLOWED_MIME_TYPES = [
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

export const GENERIC_UPLOAD_MIMES = [
  "application/octet-stream",
  "binary/octet-stream",
  "application/x-download",
  "application/download",
];

export const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];

export const ERROR_CODES = {
  BAD_REQUEST: "BAD_REQUEST",
  NO_INPUT: "NO_INPUT",
  TEXT_TOO_LONG: "TEXT_TOO_LONG",
  EMPTY_FILE: "EMPTY_FILE",
  INVALID_FILE_TYPE: "INVALID_FILE_TYPE",
  UNSUPPORTED_FILE_TYPE: "UNSUPPORTED_FILE_TYPE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  UPLOAD_ERROR: "UPLOAD_ERROR",
  CORS_FORBIDDEN: "CORS_FORBIDDEN",
  RATE_LIMITED: "RATE_LIMITED",
  TTS_RATE_LIMITED: "TTS_RATE_LIMITED",
  TTS_UNAVAILABLE: "TTS_UNAVAILABLE",
  ANALYSIS_UNAVAILABLE: "ANALYSIS_UNAVAILABLE",
  TRANSLATION_UNAVAILABLE: "TRANSLATION_UNAVAILABLE",
  SERVICE_UNCONFIGURED: "SERVICE_UNCONFIGURED",
  INVALID_NOTICE_DATA: "INVALID_NOTICE_DATA",
  NOT_FOUND: "NOT_FOUND",
  TIMEOUT: "TIMEOUT",
};

export const ERROR_MESSAGES = {
  NO_NOTICE_PROVIDED:
    "No notice provided. Please upload a document (JPG, PNG, WEBP, PDF) or paste the notice text.",
  TEXT_TOO_LONG:
    "Text exceeds the maximum limit of 20,000 characters. Please shorten the text or upload a document.",
  EMPTY_FILE:
    "Uploaded file is empty (0 bytes). If uploading from Google Drive or cloud storage, please ensure the file is completely downloaded to your device and try again.",
  INVALID_FILE_TYPE:
    "Invalid file format. File header does not match expected JPEG, PNG, WEBP, or PDF format.",
  UNSUPPORTED_FILE_TYPE: "Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice.",
  FILE_TOO_LARGE: "File is too large. Please upload a notice under 8 MB.",
  ANALYSIS_UNAVAILABLE: "Notice analysis is temporarily unavailable. Please try again in a moment.",
  TRANSLATION_UNAVAILABLE: "Notice translation is temporarily unavailable.",
  TTS_UNAVAILABLE: "TTS service is temporarily unavailable.",
  CORS_FORBIDDEN: "CORS request rejected: origin not authorized.",
  RATE_LIMITED: "Too many requests from this IP, please try again after 15 minutes.",
  TTS_RATE_LIMITED: "Too many TTS audio requests from this IP, please try again later.",
  NOT_FOUND: "Endpoint not found",
};
