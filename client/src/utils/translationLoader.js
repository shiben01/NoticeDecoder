import { enCore } from "../translations/enCore.js";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {Partial<Record<NoticeLanguage, TranslationDict>>} */
const TRANSLATION_CACHE = {};

const BASE_EN = /** @type {TranslationDict} */ (/** @type {unknown} */ (enCore));

/**
 * Returns the cached dictionary for `lang`, falling back immediately to lightweight English core keys.
 *
 * @param {NoticeLanguage | string} lang
 * @returns {TranslationDict}
 */
export function getSyncTranslation(lang) {
  if (lang === "bn" || lang === "hi" || lang === "en") {
    return TRANSLATION_CACHE[lang] || BASE_EN;
  }
  return BASE_EN;
}

/**
 * Lazily imports and caches the requested language translation dictionary chunk.
 *
 * @param {NoticeLanguage | string} lang
 * @returns {Promise<TranslationDict>}
 */
export async function loadTranslation(lang) {
  if (lang === "bn") {
    if (!TRANSLATION_CACHE.bn) {
      TRANSLATION_CACHE.bn = (await import("../translations/bn.js")).bn;
    }
    return TRANSLATION_CACHE.bn;
  }
  if (lang === "hi") {
    if (!TRANSLATION_CACHE.hi) {
      TRANSLATION_CACHE.hi = (await import("../translations/hi.js")).hi;
    }
    return TRANSLATION_CACHE.hi;
  }
  if (!TRANSLATION_CACHE.en) {
    TRANSLATION_CACHE.en = (await import("../translations/en.js")).en;
  }
  return TRANSLATION_CACHE.en;
}
