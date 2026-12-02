import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */
/** @typedef {{ days: number | null, isUrgent: boolean, isToday: boolean, isPassed: boolean, formattedDate: string }} DeadlineInfo */

/**
 * @param {DeadlineInfo} remainingInfo
 * @param {TranslationDict} t
 */
function getDeadlineVisualTheme(remainingInfo, t) {
  if (remainingInfo.isPassed) {
    return {
      container: "bg-slate-800/80 border-slate-700 text-slate-300",
      iconCls: "text-slate-400",
      icon: "event_busy",
      headline: `${t.deadlinePassed || "Deadline Passed"} (${Math.abs(remainingInfo.days ?? 0)} ${t.daysRemaining} ago)`,
      badgeCls: "bg-slate-700/50 border-slate-600 text-slate-300",
      badgeText: "Expired",
    };
  }
  if (remainingInfo.isUrgent) {
    return {
      container: "bg-rose-500/15 border-rose-400/30 text-rose-200",
      iconCls: "text-rose-400 animate-pulse",
      icon: "timer",
      headline: remainingInfo.isToday
        ? t.dueToday || "Due Today"
        : `${remainingInfo.days} ${t.daysRemaining}`,
      badgeCls: "bg-rose-500/30 border-rose-400/40 text-rose-200",
      badgeText: t.urgent,
    };
  }
  return {
    container: "bg-amber-500/15 border-amber-400/30 text-amber-200",
    iconCls: "text-amber-400",
    icon: "timer",
    headline: `${remainingInfo.days} ${t.daysRemaining}`,
    badgeCls: "bg-amber-500/30 border-amber-400/40 text-amber-200",
    badgeText: "Notice Window",
  };
}

/** @param {{ t: TranslationDict }} props */
function NoActionDeadlineCard({ t }) {
  return (
    <div className="p-4 rounded-xl flex items-center justify-between border bg-emerald-500/10 border-emerald-400/25 text-emerald-200">
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-[24px] text-emerald-400" aria-hidden="true">
          task_alt
        </span>
        <div className="space-y-0.5">
          <span className="font-label-md text-label-md font-bold block text-white">
            {t.noActionTitle || "No Action Required"}
          </span>
          <span className="font-label-sm text-label-sm text-emerald-300">
            {t.noDeadline || "No Deadline Applicable • Record Keeping Only"}
          </span>
        </div>
      </div>
      <span className="px-2.5 py-1 rounded font-mono text-xs font-bold border bg-emerald-500/20 border-emerald-400/30 text-emerald-200">
        {t.keepForRecords || "Record"}
      </span>
    </div>
  );
}
NoActionDeadlineCard.propTypes = { t: PropTypes.object.isRequired };

/** @param {{ remainingInfo: DeadlineInfo | null, t: TranslationDict }} props */
export default function DeadlineBanner({ remainingInfo, t }) {
  if (!remainingInfo) return <NoActionDeadlineCard t={t} />;
  const theme = getDeadlineVisualTheme(remainingInfo, t);
  return (
    <div className={`p-4 rounded-xl flex items-center justify-between border ${theme.container}`}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`material-symbols-outlined text-[24px] ${theme.iconCls}`}
        >
          {theme.icon}
        </span>
        <div className="space-y-0.5">
          <span className="font-label-md text-label-md font-bold block text-white">
            {theme.headline}
          </span>
          <span className="font-label-sm text-label-sm text-slate-300">
            {remainingInfo.formattedDate}
          </span>
        </div>
      </div>
      <span className={`px-2.5 py-1 rounded font-mono text-xs font-bold border ${theme.badgeCls}`}>
        {theme.badgeText}
      </span>
    </div>
  );
}

DeadlineBanner.propTypes = {
  remainingInfo: PropTypes.shape({
    days: PropTypes.number,
    isUrgent: PropTypes.bool,
    isToday: PropTypes.bool,
    isPassed: PropTypes.bool,
    formattedDate: PropTypes.string,
  }),
  t: PropTypes.object.isRequired,
};
