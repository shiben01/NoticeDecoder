import React from "react";
import PropTypes from "prop-types";
import ClauseCompare from "../ClauseCompare";

/** @typedef {import("../../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../../types.js").QAItem} QAItem */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

const QA_ICONS = ["compare_arrows", "sentiment_satisfied", "account_balance"];

/**
 * Renders plain-language explanation, financial reference, Q&A breakdown, and ClauseCompare.
 *
 * @param {{ t: TranslationDict }} props
 */
function ExplanationHeader({ t }) {
  return (
    <div className="flex items-center justify-between pb-space-xs">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.2)]">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            lightbulb
          </span>
        </div>
        <div className="space-y-1">
          <h2 className="font-headline-sm text-headline-sm text-white font-bold leading-snug">
            {t.whatThisMeans}
          </h2>
          <p className="font-label-sm text-label-sm text-slate-300 tracking-wide">
            {t.whatThisMeansSub}
          </p>
        </div>
      </div>
      <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-label-sm text-label-sm font-semibold tracking-wide">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          spellcheck
        </span>
        {t.noJargon}
      </span>
    </div>
  );
}
ExplanationHeader.propTypes = { t: PropTypes.object.isRequired };

/** @param {{ qa?: QAItem[] }} props */
function QaItemsList({ qa }) {
  return (
    <div className="space-y-space-md">
      {qa?.map((item, idx) => (
        <div
          key={idx}
          className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 hover:border-sky-400/30 transition-all flex items-start gap-3.5"
        >
          <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0 mt-1">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {QA_ICONS[idx % QA_ICONS.length]}
            </span>
          </div>
          <div className="space-y-1.5 flex-1">
            <span className="font-label-md text-label-md font-bold text-white block leading-snug">
              {item.question}
            </span>
            <p className="font-body-md text-body-md text-slate-300 leading-relaxed">
              {item.answer}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
QaItemsList.propTypes = { qa: PropTypes.array };

/** @param {{ data: NoticeDecodeResponse, lang: NoticeLanguage, t: TranslationDict }} props */
export default function ExplanationCard({ data, lang, t }) {
  return (
    <div className="lg:col-span-7 bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col">
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-cyan-400 to-blue-600" />
      <div className="p-space-md md:p-space-lg space-y-space-lg">
        <ExplanationHeader t={t} />
        <div className="p-5 rounded-xl bg-gradient-to-r from-sky-950/40 to-blue-950/40 border border-sky-400/30 text-slate-100 space-y-3 shadow-inner">
          <div className="font-body-lg text-body-lg text-slate-100 font-medium leading-relaxed whitespace-pre-line space-y-2">
            {data.simpleSummary}
          </div>
          {data.amount && (
            <div className="flex items-center gap-2.5 font-label-sm text-label-sm text-cyan-300 pt-1 leading-relaxed">
              <span
                className="material-symbols-outlined text-[18px] text-cyan-400 shrink-0"
                aria-hidden="true"
              >
                payments
              </span>
              <span>
                Financial Reference / Amount:{" "}
                <strong className="text-white font-bold">{data.amount}</strong>
              </span>
            </div>
          )}
        </div>
        <QaItemsList qa={data.qa} />
        <ClauseCompare
          originalClause={data.originalClause}
          plainMeaning={data.plainMeaning}
          lang={lang}
        />
      </div>
    </div>
  );
}

ExplanationCard.propTypes = {
  data: PropTypes.shape({
    simpleSummary: PropTypes.string,
    amount: PropTypes.string,
    qa: PropTypes.arrayOf(
      PropTypes.shape({
        question: PropTypes.string,
        answer: PropTypes.string,
      })
    ),
    originalClause: PropTypes.string,
    plainMeaning: PropTypes.string,
  }).isRequired,
  lang: PropTypes.string.isRequired,
  t: PropTypes.object.isRequired,
};
