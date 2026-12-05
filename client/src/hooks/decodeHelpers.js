import { CLIENT_ERROR_MESSAGES, INPUT_MODES } from "../constants.js";
import { requestNoticeDecode } from "../services/api.js";

/** @type {Record<number, string>} */
const HTTP_STATUS_ERROR_MAP = {
  504: CLIENT_ERROR_MESSAGES.DECODE_TIMEOUT,
  408: CLIENT_ERROR_MESSAGES.DECODE_TIMEOUT,
  413: CLIENT_ERROR_MESSAGES.FILE_TOO_LARGE,
  503: CLIENT_ERROR_MESSAGES.DECODE_FAILED,
};

/** @param {Response} res */
export async function safeParseResponseJson(res) {
  const contentType = res.headers?.get ? res.headers.get("content-type") || "" : "application/json";
  try {
    if (contentType.includes("application/json")) return await res.json();
    return JSON.parse(await res.text());
  } catch {
    return null;
  }
}

/** @param {any} err */
function resolveCaughtErrorMessage(err) {
  const msg = err?.message || "";
  if (
    err?.name === "NotReadableError" ||
    /notreadable|file changed|ERR_UPLOAD_FILE_CHANGED/i.test(msg)
  ) {
    return CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED;
  }
  if (err?.name === "TypeError" && /fetch/i.test(msg)) {
    return CLIENT_ERROR_MESSAGES.NETWORK_UNREACHABLE;
  }
  return msg || CLIENT_ERROR_MESSAGES.GENERIC_UNEXPECTED;
}

/**
 * @param {Response | null} res
 * @param {any} data
 * @param {any} err
 */
export function resolveDecodeErrorMessage(res, data, err) {
  if (!res) return resolveCaughtErrorMessage(err);
  if (data?.error) return data.error;
  return HTTP_STATUS_ERROR_MAP[res.status] || CLIENT_ERROR_MESSAGES.DECODE_FAILED;
}

/** @param {import("../types.js").NoticeInputController} noticeInput */
export function validateDecodePreconditions(noticeInput) {
  if (!noticeInput.hasInput) {
    noticeInput.setError(
      noticeInput.mode === INPUT_MODES.PASTE
        ? CLIENT_ERROR_MESSAGES.DECODE_EMPTY_PASTE
        : CLIENT_ERROR_MESSAGES.DECODE_EMPTY_FILE
    );
    return false;
  }
  const isMedia =
    noticeInput.mode === INPUT_MODES.UPLOAD || noticeInput.mode === INPUT_MODES.CAMERA;
  if (isMedia && !noticeInput.file) return false;
  if (noticeInput.mode === INPUT_MODES.PASTE && !noticeInput.text.trim()) return false;
  return true;
}

/** Preloads the lazy ResultView bundle when decode/sample loading begins in browsers. */
export function preloadResultView() {
  if (!import.meta.env.VITEST) void import("../components/ResultView");
}

/**
 * @param {import("../types.js").NoticeInputController} noticeInput
 * @param {string} effectiveLang
 * @param {AbortSignal} signal
 */
export function sendDecodeRequest(noticeInput, effectiveLang, signal) {
  const isFile = noticeInput.mode === INPUT_MODES.UPLOAD || noticeInput.mode === INPUT_MODES.CAMERA;
  return requestNoticeDecode({
    file: isFile ? noticeInput.file : null,
    text: noticeInput.text,
    lang: effectiveLang,
    signal,
  });
}

/**
 * Smoothly scrolls the viewport to the decoded result section after rendering.
 *
 * @param {number} [delayMs=150] - Delay before scrolling in milliseconds.
 * @returns {void}
 */
export function scrollToResultSection(delayMs = 150) {
  setTimeout(() => {
    document.getElementById("result-section")?.scrollIntoView({ behavior: "smooth" });
  }, delayMs);
}
