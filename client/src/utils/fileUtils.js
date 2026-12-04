/**
 * @fileoverview Lightweight file type checks kept in the initial chunk; cloud materialization
 * is separated into fileMaterializer.js so FileReader logic loads only on file selection.
 */

import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_UPLOAD_MIME_TYPES,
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
