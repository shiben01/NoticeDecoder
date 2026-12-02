/**
 * @fileoverview File validation and cloud URI materialization utilities for NoticeDecoder.
 * Handles Android Storage Access Framework / Google Drive provider quirks cleanly.
 */

import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_UPLOAD_MIME_TYPES,
  CLIENT_ERROR_MESSAGES,
  CLOUD_FILE_READ_TIMEOUT_MS,
  GENERIC_CLOUD_MIME_TYPES,
  LIMITS,
} from "../constants.js";

const ALLOWED_MIME_TYPES = ALLOWED_UPLOAD_MIME_TYPES;
const ALLOWED_EXTENSIONS = ALLOWED_UPLOAD_EXTENSIONS;
export const MAX_FILE_SIZE_BYTES = LIMITS.MAX_FILE_SIZE_BYTES;

/** @type {Record<string, string>} */
const MIME_ALIAS_MAP = {
  "application/x-pdf": "application/pdf",
  "application/acrobat": "application/pdf",
  "applications/vnd.pdf": "application/pdf",
  "text/pdf": "application/pdf",
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
};

const EXTENSION_MIME_MAP = [
  [".pdf", "application/pdf"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
];

/**
 * Infers a canonical MIME type from a File name when raw type is empty or generic.
 *
 * @param {File | { name?: string, type?: string } | null | undefined} file - Candidate file object.
 * @returns {string} Canonical MIME type string, or empty string if no file is given.
 */
export function inferMimeType(file) {
  if (!file) return "";
  const rawType = (file.type || "").toLowerCase().trim();
  const name = (file.name || "").toLowerCase().trim();

  if (rawType && !GENERIC_CLOUD_MIME_TYPES.includes(rawType)) {
    return MIME_ALIAS_MAP[rawType] || rawType;
  }

  const extMatch = EXTENSION_MIME_MAP.find(([ext]) => name.endsWith(ext));
  return extMatch ? extMatch[1] : rawType || "application/octet-stream";
}

/**
 * Checks if a file is an accepted notice format based on MIME type or extension.
 *
 * @param {File | { name?: string, type?: string } | null | undefined} file - Selected file.
 * @returns {boolean} True when format is JPG, PNG, WEBP, or PDF.
 */
export function isValidNoticeFile(file) {
  if (!file) return false;
  const rawType = (file.type || "").toLowerCase().trim();
  const name = (file.name || "").toLowerCase().trim();

  if (rawType && ALLOWED_MIME_TYPES.includes(rawType)) return true;
  return ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * Checks whether a file is a PDF document.
 *
 * @param {File | null | undefined} file - Selected file.
 * @returns {boolean} True for PDF documents.
 */
export function isPdfFile(file) {
  if (!file) return false;
  const mime = inferMimeType(file);
  const name = (file.name || "").toLowerCase().trim();
  return mime === "application/pdf" || name.endsWith(".pdf");
}

/**
 * Checks whether a file is a supported raster image (JPG, PNG, WEBP).
 *
 * @param {File | null | undefined} file - Selected file.
 * @returns {boolean} True for supported image files.
 */
export function isImageFile(file) {
  if (!file) return false;
  const mime = inferMimeType(file);
  const name = (file.name || "").toLowerCase().trim();
  return mime.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(name);
}

/**
 * Reads a File via FileReader as an ArrayBuffer fallback.
 *
 * @param {File} file - Source file object.
 * @returns {Promise<ArrayBuffer>} Resolved file bytes.
 */
function readWithFileReader(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === "undefined") {
      reject(new Error("No supported file reading API available on this device."));
      return;
    }
    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error("Unexpected non-binary FileReader result."));
        }
      };
      reader.onerror = () =>
        reject(reader.error || new Error("FileReader failed to read the selected cloud file."));
      reader.readAsArrayBuffer(file);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Reads a File into an ArrayBuffer with timeout and FileReader fallback.
 *
 * @param {File} file - Selected browser File.
 * @param {number} [timeoutMs=25000] - Maximum read duration in milliseconds.
 * @returns {Promise<ArrayBuffer>} Raw file bytes in memory.
 */
async function readFileBufferWithTimeout(file, timeoutMs = CLOUD_FILE_READ_TIMEOUT_MS) {
  if (!file) throw new Error("No file provided to read.");

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = /** @type {Error & { code?: string }} */ (
        new Error(
          "Reading the selected file timed out. If using Google Drive, please check your network connection or download the file to your device first."
        )
      );
      err.code = "TIMEOUT";
      reject(err);
    }, timeoutMs);
  });

  const readPromise = (async () => {
    if (typeof file.arrayBuffer === "function") {
      try {
        return await file.arrayBuffer();
      } catch {
        // Fall through to FileReader on transient stream error
      }
    }
    return readWithFileReader(file);
  })();

  try {
    return await Promise.race([readPromise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Materializes a File (including Android Google Drive content:// streams) into a self-contained
 * in-memory File object so FormData uploads never fail mid-stream.
 *
 * @param {File} file - Raw selected file from input or drop event.
 * @param {{ timeoutMs?: number }} [options={}] - Read options.
 * @returns {Promise<File>} In-memory File clone with normalized MIME type and validated byte size.
 */
export async function materializeNoticeFile(file, options = {}) {
  if (!file) throw new Error("No file selected.");

  const inferredMime = inferMimeType(file);
  const originalName =
    file.name || (inferredMime === "application/pdf" ? "notice.pdf" : "notice.jpg");

  let arrayBuffer;
  try {
    arrayBuffer = await readFileBufferWithTimeout(
      file,
      options.timeoutMs || CLOUD_FILE_READ_TIMEOUT_MS
    );
  } catch (err) {
    const driveErr = /** @type {Error & { code?: string, originalError?: unknown }} */ (
      new Error(CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED)
    );
    driveErr.name = "GoogleDriveAccessError";
    driveErr.code = "DRIVE_ACCESS_BLOCKED";
    driveErr.originalError = err;
    throw driveErr;
  }

  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    const emptyErr = /** @type {Error & { code?: string }} */ (
      new Error(CLIENT_ERROR_MESSAGES.DRIVE_EMPTY)
    );
    emptyErr.name = "GoogleDriveAccessError";
    emptyErr.code = "EMPTY_FILE";
    throw emptyErr;
  }

  if (arrayBuffer.byteLength > MAX_FILE_SIZE_BYTES) {
    const tooLargeErr = /** @type {Error & { code?: string }} */ (
      new Error(CLIENT_ERROR_MESSAGES.FILE_TOO_LARGE)
    );
    tooLargeErr.code = "FILE_TOO_LARGE";
    throw tooLargeErr;
  }

  return new File([arrayBuffer], originalName, {
    type: inferredMime,
    lastModified: file.lastModified && file.lastModified > 0 ? file.lastModified : Date.now(),
  });
}
