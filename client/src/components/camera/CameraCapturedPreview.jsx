import React from "react";
import PropTypes from "prop-types";

/** @param {{ t: import("../../types.js").TranslationDict, onAnalyze?: () => void, onRetake: () => void }} props */
function PreviewActions({ t, onAnalyze, onRetake }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
      <button
        type="button"
        id="analyze-doc-btn"
        onClick={onAnalyze}
        className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 text-white font-label-md text-label-md font-bold shadow-[0_0_25px_rgba(14,165,233,0.4)] transition-all cursor-pointer scale-105"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          auto_awesome
        </span>
        <span>{t.analyzeDocumentBtn || "Analyze Document"}</span>
      </button>
      <button
        type="button"
        id="retake-doc-btn"
        onClick={onRetake}
        className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/15 text-slate-300 font-label-md text-label-md transition-all border border-white/10 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          replay
        </span>
        <span>{t.retakeScanBtn || "Scan Again / Retake"}</span>
      </button>
    </div>
  );
}
PreviewActions.propTypes = {
  t: PropTypes.object.isRequired,
  onAnalyze: PropTypes.func,
  onRetake: PropTypes.func.isRequired,
};

/** @param {{ previewUrl: string, t: import("../../types.js").TranslationDict, onAnalyze?: () => void, onRetake: () => void }} props */
export default function CameraCapturedPreview({ previewUrl, t, onAnalyze, onRetake }) {
  return (
    <div className="space-y-4 max-w-xl mx-auto text-center" id="captured-preview-pane">
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400/70 bg-black aspect-video flex items-center justify-center shadow-[0_0_35px_rgba(16,185,129,0.3)]">
        <img
          src={previewUrl}
          alt="Scanned Document Preview"
          className="w-full h-full object-contain"
        />
        <div className="absolute inset-3 border-2 border-dashed border-emerald-400/60 rounded-xl pointer-events-none" />
        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-400 text-emerald-300 font-label-sm text-label-sm font-semibold flex items-center gap-1.5 shadow-md">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            verified
          </span>
          <span>{t.documentDetected || "Document Locked"}</span>
        </div>
      </div>
      <p className="text-sm font-body-md text-slate-300">
        {t.capturedDocReady || "Document captured cleanly. Click Analyze Document to proceed."}
      </p>
      <PreviewActions t={t} onAnalyze={onAnalyze} onRetake={onRetake} />
    </div>
  );
}

CameraCapturedPreview.propTypes = {
  previewUrl: PropTypes.string.isRequired,
  t: PropTypes.object.isRequired,
  onAnalyze: PropTypes.func,
  onRetake: PropTypes.func.isRequired,
};
