import { useState, useEffect, useRef } from "react";
import { TRANSLATIONS } from "../translations.js";
import { INPUT_MODES } from "../constants.js";
import { useNoticeInput } from "./useNoticeInput.js";
import { useDecode } from "./useDecode.js";
import { useAudioPlayer } from "./useAudioPlayer.js";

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

/** @param {NoticeLanguage} lang */
function useControllerUiState(lang) {
  const [targetLang, setTargetLang] = useState("auto");
  const [largeFont, setLargeFont] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const headerAudio = useAudioPlayer({ text: "", lang });
  return {
    targetLang,
    setTargetLang,
    largeFont,
    setLargeFont,
    verificationModalOpen,
    setVerificationModalOpen,
    headerAudio,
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
  const resetDecodeRef = useRef(/** @type {(() => void) | null} */ (null));
  const stopHeaderAudioRef = useRef(ui.headerAudio.stop);
  useEffect(() => {
    stopHeaderAudioRef.current = ui.headerAudio.stop;
  }, [ui.headerAudio.stop]);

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
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const summary = decode.resultData
      ? decode.resultData.spokenSummary || decode.resultData.simpleSummary
      : "";
    ui.headerAudio.playCustom({
      text: `${t.brandName}. ${t.heroSubtitle} ${summary}`,
      lang,
      speed: 1.0,
    });
  };
  const handleSetLang = (/** @type {NoticeLanguage} */ newLang) => {
    ui.headerAudio.stop();
    stopNativeSpeechSynthesis();
    setLang(newLang);
  };

  return { lang, ...ui, noticeInput, decode, handleListenPage, handleSetLang };
}
