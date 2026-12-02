import React, { useState } from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";

/** @param {{ originalClause?: string, plainMeaning?: string, t: import("../types.js").TranslationDict }} props */
function ClauseDetailsPanel({ originalClause, plainMeaning, t }) {
  return (
    <div
      className="mt-3 p-5 rounded-xl bg-[#080d21] border border-sky-400/20 space-y-4 font-body-md text-body-md animate-fade-in"
      id="snippet-panel"
    >
      {originalClause && (
        <div className="space-y-2">
          <span className="font-mono text-xs uppercase tracking-wider text-slate-400 font-bold block">
            {t.originalClauseTitle}
          </span>
          <p className="p-4 rounded-lg bg-black/40 border border-white/5 font-mono text-xs text-slate-300 leading-relaxed">
            &ldquo;{originalClause}&rdquo;
          </p>
        </div>
      )}
      {plainMeaning && (
        <div className="space-y-2">
          <span className="font-mono text-xs uppercase tracking-wider text-cyan-400 font-bold block">
            {t.plainMeaningTitle}
          </span>
          <p className="p-4 rounded-lg bg-sky-950/40 border border-sky-400/30 text-sky-100 text-sm leading-relaxed">
            &ldquo;{plainMeaning}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}

ClauseDetailsPanel.propTypes = {
  originalClause: PropTypes.string,
  plainMeaning: PropTypes.string,
  t: PropTypes.object.isRequired,
};

/**
 * Expandable accordion contrasting raw statutory language against plain-language meaning.
 *
 * @param {{ originalClause?: string, plainMeaning?: string, lang: import("../types.js").NoticeLanguage }} props
 */
export default function ClauseCompare({ originalClause, plainMeaning, lang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [isOpen, setIsOpen] = useState(false);
  if (!originalClause && !plainMeaning) return null;

  return (
    <div className="pt-space-xs">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-slate-200 font-label-md text-label-md hover:bg-white/[0.08] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[18px] text-sky-400" aria-hidden="true">
            balance
          </span>
          <span>{t.compareSnippet}</span>
        </span>
        <span
          className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${isOpen ? "rotate-180" : "rotate-0"}`}
          id="snippet-arrow"
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>
      {isOpen && (
        <ClauseDetailsPanel originalClause={originalClause} plainMeaning={plainMeaning} t={t} />
      )}
    </div>
  );
}

ClauseCompare.propTypes = {
  originalClause: PropTypes.string,
  plainMeaning: PropTypes.string,
  lang: PropTypes.string.isRequired,
};
