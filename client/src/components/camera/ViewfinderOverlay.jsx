import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").DocumentBounds} DocumentBounds */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ detectedBounds: DocumentBounds | null }} props */
function OverlayGuideFrame({ detectedBounds }) {
  if (!detectedBounds) {
    return (
      <div className="absolute inset-8 border-2 border-dashed border-cyan-400/35 rounded-xl pointer-events-none z-10 flex items-center justify-center">
        <span className="material-symbols-outlined text-cyan-400/30 text-[48px]" aria-hidden="true">
          crop_free
        </span>
      </div>
    );
  }
  const style = {
    top: `${detectedBounds.y}%`,
    left: `${detectedBounds.x}%`,
    width: `${detectedBounds.width}%`,
    height: `${detectedBounds.height}%`,
  };
  return (
    <div
      style={style}
      className="absolute border-2 border-emerald-400 rounded-lg pointer-events-none z-20 shadow-[0_0_25px_rgba(16,185,129,0.6)] bg-emerald-400/[0.08] transition-all duration-150"
    >
      <div className="absolute -top-1.5 -left-1.5 w-4 h-4 border-t-3 border-l-3 border-emerald-300 rounded-tl" />
      <div className="absolute -top-1.5 -right-1.5 w-4 h-4 border-t-3 border-r-3 border-emerald-300 rounded-tr" />
      <div className="absolute -bottom-1.5 -left-1.5 w-4 h-4 border-b-3 border-l-3 border-emerald-300 rounded-bl" />
      <div className="absolute -bottom-1.5 -right-1.5 w-4 h-4 border-b-3 border-r-3 border-emerald-300 rounded-br" />
    </div>
  );
}
OverlayGuideFrame.propTypes = { detectedBounds: PropTypes.object };

/** @param {{ detectedBounds: DocumentBounds | null, isDocumentReady: boolean, t: TranslationDict }} props */
export default function ViewfinderOverlay({ detectedBounds, isDocumentReady, t }) {
  return (
    <>
      <OverlayGuideFrame detectedBounds={detectedBounds} />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-max max-w-[90%]">
        {detectedBounds ? (
          <div className="px-4 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-400 text-emerald-200 font-label-sm text-label-sm flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.5)] backdrop-blur-md">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold">
              {t.documentDetected || "Document Boundary Locked"}
            </span>
            <span className="text-xs text-emerald-300 opacity-90 hidden sm:inline">
              {isDocumentReady ? t.autoCaptureNotice || "Holding steady..." : "Hold steady"}
            </span>
          </div>
        ) : (
          <div className="px-3.5 py-1.5 rounded-full bg-black/80 border border-sky-400/40 text-cyan-200 font-label-sm text-label-sm flex items-center gap-2 backdrop-blur-md">
            <span
              className="material-symbols-outlined text-[16px] text-cyan-400 animate-spin"
              aria-hidden="true"
            >
              search
            </span>
            <span>{t.alignDocument || "Position certificate or letter inside frame"}</span>
          </div>
        )}
      </div>
    </>
  );
}

ViewfinderOverlay.propTypes = {
  detectedBounds: PropTypes.object,
  isDocumentReady: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
};
