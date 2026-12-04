/**
 * @fileoverview Deferred cloud/SAF File materialization utility so FileReader/byte-cloning
 * stays out of the initial page-load bundle until a user selects or drops a file.
 */

import { CLIENT_ERROR_MESSAGES, CLOUD_FILE_READ_TIMEOUT_MS, LIMITS } from "../constants.js";
import { inferMimeType, isValidNoticeFile } from "./fileUtils.js";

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

  if (arrayBuffer.byteLength > LIMITS.MAX_FILE_SIZE_BYTES) {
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

/** @param {any} err */
function resolveUploadErrorMessage(err) {
  const driveCodes = ["DRIVE_ACCESS_BLOCKED", "EMPTY_FILE"];
  const isDriveIssue =
    err?.name === "GoogleDriveAccessError" ||
    err?.name === "NotReadableError" ||
    driveCodes.includes(err?.code);
  return isDriveIssue
    ? CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED
    : err?.message || "Failed to read the selected file.";
}

/** @param {File} rawFile @param {any} targets */
async function materializeAndApplyFile(
  rawFile,
  { noticeInput, legacyValidateAndSetFile, legacySetSelectedFile }
) {
  if (noticeInput && typeof noticeInput.materializeAndSetFile === "function") {
    await noticeInput.materializeAndSetFile(rawFile);
    return;
  }
  const cloned = await materializeNoticeFile(rawFile);
  if (noticeInput && typeof noticeInput.setUploadFile === "function")
    noticeInput.setUploadFile(cloned);
  else if (typeof legacyValidateAndSetFile === "function") legacyValidateAndSetFile(cloned);
  else if (typeof legacySetSelectedFile === "function") legacySetSelectedFile(cloned);
}

/**
 * Validates and materializes a picked or dropped file, updating either noticeInput or legacy callbacks.
 *
 * @param {any} params
 */
export async function processSelectedUploadFile({
  rawFile,
  noticeInput,
  legacyValidateAndSetFile,
  legacySetSelectedFile,
  setIsLocalReading,
}) {
  if (!rawFile) return;
  if (!isValidNoticeFile(rawFile)) {
    noticeInput?.setError?.(CLIENT_ERROR_MESSAGES.UNSUPPORTED_FILE);
    return;
  }
  setIsLocalReading(true);
  try {
    await materializeAndApplyFile(rawFile, {
      noticeInput,
      legacyValidateAndSetFile,
      legacySetSelectedFile,
    });
  } catch (err) {
    noticeInput?.setError?.(resolveUploadErrorMessage(err));
  } finally {
    setIsLocalReading(false);
  }
}
