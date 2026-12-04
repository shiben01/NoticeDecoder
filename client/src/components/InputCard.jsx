import React, { lazy, Suspense, useEffect } from "react";
import PropTypes from "prop-types";
import { getSyncTranslation } from "../utils/translationLoader.js";
import { CartoonButton } from "@/components/ui/cartoon-button";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { INPUT_MODES } from "../constants.js";
import InputTabBar from "./InputTabBar.jsx";
import SampleChips from "./SampleChips";
import { ActiveInputPanel } from "./input/InputPanelRouter.jsx";

const InputErrorBanner = lazy(() => import("./input/InputErrorBanner.jsx"));

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").NoticeInputController} NoticeInputController */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/**
 * @param {NoticeInputController | undefined} propNoticeInput
 * @param {NoticeInputController} fallbackNoticeInput
 * @param {{ noticeText?: string, selectedFile?: File | null, error?: string | null }} legacy
 */
function useLegacyInputBridge(
  propNoticeInput,
  fallbackNoticeInput,
  { noticeText, selectedFile, error }
) {
  const { setMode, setText, setUploadFile, setError } = fallbackNoticeInput;
  useEffect(() => {
    if (propNoticeInput) return;
    if (noticeText) {
      setMode(INPUT_MODES.PASTE);
      setText(noticeText);
    } else if (selectedFile) {
      setMode(INPUT_MODES.UPLOAD);
      setUploadFile(selectedFile);
    } else if (noticeText === "") {
      setText("");
    }
    if (error !== undefined) setError(error);
  }, [error, noticeText, propNoticeInput, selectedFile, setError, setMode, setText, setUploadFile]);
}

const SHELL_CARD_CLS =
  "bg-[#0c142e]/85 backdrop-blur-2xl rounded-[24px] border border-sky-400/25 shadow-[0_12px_45px_rgba(0,0,0,0.5),0_0_35px_rgba(14,165,233,0.15)] p-space-md md:p-space-lg transition-all duration-300 relative overflow-hidden";

/** @param {{ message?: string | null, onDismiss: () => void }} props */
function ErrorBannerSlot({ message, onDismiss }) {
  if (!message) return null;
  return (
    <Suspense fallback={null}>
      <InputErrorBanner message={message} onDismiss={onDismiss} />
    </Suspense>
  );
}
ErrorBannerSlot.propTypes = { message: PropTypes.string, onDismiss: PropTypes.func.isRequired };

/** @param {any} props */
function InputCardSurface(props) {
  const {
    t,
    noticeInput,
    targetLang,
    setTargetLang,
    displayError,
    onDismissError,
    onDecode,
    onSelectSample,
    activeSampleId,
    loading,
  } = props;
  return (
    <div className={SHELL_CARD_CLS}>
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-sky-500/15 rounded-full blur-2xl pointer-events-none" />
      <InputTabBar
        activeTab={noticeInput.mode}
        onTabSwitch={(tab) => noticeInput.setMode(tab)}
        targetLang={targetLang}
        setTargetLang={setTargetLang}
        t={t}
      />
      <ErrorBannerSlot message={displayError} onDismiss={onDismissError} />
      <ActiveInputPanel
        activeTab={noticeInput.mode}
        noticeInput={noticeInput}
        selectedFile={props.selectedFile}
        setSelectedFile={props.setSelectedFile}
        noticeText={props.noticeText}
        setNoticeText={props.setNoticeText}
        t={t}
        onDecode={onDecode}
      />
      <SampleChips
        onSelectSample={onSelectSample || (() => {})}
        activeSampleId={activeSampleId}
        t={t}
      />
      <div className="mt-space-md flex flex-col items-center justify-center w-full">
        <CartoonButton
          label={loading ? t.decoding : t.decode}
          loading={loading}
          disabled={!noticeInput.hasInput}
          onClick={onDecode}
        />
      </div>
    </div>
  );
}
InputCardSurface.propTypes = {
  t: PropTypes.object.isRequired,
  noticeInput: PropTypes.object.isRequired,
  targetLang: PropTypes.string.isRequired,
  setTargetLang: PropTypes.func.isRequired,
  displayError: PropTypes.string,
  onDismissError: PropTypes.func.isRequired,
  selectedFile: PropTypes.object,
  setSelectedFile: PropTypes.func,
  noticeText: PropTypes.string,
  setNoticeText: PropTypes.func,
  onDecode: PropTypes.func.isRequired,
  onSelectSample: PropTypes.func,
  activeSampleId: PropTypes.string,
  loading: PropTypes.bool,
};

/**
 * Renders the unified document ingestion card combining Upload, Paste, Camera, and sample chips.
 *
 * @param {{ lang: NoticeLanguage, t?: TranslationDict, targetLang: string, setTargetLang: (v: string) => void, noticeInput?: NoticeInputController, onDecode?: () => void, loading?: boolean, onSelectSample?: (id: string) => void, activeSampleId?: string | null, noticeText?: string, setNoticeText?: (v: string) => void, selectedFile?: File | null, setSelectedFile?: (f: File | null) => void, error?: string | null, setError?: (v: string | null) => void }} props
 */
export default function InputCard(props) {
  const {
    lang,
    t: propT,
    noticeInput: propNoticeInput,
    onDecode,
    noticeText,
    selectedFile,
    error,
    setError,
  } = props;
  const t = propT || getSyncTranslation(lang);
  const fallbackNoticeInput = useNoticeInput();
  useLegacyInputBridge(propNoticeInput, fallbackNoticeInput, { noticeText, selectedFile, error });
  const noticeInput = propNoticeInput || fallbackNoticeInput;

  return (
    <section className="max-w-4xl mx-auto mb-space-xl relative z-10" id="decoder-section">
      <InputCardSurface
        {...props}
        t={t}
        noticeInput={noticeInput}
        displayError={noticeInput.error || error}
        onDismissError={() => {
          noticeInput.setError(null);
          setError?.(null);
        }}
        onDecode={() => {
          if (typeof onDecode === "function") onDecode();
        }}
      />
    </section>
  );
}
InputCard.propTypes = {
  lang: PropTypes.string.isRequired,
  t: PropTypes.object,
  targetLang: PropTypes.string.isRequired,
  setTargetLang: PropTypes.func.isRequired,
  noticeInput: PropTypes.object,
  onDecode: PropTypes.func,
  loading: PropTypes.bool,
  onSelectSample: PropTypes.func,
  activeSampleId: PropTypes.string,
  noticeText: PropTypes.string,
  setNoticeText: PropTypes.func,
  selectedFile: PropTypes.object,
  setSelectedFile: PropTypes.func,
  error: PropTypes.string,
  setError: PropTypes.func,
};
