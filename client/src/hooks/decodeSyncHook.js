import { useCallback, useEffect, useRef } from "react";
import { CLIENT_ERROR_MESSAGES } from "../constants.js";
import { fetchLocalizedSamples, requestNoticeTranslation } from "../services/api.js";
import {
  resolveDecodeErrorMessage,
  safeParseResponseJson,
  scrollToResultSection,
  sendDecodeRequest,
  validateDecodePreconditions,
} from "./decodeHelpers.js";

/** @typedef {import("../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../types.js").SampleNoticeItem} SampleNoticeItem */

/** @param {NoticeDecodeResponse} data @param {string} lang */
export function getCacheKey(data, lang) {
  return `${lang}:${data.referenceNumber || data.noticeTitle || "custom"}`;
}

/**
 * Returns a memoized sample fetcher backed by an in-memory per-language cache.
 *
 * @returns {(language: string) => Promise<SampleNoticeItem[]>} Sample list fetcher.
 */
export function useSampleListFetcher() {
  /** @type {import("react").MutableRefObject<Record<string, SampleNoticeItem[]>>} */
  const samplesCacheRef = useRef({});
  return useCallback(async (/** @type {string} */ language) => {
    if (samplesCacheRef.current[language]) return samplesCacheRef.current[language];
    const list = await fetchLocalizedSamples(language);
    if (list.length > 0) samplesCacheRef.current[language] = list;
    return list;
  }, []);
}

/** @param {any} p */
function syncSampleForLanguage({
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
function syncTranslatedResult({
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

/** @param {any} p */
export function useLanguageResultSync(p) {
  const {
    lang,
    isSampleResult,
    activeSampleId,
    fetchSamplesList,
    noticeInput,
    resultData,
    setResultData,
    cacheTranslation,
    getCachedTranslation,
  } = p;
  const noticeInputRef = useRef(noticeInput);
  const resultDataRef = useRef(resultData);
  useEffect(() => {
    noticeInputRef.current = noticeInput;
  }, [noticeInput]);
  useEffect(() => {
    resultDataRef.current = resultData;
  }, [resultData]);

  useEffect(() => {
    if (isSampleResult && activeSampleId)
      return syncSampleForLanguage({
        lang,
        activeSampleId,
        fetchSamplesList,
        noticeInputRef,
        setResultData,
      });
    const currentData = resultDataRef.current;
    if (!currentData || isSampleResult) return undefined;
    return syncTranslatedResult({
      currentData,
      lang,
      getCachedTranslation,
      cacheTranslation,
      setResultData,
    });
  }, [
    lang,
    isSampleResult,
    activeSampleId,
    fetchSamplesList,
    cacheTranslation,
    getCachedTranslation,
    setResultData,
  ]);
}

/** @param {any} p */
export function useDecodeExecutor({
  lang,
  targetLang,
  noticeInput,
  cacheTranslation,
  setLoading,
  setIsSampleResult,
  setResultData,
}) {
  return useCallback(async () => {
    if (!validateDecodePreconditions(noticeInput)) return;
    const { signal, isCurrent } = noticeInput.createRequest();
    setLoading(true);
    noticeInput.setError(null);
    setIsSampleResult(false);
    const effectiveLang = targetLang === "auto" ? lang : targetLang;
    try {
      const res = await sendDecodeRequest(noticeInput, effectiveLang, signal);
      const data = await safeParseResponseJson(res);
      if (!isCurrent()) return;
      if (!res.ok) throw new Error(resolveDecodeErrorMessage(res, data, null));
      if (!data) throw new Error(CLIENT_ERROR_MESSAGES.READ_RESPONSE_FAILED);
      setResultData(data);
      cacheTranslation(data, effectiveLang, data);
      scrollToResultSection(150);
    } catch (/** @type {any} */ err) {
      if (err?.name !== "AbortError" && isCurrent())
        noticeInput.setError(resolveDecodeErrorMessage(null, null, err));
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [
    cacheTranslation,
    lang,
    noticeInput,
    setIsSampleResult,
    setLoading,
    setResultData,
    targetLang,
  ]);
}
