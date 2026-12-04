import React, { lazy, Suspense } from "react";
import PropTypes from "prop-types";
import { INPUT_MODES } from "../../constants.js";
import UploadPanel from "../UploadPanel";
import PastePanel from "../PastePanel";

const CameraPanel = lazy(() => import("../CameraPanel"));

/** @typedef {import("../../types.js").NoticeInputController} NoticeInputController */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ message: string, onDismiss: () => void }} props */
export function InputErrorBanner({ message, onDismiss }) {
  return (
    <div
      role="alert"
      className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 flex items-center justify-between text-sm animate-fade-in"
    >
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px] text-rose-400" aria-hidden="true">
          error
        </span>
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="text-rose-300 hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
InputErrorBanner.propTypes = {
  message: PropTypes.string.isRequired,
  onDismiss: PropTypes.func.isRequired,
};

const CAMERA_LOADING_FALLBACK = (
  <div className="p-8 rounded-2xl bg-[#080d21] border border-sky-400/20 text-center text-slate-300 flex items-center justify-center gap-3">
    <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
    <span>Loading camera scanner...</span>
  </div>
);

/**
 * @param {{ activeTab: string, noticeInput: NoticeInputController, selectedFile?: File | null, setSelectedFile?: (f: File | null) => void, noticeText?: string, setNoticeText?: (v: string) => void, t: TranslationDict, onDecode: () => void }} props
 */
export function ActiveInputPanel({
  activeTab,
  noticeInput,
  selectedFile,
  setSelectedFile,
  noticeText,
  setNoticeText,
  t,
  onDecode,
}) {
  if (activeTab === INPUT_MODES.UPLOAD) {
    return (
      <UploadPanel
        noticeInput={noticeInput}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        t={t}
      />
    );
  }
  if (activeTab === INPUT_MODES.PASTE) {
    return (
      <PastePanel
        noticeInput={noticeInput}
        noticeText={noticeText}
        setNoticeText={setNoticeText}
        t={t}
      />
    );
  }
  if (activeTab === INPUT_MODES.CAMERA) {
    return (
      <Suspense fallback={CAMERA_LOADING_FALLBACK}>
        <CameraPanel
          noticeInput={noticeInput}
          t={t}
          autoStart={false}
          onAnalyze={onDecode}
          onSwitchToUpload={() => noticeInput.setMode(INPUT_MODES.UPLOAD)}
        />
      </Suspense>
    );
  }
  return null;
}
ActiveInputPanel.propTypes = {
  activeTab: PropTypes.string.isRequired,
  noticeInput: PropTypes.object.isRequired,
  selectedFile: PropTypes.object,
  setSelectedFile: PropTypes.func,
  noticeText: PropTypes.string,
  setNoticeText: PropTypes.func,
  t: PropTypes.object.isRequired,
  onDecode: PropTypes.func.isRequired,
};
