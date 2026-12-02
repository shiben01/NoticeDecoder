import React from "react";
import PropTypes from "prop-types";
import { downloadDeadlineCalendar } from "../../utils/calendarUtils.js";

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ isNoAction: boolean, totalSteps: number, completedCount: number, allCompleted: boolean, t: TranslationDict }} props */
export function ChecklistHeader({ isNoAction, totalSteps, completedCount, allCompleted, t }) {
  const iconBoxTone = isNoAction
    ? "bg-emerald-500/20 border-emerald-400/30 text-emerald-300"
    : "bg-cyan-500/20 border-cyan-400/30 text-cyan-300";
  const countTone =
    totalSteps === 0 || allCompleted
      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
      : "bg-cyan-500/10 border-cyan-400/20 text-cyan-300";
  return (
    <div className="flex items-center justify-between pb-space-xs">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.2)] ${iconBoxTone}`}
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {isNoAction ? "verified" : "checklist"}
          </span>
        </div>
        <div className="space-y-1">
          <h2 className="font-headline-sm text-headline-sm text-white font-bold leading-snug">
            {isNoAction ? t.noActionTitle || "Record Keeping" : t.nextSteps}
          </h2>
          <p className="font-label-sm text-label-sm text-slate-300 tracking-wide">
            {isNoAction
              ? t.noActionSubtitle || "Official Document • Valid for Records"
              : t.nextStepsSub}
          </p>
        </div>
      </div>
      <div className="text-right">
        <span
          id="steps-counter"
          className={`font-label-sm text-label-sm font-bold px-3 py-1.5 rounded-md border transition-all ${countTone}`}
        >
          {totalSteps > 0
            ? `${completedCount} of ${totalSteps} ${t.completed}`
            : t.keepForRecords || "Record"}
        </span>
      </div>
    </div>
  );
}
ChecklistHeader.propTypes = {
  isNoAction: PropTypes.bool.isRequired,
  totalSteps: PropTypes.number.isRequired,
  completedCount: PropTypes.number.isRequired,
  allCompleted: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ t: TranslationDict }} props */
function LegalAidFooterNote({ t }) {
  return (
    <div className="pt-space-sm text-center border-t border-white/10">
      <p className="font-label-sm text-label-sm text-slate-400 leading-relaxed">
        {t.legalAidNote} <br />
        <a
          href="https://nalsa.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-300 hover:text-cyan-200 font-bold hover:underline inline-flex items-center gap-1 mt-1"
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            support_agent
          </span>
          {t.legalAidLink}
        </a>
      </p>
    </div>
  );
}
LegalAidFooterNote.propTypes = { t: PropTypes.object.isRequired };

/** @param {{ hasRealDeadline: boolean, deadline?: string | null, noticeTitle?: string, onOpenVerification?: () => void, t: TranslationDict }} props */
export function ChecklistFooterActions({
  hasRealDeadline,
  deadline,
  noticeTitle,
  onOpenVerification,
  t,
}) {
  return (
    <>
      <div className="space-y-3 pt-space-sm">
        {hasRealDeadline && deadline && (
          <button
            type="button"
            onClick={() => downloadDeadlineCalendar(deadline, noticeTitle)}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white transition-all font-label-md text-label-md font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.25)] border border-emerald-400/30 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              event
            </span>
            <span>{t.setCalendar}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenVerification}
          className="w-full py-3.5 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-sky-400/30 text-cyan-300 transition-all font-label-md text-label-md font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            qr_code_scanner
          </span>
          <span>{t.verifyNotice}</span>
        </button>
      </div>
      <LegalAidFooterNote t={t} />
    </>
  );
}
ChecklistFooterActions.propTypes = {
  hasRealDeadline: PropTypes.bool.isRequired,
  deadline: PropTypes.string,
  noticeTitle: PropTypes.string,
  onOpenVerification: PropTypes.func,
  t: PropTypes.object.isRequired,
};
