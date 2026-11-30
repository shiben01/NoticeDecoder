/**
 * File handling and cloud URI materialization utilities for NoticeDecoder.
 * Handles Android Storage Access Framework (SAF) / Google Drive document provider quirks
 * where files arrive with empty/generic MIME types, 0 initial reported size, or pending streams.
 */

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

export const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
export const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

/**
 * Infers the normalized MIME type from file extension when file.type is empty or generic octet-stream.
 */
export function inferMimeType(file) {
  if (!file) return "";
  const rawType = (file.type || "").toLowerCase().trim();
  const name = (file.name || "").toLowerCase().trim();

  // If already a specific known MIME type
  if (
    rawType &&
    rawType !== "application/octet-stream" &&
    rawType !== "binary/octet-stream" &&
    rawType !== "application/download" &&
    rawType !== "application/x-download"
  ) {
    if (
      rawType === "application/x-pdf" ||
      rawType === "application/acrobat" ||
      rawType === "applications/vnd.pdf" ||
      rawType === "text/pdf"
    ) {
      return "application/pdf";
    }
    if (rawType === "image/jpg" || rawType === "image/pjpeg") {
      return "image/jpeg";
    }
    if (rawType === "image/x-png") {
      return "image/png";
    }
    return rawType;
  }

  // Infer from file extension
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".webp")) return "image/webp";

  return rawType || "application/octet-stream";
}

/**
 * Checks if a file is an accepted document based on MIME or extension.
 * Never rejects a file solely because file.type is empty or lastModified is missing.
 */
export function isValidNoticeFile(file) {
  if (!file) return false;
  const rawType = (file.type || "").toLowerCase().trim();
  const name = (file.name || "").toLowerCase().trim();

  // 1. Direct allowed MIME types
  if (rawType && ALLOWED_MIME_TYPES.includes(rawType)) return true;

  // 2. Allowed file extension (crucial for Android Drive picker where file.type is "")
  if (ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))) return true;

  return false;
}

/**
 * Checks if a file is a PDF based on normalized MIME type or extension.
 */
export function isPdfFile(file) {
  if (!file) return false;
  const mime = inferMimeType(file);
  const name = (file.name || "").toLowerCase().trim();
  return mime === "application/pdf" || name.endsWith(".pdf");
}

/**
 * Checks if a file is an image based on normalized MIME type or extension.
 */
export function isImageFile(file) {
  if (!file) return false;
  const mime = inferMimeType(file);
  const name = (file.name || "").toLowerCase().trim();
  return (
    mime.startsWith("image/") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp")
  );
}

/**
 * Reads a File into an ArrayBuffer with a timeout and FileReader fallback.
 * Essential for cloud-backed Android Drive streams to resolve before upload.
 */
export async function readFileBufferWithTimeout(file, timeoutMs = 25000) {
  if (!file) throw new Error("No file provided to read.");

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(
        "Reading the selected file timed out. If using Google Drive, please check your network connection or download the file to your device first."
      );
      err.code = "TIMEOUT";
      reject(err);
    }, timeoutMs);
  });

  const readPromise = new Promise(async (resolve, reject) => {
    // 1. Prefer file.arrayBuffer() in modern browsers
    if (typeof file.arrayBuffer === "function") {
      try {
        const buffer = await file.arrayBuffer();
        return resolve(buffer);
      } catch (err) {
        console.warn("[fileUtils] file.arrayBuffer() failed, falling back to FileReader:", err);
      }
    }

    // 2. Fallback to FileReader
    if (typeof FileReader !== "undefined") {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () =>
          reject(
            reader.error ||
              new Error("FileReader failed to read the selected cloud file.")
          );
        reader.readAsArrayBuffer(file);
        return;
      } catch (frErr) {
        return reject(frErr);
      }
    }

    reject(new Error("No supported file reading API available on this device."));
  });

  try {
    return await Promise.race([readPromise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Materializes a File (such as an Android Google Drive stream) into an in-memory File object.
 * Normalizes MIME type, validates byte content, and ensures cloud streams resolve completely.
 */
export async function materializeNoticeFile(file, options = {}) {
  if (!file) throw new Error("No file selected.");

  const inferredMime = inferMimeType(file);
  const originalName = file.name || (inferredMime === "application/pdf" ? "notice.pdf" : "notice.jpg");

  // Read array buffer with timeout and fallback
  const arrayBuffer = await readFileBufferWithTimeout(file, options.timeoutMs || 25000);

  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    const emptyErr = new Error(
      "The selected file is empty (0 bytes). If choosing from Google Drive, please verify the file has finished downloading or save it locally first."
    );
    emptyErr.code = "EMPTY_FILE";
    throw emptyErr;
  }

  // Create clean in-memory File with normalized MIME type
  const blob = new Blob([arrayBuffer], { type: inferredMime });
  const materializedFile = new File([blob], originalName, {
    type: inferredMime,
    lastModified: file.lastModified && file.lastModified > 0 ? file.lastModified : Date.now(),
  });

  return materializedFile;
}
