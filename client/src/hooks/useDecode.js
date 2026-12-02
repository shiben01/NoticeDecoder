import { useCallback, useMemo, useRef, useState } from "react";
import { scrollToResultSection } from "./decodeHelpers.js";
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
  const setters = useMemo(
    () => ({ setLoading, setResultData, setIsSampleResult, setActiveSampleId }),
    []
  );
  return { loading, resultData, isSampleResult, activeSampleId, ...setters };
}

/** @param {{ lang: NoticeLanguage, fetchSamplesList: (language: string) => Promise<SampleNoticeItem[]>, noticeInput: NoticeInputController, setActiveSampleId: (id: string | null) => void, setIsSampleResult: (v: boolean) => void, setResultData: (d: NoticeDecodeResponse | null) => void }} p */
function useSampleSelector({
  lang,
  fetchSamplesList,
  noticeInput,
  setActiveSampleId,
  setIsSampleResult,
  setResultData,
}) {
  return useCallback(
    async (/** @type {string} */ sampleKey) => {
      const found = (await fetchSamplesList(lang)).find(
        (/** @type {SampleNoticeItem} */ item) => item.id === sampleKey
      );
      if (!found) return;
      noticeInput.selectSample(found.sampleText || "");
      setActiveSampleId(sampleKey);
      setIsSampleResult(true);
      setResultData(found.data);
      scrollToResultSection(100);
    },
    [fetchSamplesList, lang, noticeInput, setActiveSampleId, setIsSampleResult, setResultData]
  );
}

/** @param {{ lang: NoticeLanguage, targetLang: string, noticeInput: NoticeInputController }} params */
export function useDecode({ lang, targetLang, noticeInput }) {
  const st = useDecodeStateFields();
  const { cacheTranslation, getCachedTranslation } = useTranslationCache();
  const fetchSamplesList = useSampleListFetcher();
  const { setResultData, setIsSampleResult, setActiveSampleId, setLoading } = st;
  const resetDecodeState = useCallback(() => {
    setResultData(null);
    setIsSampleResult(false);
    setActiveSampleId(null);
    setLoading(false);
  }, [setActiveSampleId, setIsSampleResult, setLoading, setResultData]);
  useLanguageResultSync({
    lang,
    ...st,
    fetchSamplesList,
    noticeInput,
    cacheTranslation,
    getCachedTranslation,
  });

  const handleSelectSample = useSampleSelector({
    lang,
    fetchSamplesList,
    noticeInput,
    setActiveSampleId,
    setIsSampleResult,
    setResultData,
  });
  const handleDecode = useDecodeExecutor({
    lang,
    targetLang,
    noticeInput,
    cacheTranslation,
    setLoading,
    setIsSampleResult,
    setResultData,
  });

  return {
    loading: st.loading,
    resultData: st.resultData,
    isSampleResult: st.isSampleResult,
    activeSampleId: st.activeSampleId,
    handleDecode,
    handleSelectSample,
    resetDecodeState,
  };
}
