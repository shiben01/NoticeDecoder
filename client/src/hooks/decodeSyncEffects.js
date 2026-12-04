/**
 * Deferred result translation and sample-sync effects so language sync logic
 * only loads after a sample or decoded result is present.
 */

import { requestNoticeTranslation } from "../services/api.js";

/** @typedef {import("../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../types.js").SampleNoticeItem} SampleNoticeItem */

/** @param {any} p */
export function runSampleLanguageSync({
  lang,
  activeSampleId,
  fetchSamplesList,
  noticeInputRef,
  setResultData,
}) {
  let cancelled = false;
  fetchSamplesList(lang).then((/** @type {SampleNoticeItem[]} */ list) => {
    if (cancelled) return;
    const found = list.find((s) => s.id === activeSampleId);
    if (found) {
      noticeInputRef.current?.setText(found.sampleText || "");
      setResultData(found.data);
    }
  });
  return () => {
    cancelled = true;
  };
}

/** @param {any} p */
export function runTranslatedResultSync({
  currentData,
  lang,
  getCachedTranslation,
  cacheTranslation,
  setResultData,
}) {
  const cached = getCachedTranslation(currentData, lang);
  if (cached) {
    setResultData(cached);
    return undefined;
  }
  const controller = new AbortController();
  requestNoticeTranslation({ noticeData: currentData, targetLang: lang, signal: controller.signal })
    .then((translated) => {
      if (!controller.signal.aborted && translated) {
        cacheTranslation(currentData, lang, translated);
        setResultData(translated);
      }
    })
    .catch(() => {
      /* Keep active result */
    });
  return () => controller.abort();
}
