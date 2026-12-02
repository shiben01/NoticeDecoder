import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ isScam: boolean, isNoAction: boolean, isActionRecommended: boolean, isUrgentAction: boolean, t: TranslationDict }} props */
export function VerdictBadge({ isScam, isNoAction, isActionRecommended, isUrgentAction, t }) {
  if (isScam) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-rose-500/20 border border-rose-400/50 text-rose-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(244,63,94,0.25)]">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          warning
        </span>
        {t.verdictScam}
      </span>
    );
  }
  if (isNoAction) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(16,185,129,0.25)]">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          verified
        </span>
        {t.noActionRequired || "No Action Required"}
      </span>
    );
  }
  if (isActionRecommended) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/50 text-cyan-200 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(14,165,233,0.25)]">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          info
        </span>
        {t.actionRecommended || "Action Recommended"}
      </span>
    );
  }
  if (isUrgentAction) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(245,158,11,0.25)]">
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          notification_important
        </span>
        {t.verdictAction}
      </span>
    );
  }
  return null;
}
VerdictBadge.propTypes = {
  isScam: PropTypes.bool,
  isNoAction: PropTypes.bool,
  isActionRecommended: PropTypes.bool,
  isUrgentAction: PropTypes.bool,
  t: PropTypes.object.isRequired,
};

/**
 * @param {boolean} isNoAction
 * @param {boolean} isScam
 * @param {NoticeDecodeResponse} data
 * @param {TranslationDict} t
 * @param {string} deadlineLabel
 */
function resolveCalloutConfig(isNoAction, isScam, data, t, deadlineLabel) {
  if (isNoAction) {
    return {
      box: "bg-emerald-500/15 border-emerald-400/35 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.15)]",
      icon: "task_alt",
      iconCls: "text-emerald-400",
      title: t.noActionTitle || "No Action Required",
      titleCls: "text-emerald-100",
      sub: t.noActionSubtitle || "Official Document • Valid for Records",
      subCls: "text-emerald-300",
    };
  }
  if (isScam) {
    return {
      box: "bg-rose-500/15 border-rose-400/35 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.15)]",
      icon: "warning",
      iconCls: "text-rose-400 animate-pulse",
      title: data.deadline || "Immediate Scam Threat",
      titleCls: "text-rose-100",
      sub: "Do Not Pay or Share OTP",
      subCls: "text-rose-300",
    };
  }
  if (data.deadline && String(data.deadline).trim()) {
    return {
      box: "bg-amber-500/15 border-amber-400/35 text-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.15)]",
      icon: "notification_important",
      iconCls: "text-amber-400 animate-pulse",
      title: deadlineLabel,
      titleCls: "text-white",
      sub: `${t.statutoryCutoff} ${data.deadline}`,
      subCls: "text-amber-300",
    };
  }
  return {
    box: "bg-sky-500/15 border-sky-400/35 text-sky-200 shadow-[0_0_18px_rgba(14,165,233,0.15)]",
    icon: "info",
    iconCls: "text-sky-400",
    title: t.actionRecommended || "Action Recommended",
    titleCls: "text-white",
    sub: "Review Notice Details",
    subCls: "text-sky-300",
  };
}

/** @param {{ isNoAction: boolean, isScam: boolean, data: NoticeDecodeResponse, t: TranslationDict, deadlineLabel: string }} props */
export function StatusCalloutCard({ isNoAction, isScam, data, t, deadlineLabel }) {
  const cfg = resolveCalloutConfig(isNoAction, isScam, data, t, deadlineLabel);
  return (
    <div className={`shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border ${cfg.box}`}>
      <span className={`material-symbols-outlined text-[22px] ${cfg.iconCls}`} aria-hidden="true">
        {cfg.icon}
      </span>
      <div className="leading-tight">
        <span className={`font-label-md text-label-md font-bold block ${cfg.titleCls}`}>
          {cfg.title}
        </span>
        <span className={`font-label-sm text-label-sm font-medium ${cfg.subCls}`}>{cfg.sub}</span>
      </div>
    </div>
  );
}
StatusCalloutCard.propTypes = {
  isNoAction: PropTypes.bool,
  isScam: PropTypes.bool,
  data: PropTypes.object.isRequired,
  t: PropTypes.object.isRequired,
  deadlineLabel: PropTypes.string.isRequired,
};
