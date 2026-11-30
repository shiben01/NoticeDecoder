import React, { lazy, Suspense, useEffect } from "react";
import { TRANSLATIONS } from "../translations";
import { CartoonButton } from "@/components/ui/cartoon-button";
import { useNoticeInput } from "../hooks/useNoticeInput";
import UploadPanel from "./UploadPanel";
import PastePanel from "./PastePanel";
import SampleChips from "./SampleChips";

// Lazy-load CameraPanel (and underlying documentDetector) only when Camera tab is selected
const CameraPanel = lazy(() => import("./CameraPanel"));

export default function InputCard({
  lang,
  targetLang,
  setTargetLang,
  noticeInput: propNoticeInput,
  onDecode,
  loading,
  onSelectSample,
  activeSampleId,
  // Backward-compatible props when instantiated directly in tests
  noticeText,
  setNoticeText,
  selectedFile,
  setSelectedFile,
  error,
  setError,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const fallbackNoticeInput = useNoticeInput();
  const noticeInput = propNoticeInput || fallbackNoticeInput;

  // Backward compatibility synchronization for direct component unit tests
  useEffect(() => {
    if (!propNoticeInput) {
      if (noticeText) {
        fallbackNoticeInput.setMode("paste");
        fallbackNoticeInput.setText(noticeText);
      } else if (selectedFile) {
        fallbackNoticeInput.setMode("upload");
        fallbackNoticeInput.setUploadFile(selectedFile);
      } else if (noticeText === "") {
        fallbackNoticeInput.setText("");
      }
      if (error !== undefined) {
        fallbackNoticeInput.setError(error);
      }
    }
  }, [error, noticeText, propNoticeInput, selectedFile]);

  const activeTab = noticeInput.mode;
  const displayError = noticeInput.error || error;

  const handleTabSwitch = (tab) => {
    noticeInput.setMode(tab);
  };

  const handleDecode = () => {
    if (typeof onDecode === "function") {
      onDecode();
    }
  };

  return (
    <section
      className="max-w-4xl mx-auto mb-space-xl relative z-10"
      id="decoder-section"
    >
      <div className="bg-[#0c142e]/85 backdrop-blur-2xl rounded-[24px] border border-sky-400/25 shadow-[0_12px_45px_rgba(0,0,0,0.5),0_0_35px_rgba(14,165,233,0.15)] p-space-md md:p-space-lg transition-all duration-300 relative overflow-hidden">
        {/* Glow orb */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-sky-500/15 rounded-full blur-2xl pointer-events-none"></div>

        {/* Top Control Bar: Tabs and Language Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-md p-1.5 bg-[#070b1a]/80 border border-white/10 rounded-xl relative z-10">
          <div
            className="flex items-center gap-1.5 w-full sm:w-auto"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "upload"}
              id="tab-upload"
              onClick={() => handleTabSwitch("upload")}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-label-md text-label-md transition-all cursor-pointer ${
                activeTab === "upload"
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(14,165,233,0.35)]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                upload_file
              </span>
              <span>{t.tabUpload}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "paste"}
              id="tab-paste"
              onClick={() => handleTabSwitch("paste")}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-label-md text-label-md transition-all cursor-pointer ${
                activeTab === "paste"
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(14,165,233,0.35)]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px] text-sky-400"
                aria-hidden="true"
              >
                edit_note
              </span>
              <span>{t.tabPaste}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "camera"}
              id="tab-camera"
              onClick={() => handleTabSwitch("camera")}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-label-md text-label-md transition-all cursor-pointer ${
                activeTab === "camera"
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(14,165,233,0.35)]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px] text-cyan-400"
                aria-hidden="true"
              >
                photo_camera
              </span>
              <span>{t.tabCamera}</span>
            </button>
          </div>

          {/* Notice Output Language Selector */}
          <div className="flex items-center gap-2 text-slate-300 font-label-sm text-label-sm pr-2">
            <span
              className="material-symbols-outlined text-[16px] text-sky-400"
              aria-hidden="true"
            >
              language
            </span>
            <span>{t.noticeLangLabel}</span>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              aria-label={t.noticeLangLabel || "Notice Language"}
              className="bg-[#070b1a] text-cyan-300 border border-sky-400/30 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400 cursor-pointer"
            >
              <option value="auto">Auto-Detect</option>
              <option value="en">English (Indian)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="bn">বাংলা (Bengali)</option>
            </select>
          </div>
        </div>

        {/* Error Notification */}
        {displayError && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 flex items-center justify-between text-sm animate-fade-in"
          >
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[20px] text-rose-400"
                aria-hidden="true"
              >
                error
              </span>
              <span>{displayError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                noticeInput.setError(null);
                if (typeof setError === "function") setError(null);
              }}
              aria-label="Dismiss error"
              className="text-rose-300 hover:text-white cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                close
              </span>
            </button>
          </div>
        )}

        {/* Tab 1: Upload Photo / PDF */}
        {activeTab === "upload" && (
          <UploadPanel
            noticeInput={noticeInput}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
            t={t}
          />
        )}

        {/* Tab 2: Paste Notice Text */}
        {activeTab === "paste" && (
          <PastePanel
            noticeInput={noticeInput}
            noticeText={noticeText}
            setNoticeText={setNoticeText}
            t={t}
          />
        )}

        {/* Tab 3: Scan Camera (Lazy-loaded with Suspense) */}
        {activeTab === "camera" && (
          <Suspense
            fallback={
              <div className="p-8 rounded-2xl bg-[#080d21] border border-sky-400/20 text-center text-slate-300 flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                <span>Loading camera scanner...</span>
              </div>
            }
          >
            <CameraPanel
              noticeInput={noticeInput}
              t={t}
              autoStart={false}
              onAnalyze={handleDecode}
              onSwitchToUpload={() => noticeInput.setMode("upload")}
            />
          </Suspense>
        )}

        {/* Realistic Sample Notices Chips Bar */}
        <SampleChips
          onSelectSample={onSelectSample}
          activeSampleId={activeSampleId}
          t={t}
        />

        {/* Main "Decode This Now" Action Button */}
        <div className="mt-space-md flex flex-col items-center justify-center w-full">
          <CartoonButton
            label={loading ? t.decoding : t.decode}
            loading={loading}
            disabled={!noticeInput.hasInput}
            onClick={handleDecode}
          />
        </div>
      </div>
    </section>
  );
}
