import React from "react";
import PropTypes from "prop-types";

/**
 * Renders the high-visibility warning alert and bullet red flags when verdict is "scam".
 *
 * @param {{ redFlags?: string[], t: import("../../types.js").TranslationDict }} props
 */
export default function ScamAlertBanner({ redFlags = [], t }) {
  return (
    <div
      role="alert"
      className="p-5 rounded-2xl bg-rose-950/80 border-2 border-rose-500/60 shadow-[0_0_35px_rgba(244,63,94,0.3)] text-rose-100 space-y-3"
    >
      <div className="flex items-center gap-3 text-rose-300 font-headline-sm font-bold">
        <span
          className="material-symbols-outlined text-[32px] text-rose-400 animate-bounce"
          aria-hidden="true"
        >
          gpp_bad
        </span>
        <span>{t.scamWarningBanner}</span>
      </div>
      <p className="font-body-md text-sm text-rose-200 leading-relaxed font-semibold">
        {t.scamAlertMessage}
      </p>
      {redFlags && redFlags.length > 0 && (
        <div className="pt-2">
          <span className="font-label-sm text-xs uppercase tracking-wider text-rose-300 font-bold block mb-1">
            {t.redFlagsFound}
          </span>
          <ul className="list-disc list-inside space-y-1 text-sm text-rose-200/90">
            {redFlags.map((flag, idx) => (
              <li key={idx}>{flag}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

ScamAlertBanner.propTypes = {
  redFlags: PropTypes.arrayOf(PropTypes.string),
  t: PropTypes.object.isRequired,
};
