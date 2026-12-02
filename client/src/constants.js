/**
 * @fileoverview Centralized client constants and shared schema limits for NoticeDecoder UI.
 */

export { URGENCY, VERDICT, LIMITS } from "../../shared/noticeSchema.js";

/** Supported audio playback rates. */
export const AUDIO_SPEED_OPTIONS = [1.0, 1.25, 1.5];

/** Waveform resting bar heights (in px) when audio is idle. */
export const IDLE_WAVE_HEIGHTS = [8, 12, 6, 14, 8, 4];

/** Interval (ms) between waveform bar updates during playback. */
export const WAVE_ANIMATION_INTERVAL_MS = 140;

/** Duration (ms) for transient toast banners (copy, black-frame alert). */
export const TOAST_DURATION_MS = 3000;

/** Allowed client file upload extensions and MIME types. */
export const ALLOWED_UPLOAD_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];

export const ALLOWED_UPLOAD_MIME_TYPES = [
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

export const GENERIC_CLOUD_MIME_TYPES = [
  "application/octet-stream",
  "binary/octet-stream",
  "application/download",
  "application/x-download",
];

/** Default timeout (ms) for materializing cloud/Android Drive file streams. */
export const CLOUD_FILE_READ_TIMEOUT_MS = 25000;

/** Consistent user-facing error messages across client hooks and panels. */
export const CLIENT_ERROR_MESSAGES = {
  UNSUPPORTED_FILE: "Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice.",
  FILE_TOO_LARGE: "File is too large. Please select a notice under 8 MB.",
  DRIVE_BLOCKED:
    "Google Drive blocked direct file access on mobile. Please open the left menu (☰) in the picker and select your file from File Manager / Downloads or Album, or download the file in Drive first.",
  DRIVE_EMPTY:
    "The selected file is empty (0 bytes) or could not be streamed from Google Drive. Google Drive blocked direct file access on mobile. Please open the left menu (☰) in the picker and select your file from File Manager / Downloads or Album, or download the file in Drive first.",
  NETWORK_UNREACHABLE:
    "Could not connect to the analysis server. Please check your internet connection or verify the server is running.",
  DECODE_TIMEOUT:
    "The analysis timed out. The document might be dense or the network is slow. Please try again.",
  DECODE_FAILED: "Decoding failed. Please verify your file or try again.",
  DECODE_EMPTY_PASTE: "Please enter notice text to decode.",
  DECODE_EMPTY_FILE: "Please select a file or scan a document to decode.",
  READ_RESPONSE_FAILED: "Unable to read server response. Please verify your document or try again.",
  GENERIC_UNEXPECTED: "An unexpected error occurred while analyzing the notice.",
};

/** Valid input tab identifiers. */
export const INPUT_MODES = /** @type {const} */ ({
  UPLOAD: "upload",
  PASTE: "paste",
  CAMERA: "camera",
});

/** Camera timing and resolution thresholds. */
export const CAMERA_CONFIG = {
  START_TIMEOUT_MS: 10000,
  FIRST_FRAME_TIMEOUT_MS: 5000,
  BLACK_CHECK_POLL_MS: 150,
  DETECTION_POLL_MS: 180,
  STABILITY_FRAMES: 5,
  MAX_CAPTURE_LONG_EDGE_PX: 2000,
  CAPTURE_JPEG_QUALITY: 0.92,
  IR_LABEL_REGEX: /\b(ir|infrared|depth|tof|windows\s*hello)\b/i,
  STORAGE_KEY: "nd-camera-id",
};

/** TTS client configuration constants. */
export const TTS_CONFIG = {
  VOICES_LOAD_TIMEOUT_MS: 500,
  CHROME_WATCHDOG_INTERVAL_MS: 12000,
  BACKEND_MAX_CHARS: 600,
};
