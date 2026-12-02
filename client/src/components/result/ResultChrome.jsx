import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ isScam: boolean, isSampleResult: boolean, modelName: string, onShare: () => void, t: TranslationDict }} props */
export function ResultTopBar({ isScam, isSampleResult, modelName, onShare, t }) {
  return (
    <div className="max-w-6xl mx-auto flex items-center justify-between mb-space-md px-2">
      <div className="flex items-center gap-2">
        <span
          className={`w-3 h-3 rounded-full ${isScam ? "bg-rose-500" : "bg-emerald-400"} animate-ping`}
        />
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-slate-400 font-bold">
          {isSampleResult ? t.sampleBadge || "Example notice" : t.outputTag} • {modelName}
        </span>
      </div>
      <div className="flex items-center gap-3 font-label-sm text-label-sm text-slate-400">
        <button
          type="button"
          onClick={() => window.print()}
          aria-label={t.printSummary || "Print summary"}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            print
          </span>
          <span>{t.printSummary}</span>
        </button>
        <span>•</span>
        <button
          type="button"
          onClick={onShare}
          aria-label={t.shareLink || "Share summary"}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            share
          </span>
          <span>{t.shareLink}</span>
        </button>
      </div>
    </div>
  );
}
ResultTopBar.propTypes = {
  isScam: PropTypes.bool.isRequired,
  isSampleResult: PropTypes.bool.isRequired,
  modelName: PropTypes.string.isRequired,
  onShare: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ t: TranslationDict, modelName: string, referenceNumber?: string | null }} props */
export function ResultMetadataFooter({ t, modelName, referenceNumber }) {
  return (
    <div className="rounded-2xl bg-[#0c142e]/70 border border-sky-400/20 backdrop-blur-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-300 font-label-sm text-label-sm">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[18px] text-emerald-400" aria-hidden="true">
          security
        </span>
        <span>{t.privacyNotice}</span>
      </div>
      <div className="flex items-center gap-3 text-slate-400">
        <span className="font-mono text-xs text-sky-300">Model: {modelName}</span>
        <span>•</span>
        <span className="font-mono text-xs text-cyan-300">
          Ref: {referenceNumber || "#SEC-CIVIC-IND"}
        </span>
      </div>
    </div>
  );
}
ResultMetadataFooter.propTypes = {
  t: PropTypes.object.isRequired,
  modelName: PropTypes.string.isRequired,
  referenceNumber: PropTypes.string,
};
