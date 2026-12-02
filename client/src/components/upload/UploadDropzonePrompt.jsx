import React from "react";
import PropTypes from "prop-types";

/**
 * Renders the empty dropzone invitation with supported file badges.
 *
 * @param {{ t: import("../../types.js").TranslationDict }} props
 */
export default function UploadDropzonePrompt({ t }) {
  return (
    <>
      <div className="relative mb-space-lg">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sky-500/25 to-blue-700/35 border border-sky-400/40 text-cyan-300 flex items-center justify-center shadow-[0_0_25px_rgba(56,189,248,0.25)] transform group-hover:scale-105 transition-transform">
          <span
            className="material-symbols-outlined text-[36px] text-sky-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]"
            aria-hidden="true"
          >
            document_scanner
          </span>
        </div>
        <div className="absolute -bottom-1 -right-2 w-7 h-7 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-[0_0_12px_#22d3ee] font-bold">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
        </div>
      </div>

      <h3 className="font-headline-sm text-headline-sm text-white font-bold mb-2 leading-relaxed">
        {t.dropTitle}
        <span className="text-sky-300 underline decoration-sky-400 underline-offset-4 group-hover:text-cyan-200 transition-colors">
          {t.browseFiles}
        </span>
      </h3>
      <p className="font-body-md text-body-md text-slate-300 max-w-md leading-relaxed">
        {t.uploadDesc}
      </p>

      <div className="mt-space-lg flex flex-wrap items-center justify-center gap-3">
        <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
          {t.tagPdf}
        </span>
        <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
          {t.tagPhotos}
        </span>
        <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
          {t.tagScans}
        </span>
      </div>
    </>
  );
}

UploadDropzonePrompt.propTypes = {
  t: PropTypes.object.isRequired,
};
