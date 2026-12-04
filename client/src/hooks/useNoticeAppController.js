import { useCallback, useEffect, useRef, useState } from "react";
import { INPUT_MODES } from "../constants.js";
import { getSyncTranslation, loadTranslation } from "../utils/translationLoader.js";
import { useNoticeInput } from "./useNoticeInput.js";
import { useDecode } from "./useDecode.js";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */

/** @param {() => void} handleDecode */
function useDecodeShortcut(handleDecode) {
  const decodeRef = useRef(handleDecode);
  useEffect(() => {
    decodeRef.current = handleDecode;
  }, [handleDecode]);
  useEffect(() => {
    const onKeyDown = (/** @type {KeyboardEvent} */ e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        decodeRef.current?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

function stopNativeSpeechSynthesis() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore cancel error */
  }
}

/** Lazily loads the speech engine on click so TTS stays out of the initial JS bundle. */
function useLazyHeaderAudio() {
  /** @type {import("react").MutableRefObject<import("../utils/tts.js").MultilingualTTSPlayer | null>} */
  const playerRef = useRef(null);
  const stop = useCallback(() => {
    playerRef.current?.stop();
  }, []);
  const playCustom = useCallback(
    async (/** @type {string} */ text, /** @type {NoticeLanguage} */ lang) => {
      const { MultilingualTTSPlayer } = await import("../utils/tts.js");
      if (!playerRef.current) playerRef.current = new MultilingualTTSPlayer();
      playerRef.current.stop();
      playerRef.current.play({ text, lang, speed: 1.0 });
    },
    []
  );
  useEffect(() => () => playerRef.current?.stop(), []);
  return { playCustom, stop };
}

/** @param {NoticeLanguage} lang */
function useControllerUiState(lang) {
  const [targetLang, setTargetLang] = useState("auto");
  const [largeFont, setLargeFont] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [loadedDict, setLoadedDict] = useState(() => ({
    lang: /** @type {NoticeLanguage} */ ("en"),
    dict: getSyncTranslation("en"),
  }));

  useEffect(() => {
    if (lang !== "bn" && lang !== "hi") return undefined;
    let active = true;
    loadTranslation(lang).then((dict) => {
      if (active) setLoadedDict({ lang, dict });
    });
    return () => {
      active = false;
    };
  }, [lang]);

  const t = loadedDict.lang === lang ? loadedDict.dict : getSyncTranslation(lang);

  return {
    targetLang,
    setTargetLang,
    largeFont,
    setLargeFont,
    verificationModalOpen,
    setVerificationModalOpen,
    t,
  };
}

/** Root UI controller hook coordinating language, input state, decoding, and header audio. */
export function useNoticeAppController() {
  const [lang, setLang] = useState(/** @type {NoticeLanguage} */ ("en"));
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang || "en";
    }
  }, [lang]);
  const ui = useControllerUiState(lang);
  const headerAudio = useLazyHeaderAudio();
  const resetDecodeRef = useRef(/** @type {(() => void) | null} */ (null));
  const stopHeaderAudioRef = useRef(headerAudio.stop);
  useEffect(() => {
    stopHeaderAudioRef.current = headerAudio.stop;
  }, [headerAudio.stop]);

  const noticeInput = useNoticeInput({
    initialMode: /** @type {import("../types.js").InputMode} */ (INPUT_MODES.UPLOAD),
    onReset: () => {
      resetDecodeRef.current?.();
      stopHeaderAudioRef.current?.();
    },
  });
  const decode = useDecode({ lang, targetLang: ui.targetLang, noticeInput });
  useEffect(() => {
    resetDecodeRef.current = decode.resetDecodeState;
  }, [decode.resetDecodeState]);
  useDecodeShortcut(decode.handleDecode);

  const handleListenPage = () => {
    const summary = decode.resultData
      ? decode.resultData.spokenSummary || decode.resultData.simpleSummary
      : "";
    headerAudio.playCustom(`${ui.t.brandName}. ${ui.t.heroSubtitle} ${summary}`, lang);
  };
  const handleSetLang = (/** @type {NoticeLanguage} */ newLang) => {
    headerAudio.stop();
    stopNativeSpeechSynthesis();
    setLang(newLang);
  };

  return { lang, ...ui, noticeInput, decode, handleListenPage, handleSetLang };
}
