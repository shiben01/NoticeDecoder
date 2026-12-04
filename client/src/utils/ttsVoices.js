/**
 * @fileoverview Pure Web Speech API voice discovery and sentence-splitting utilities.
 */

import { TTS_CONFIG } from "../constants.js";

/**
 * Splits long text into natural sentence-level chunks for Web Speech API synthesis.
 *
 * @param {string} text - Spoken text content.
 * @returns {string[]} Array of non-empty sentence chunks.
 */
export function splitSentences(text) {
  if (!text) return [];
  return text
    .replace(/([।?!;.\n]+)/g, "$1|")
    .split("|")
    .map((segment) => segment.trim())
    .filter(Boolean);
}

/**
 * Maps short language codes to candidate BCP-47 voice tags in priority order.
 *
 * @param {string} lang - Language code ('en', 'bn', or 'hi').
 * @returns {string[]} Ordered lowercase BCP-47 candidate tags.
 */
export function getLangCandidates(lang) {
  switch (lang) {
    case "bn":
      return ["bn-in", "bn_in", "bn-bd", "bn_bd", "bn"];
    case "hi":
      return ["hi-in", "hi_in", "hi"];
    case "en":
    default:
      return ["en-in", "en-us", "en-gb", "en"];
  }
}

/**
 * Resolves a default BCP-47 locale string for speech synthesis utterances.
 *
 * @param {string} lang - Short language code.
 * @returns {string} BCP-47 locale tag.
 */
export function getDefaultBcp47(lang) {
  if (lang === "bn") return "bn-IN";
  if (lang === "hi") return "hi-IN";
  return "en-IN";
}

/**
 * Resolves available browser speechSynthesis voices, waiting briefly for async load.
 *
 * @returns {Promise<SpeechSynthesisVoice[]>} Available OS/browser voices.
 */
export function getAvailableVoices() {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return resolve([]);
    }

    const immediate = window.speechSynthesis.getVoices?.() || [];
    if (immediate.length > 0 || typeof window.speechSynthesis.addEventListener !== "function") {
      return resolve(immediate);
    }

    const handler = () => {
      const voices = window.speechSynthesis.getVoices();
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(voices);
    };

    window.speechSynthesis.addEventListener("voiceschanged", handler);
    setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices() || []);
    }, TTS_CONFIG.VOICES_LOAD_TIMEOUT_MS);
  });
}

/**
 * Selects the best matching SpeechSynthesisVoice for the given language.
 *
 * @param {SpeechSynthesisVoice[]} voices - Available browser voices.
 * @param {string} lang - Desired language code ('en', 'bn', or 'hi').
 * @returns {SpeechSynthesisVoice | null} Matched voice or null when unavailable.
 */
export function findBestVoice(voices, lang) {
  if (!voices || voices.length === 0) return null;
  const candidates = getLangCandidates(lang);

  for (const candidate of candidates) {
    const match = voices.find((voice) => {
      const vLang = (voice.lang || "").toLowerCase().replace("_", "-");
      return vLang === candidate || vLang.startsWith(candidate);
    });
    if (match) return match;
  }

  return null;
}
