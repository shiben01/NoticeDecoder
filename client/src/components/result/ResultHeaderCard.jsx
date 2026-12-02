import React, { useState } from "react";
import PropTypes from "prop-types";
import AudioPlayer from "../AudioPlayer";
import { StatusCalloutCard, VerdictBadge } from "./ResultHeaderBadges.jsx";

/** @typedef {import("../../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/**
 * @param {number} days
 * @param {TranslationDict} t
 */
function formatDayDeltaLabel(days, t) {
  if (days > 0) return `${t.actionNeededIn} ${days} ${t.daysRemaining}`;
  if (days === 0) return t.dueToday || "Due Today";
  return `${t.deadlinePassed || "Deadline Passed"} (${Math.abs(days)} days ago)`;
}

/**
 * @param {NoticeDecodeResponse} data
 * @param {TranslationDict} t
 * @param {number} nowTimestamp
 */
function formatHeaderDeadlineText(data, t, nowTimestamp) {
  if (data.daysRemaining !== undefined && data.daysRemaining !== null) {
    return formatDayDeltaLabel(data.daysRemaining, t);
  }
  if (data.deadline && String(data.deadline).trim()) {
    try {
      const target = new Date(data.deadline);
      if (!Number.isNaN(target.getTime())) {
        return formatDayDeltaLabel(
          Math.ceil((target.getTime() - nowTimestamp) / (1000 * 60 * 60 * 24)),
          t
        );
      }
    } catch {
      /* ignore */
    }
    return `${t.actionNeededIn} ${data.deadline}`;
  }
  return t.actionRecommended || "Action Recommended";
}

/** @param {{ data: NoticeDecodeResponse, isSampleResult: boolean, badgeProps: any, t: TranslationDict }} props */
function NoticeTitleAndBadges({ data, isSampleResult, badgeProps, t }) {
  return (
    <div className="space-y-1.5 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        {isSampleResult && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-purple-500/25 border border-purple-400/40 text-purple-200 font-label-sm text-label-sm font-bold shadow-sm">
            <span
              className="material-symbols-outlined text-[15px] text-purple-300"
              aria-hidden="true"
            >
              bookmark
            </span>
            {t.sampleBadge || "Example notice"}
          </span>
        )}
        <span className="px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-200 font-label-sm text-label-sm font-semibold tracking-wide shadow-sm">
          {data.issuer || "Official Authority"}
        </span>
        {data.noticeType && (
          <span className="px-3 py-1 rounded-md bg-blue-600/30 border border-blue-400/40 text-cyan-200 font-label-sm text-label-sm font-bold">
            {data.noticeType}
          </span>
        )}
        {data.referenceNumber && (
          <span className="font-mono text-xs text-slate-400 px-2 py-0.5 rounded bg-white/[0.04]">
            {data.referenceNumber}
          </span>
        )}
        <VerdictBadge {...badgeProps} />
      </div>
      <p className="font-headline-sm text-headline-sm text-white font-bold pt-1">
        {data.noticeTitle}
      </p>
    </div>
  );
}
NoticeTitleAndBadges.propTypes = {
  data: PropTypes.object.isRequired,
  isSampleResult: PropTypes.bool.isRequired,
  badgeProps: PropTypes.object.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ data: NoticeDecodeResponse, lang: NoticeLanguage, t: TranslationDict, isSampleResult: boolean, isScam: boolean, isNoAction: boolean, isActionRecommended: boolean, isUrgentAction: boolean }} props */
export default function ResultHeaderCard({
  data,
  lang,
  t,
  isSampleResult,
  isScam,
  isNoAction,
  isActionRecommended,
  isUrgentAction,
}) {
  const [nowTimestamp] = useState(() => Date.now());
  const deadlineLabel = formatHeaderDeadlineText(data, t, nowTimestamp);
  const badgeProps = { isScam, isNoAction, isActionRecommended, isUrgentAction, t };

  return (
    <div className="bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] p-space-md lg:p-space-lg border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-space-md">
        <NoticeTitleAndBadges
          data={data}
          isSampleResult={isSampleResult}
          badgeProps={badgeProps}
          t={t}
        />
        <StatusCalloutCard
          isNoAction={isNoAction}
          isScam={isScam}
          data={data}
          t={t}
          deadlineLabel={deadlineLabel}
        />
        <AudioPlayer text={data.spokenSummary || data.simpleSummary} lang={lang} />
      </div>
    </div>
  );
}
ResultHeaderCard.propTypes = {
  data: PropTypes.object.isRequired,
  lang: PropTypes.string.isRequired,
  t: PropTypes.object.isRequired,
  isSampleResult: PropTypes.bool.isRequired,
  isScam: PropTypes.bool.isRequired,
  isNoAction: PropTypes.bool.isRequired,
  isActionRecommended: PropTypes.bool.isRequired,
  isUrgentAction: PropTypes.bool.isRequired,
};
