import { useCallback, useRef, useState } from "react";
import { preloadResultView, scrollToResultSection } from "./decodeHelpers.js";
import {
  getCacheKey,
  useDecodeExecutor,
  useLanguageResultSync,
  useSampleListFetcher,
} from "./decodeSyncHook.js";

/** @typedef {import("../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").SampleNoticeItem} SampleNoticeItem */
/** @typedef {import("../types.js").NoticeInputController} NoticeInputController */

function useTranslationCache() {
  /** @type {import("react").MutableRefObject<Record<string, NoticeDecodeResponse>>} */
  const cacheRef = useRef({});
  const cacheTranslation = useCallback(
    (
      /** @type {NoticeDecodeResponse} */ d,
      /** @type {string} */ l,
      /** @type {NoticeDecodeResponse} */ v
    ) => {
      cacheRef.current[getCacheKey(d, l)] = v;
    },
    []
  );
  const getCachedTranslation = useCallback(
    (/** @type {NoticeDecodeResponse} */ d, /** @type {string} */ l) =>
      cacheRef.current[getCacheKey(d, l)],
    []
  );
  return { cacheTranslation, getCachedTranslation };
}

function useDecodeStateFields() {
  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState(/** @type {NoticeDecodeResponse | null} */ (null));
  const [isSampleResult, setIsSampleResult] = useState(false);
  const [activeSampleId, setActiveSampleId] = useState(/** @type {string | null} */ (null));
  return {
    loading,
    setLoading,
    resultData,
    setResultData,
    isSampleResult,
    setIsSampleResult,
    activeSampleId,
    setActiveSampleId,
  };
}

/** @param {{ lang: NoticeLanguage, targetLang: string, noticeInput: NoticeInputController }} params */
export function useDecode({ lang, targetLang, noticeInput }) {
  const s = useDecodeStateFields();
  const { cacheTranslation, getCachedTranslation } = useTranslationCache();
  const fetchSamplesList = useSampleListFetcher();
  const resetDecodeState = useCallback(() => {
    s.setResultData(null);
    s.setIsSampleResult(false);
    s.setActiveSampleId(null);
    s.setLoading(false);
  }, [s]);
  useLanguageResultSync({
    lang,
    ...s,
    fetchSamplesList,
    noticeInput,
    cacheTranslation,
    getCachedTranslation,
  });

  const handleSelectSample = useCallback(
    async (/** @type {string} */ sampleKey) => {
      preloadResultView();
      const found = (await fetchSamplesList(lang)).find(
        (/** @type {SampleNoticeItem} */ item) => item.id === sampleKey
      );
      if (!found) return;
      noticeInput.selectSample(found.sampleText || "");
      s.setActiveSampleId(sampleKey);
      s.setIsSampleResult(true);
      s.setResultData(found.data);
      scrollToResultSection(100);
    },
    [fetchSamplesList, lang, noticeInput, s]
  );
  const handleDecode = useDecodeExecutor({ lang, targetLang, noticeInput, cacheTranslation, ...s });

  return {
    loading: s.loading,
    resultData: s.resultData,
    isSampleResult: s.isSampleResult,
    activeSampleId: s.activeSampleId,
    handleDecode,
    handleSelectSample,
    resetDecodeState,
  };
}
