/**
 * @fileoverview Centralized HTTP API client for NoticeDecoder endpoints with AbortController support.
 */

import { CLIENT_ERROR_MESSAGES, TTS_CONFIG } from "../constants.js";

/** @typedef {import("../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").SampleNoticeItem} SampleNoticeItem */

/**
 * Decodes either a file upload or pasted notice text via POST /api/decode.
 *
 * @param {{ file?: File | null, text?: string, lang: NoticeLanguage | string, signal?: AbortSignal }} params
 * @returns {Promise<Response>} Fetch response promise.
 */
export function requestNoticeDecode({ file, text, lang, signal }) {
  if (file) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("lang", lang);
    return fetch("/api/decode", { method: "POST", body: formData, signal });
  }
  return fetch("/api/decode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: text || "", lang }),
    signal,
  });
}

/**
 * Translates an already-decoded notice payload via POST /api/translate.
 *
 * @param {{ noticeData: NoticeDecodeResponse, targetLang: NoticeLanguage, signal?: AbortSignal }} params
 * @returns {Promise<NoticeDecodeResponse | null>} Translated notice or null on non-OK status.
 */
export async function requestNoticeTranslation({ noticeData, targetLang, signal }) {
  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ noticeData, targetLang }),
    signal,
  });
  return res.ok ? res.json() : null;
}

/**
 * Loads localized demo sample notices from GET /api/samples.
 *
 * @param {string} language - Target language code.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<SampleNoticeItem[]>} Sample list (empty array on network failure).
 */
export async function fetchLocalizedSamples(language, signal) {
  try {
    const res = await fetch(`/api/samples?lang=${encodeURIComponent(language)}`, { signal });
    if (!res.ok) return [];
    const data = await res.json();
    return data.samples || [];
  } catch {
    return [];
  }
}

/**
 * Synthesizes spoken MP3 audio via backend fallback POST /api/tts.
 *
 * @param {{ text: string, lang: NoticeLanguage, signal?: AbortSignal }} params
 * @returns {Promise<Blob>} Resolved MP3 audio Blob.
 */
export async function requestTtsAudioBlob({ text, lang, signal }) {
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: (text || "").slice(0, TTS_CONFIG.BACKEND_MAX_CHARS),
      lang,
    }),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? CLIENT_ERROR_MESSAGES.DECODE_FAILED
        : `TTS server responded with status ${response.status}`
    );
  }
  return response.blob();
}
