import { CLIENT_ERROR_MESSAGES, GENERIC_CLOUD_MIME_TYPES } from "../constants.js";

/**
 * @param {File} rawFile
 * @param {string} inferredMime
 */
export function normalizeUploadedFileMime(rawFile, inferredMime) {
  const rawType = (rawFile.type || "").toLowerCase();
  const isGeneric = !rawType || GENERIC_CLOUD_MIME_TYPES.includes(rawType);
  if (!isGeneric || !inferredMime || typeof File === "undefined") return rawFile;

  try {
    return new File([rawFile], rawFile.name || "document.pdf", {
      type: inferredMime,
      lastModified: rawFile.lastModified > 0 ? rawFile.lastModified : Date.now(),
    });
  } catch {
    return rawFile;
  }
}

/**
 * Cancels Web Speech synthesis and stops active audio elements across the document.
 *
 * @returns {void}
 */
export function stopGlobalAudioElements() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
  if (typeof document === "undefined") return;
  try {
    document.querySelectorAll("audio").forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    });
  } catch {
    /* ignore */
  }
}

/** @param {Blob | MediaSource} file */
export function createPreviewUrlSafely(file) {
  try {
    return URL.createObjectURL(file);
  } catch {
    return null;
  }
}

/** @param {string | null | undefined} url */
export function revokeUrlSafely(url) {
  if (!url) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    /* ignore */
  }
}

/** @param {any} err */
export function resolveCloudFileErrorMessage(err) {
  const isDriveIssue =
    err.name === "GoogleDriveAccessError" ||
    err.code === "DRIVE_ACCESS_BLOCKED" ||
    err.code === "EMPTY_FILE" ||
    err.name === "NotReadableError";
  if (isDriveIssue) return CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED;
  return err.message || CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED;
}
