import React, { useState } from "react";
import { TRANSLATIONS } from "../translations";
import AudioPlayer from "./AudioPlayer";
import ClauseCompare from "./ClauseCompare";
import Checklist from "./Checklist";
import RequiredDocumentsCard from "./RequiredDocumentsCard";
import ScamReportingCard from "./ScamReportingCard";

export default function ResultView({
  data,
  lang,
  onOpenVerification,
  isSampleResult = false,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [toastMessage, setToastMessage] = useState(null);
  const [currentTimestamp] = useState(() => Date.now());

  if (!data) return null;

  const isScam = data.verdict === "scam";
  const isNoAction =
    data.urgency === "No Action Required" ||
    data.urgency === "Informational / Record Only" ||
    (!data.deadline && data.verdict === "genuine");
  const isActionRecommended =
    !isScam && !isNoAction && data.urgency === "Action Recommended";
  const isUrgentAction =
    !isScam &&
    !isNoAction &&
    (data.urgency === "Urgent Action Required" || data.verdict === "action");
  const hasDeadline = Boolean(data.deadline && String(data.deadline).trim());

  // Dynamic deadline text calculation
  const getDeadlineText = () => {
    if (data.daysRemaining !== undefined && data.daysRemaining !== null) {
      if (data.daysRemaining > 0) {
        return `${t.actionNeededIn} ${data.daysRemaining} ${t.daysRemaining}`;
      } else if (data.daysRemaining === 0) {
        return t.dueToday || "Due Today";
      } else {
        return `${t.deadlinePassed || "Deadline Passed"} (${Math.abs(data.daysRemaining)} days ago)`;
      }
    }
    if (hasDeadline) {
      try {
        const target = new Date(data.deadline);
        if (!isNaN(target.getTime())) {
          const diff = Math.ceil(
            (target.getTime() - currentTimestamp) / (1000 * 60 * 60 * 24)
          );
          if (diff > 0) return `${t.actionNeededIn} ${diff} ${t.daysRemaining}`;
          if (diff === 0) return t.dueToday || "Due Today";
          return `${t.deadlinePassed || "Deadline Passed"} (${Math.abs(diff)} days ago)`;
        }
      } catch {
        /* ignore invalid date string */
      }
      return `${t.actionNeededIn} ${data.deadline}`;
    }
    return t.actionRecommended || "Action Recommended";
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const summaryText = `NoticeDecoder Summary:\nNotice: ${data.noticeTitle || "Official Notice"}\nIssuer: ${data.issuer}\nVerdict: ${data.verdict.toUpperCase()}\nDeadline: ${data.deadline || "N/A"}\n\nSummary:\n${data.simpleSummary}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: data.noticeTitle || "Notice Summary",
          text: summaryText,
        });
      } catch {
        copyToClipboard(summaryText);
      }
    } else {
      copyToClipboard(summaryText);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setToastMessage(t.copiedToast);
      setTimeout(() => setToastMessage(null), 3000);
    });
  };

  return (
    <div className="space-y-space-md">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-label-md font-bold shadow-[0_0_20px_rgba(34,211,238,0.5)] flex items-center gap-2"
          role="status"
        >
          <span
            className="material-symbols-outlined text-[18px]"
            aria-hidden="true"
          >
            check
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Visual Transition Separator */}
      <div className="max-w-6xl mx-auto flex items-center justify-between mb-space-md px-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-3 h-3 rounded-full ${isScam ? "bg-rose-500" : "bg-emerald-400"} animate-ping`}
          ></span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-slate-400 font-bold">
            {isSampleResult ? t.sampleBadge || "Example notice" : t.outputTag} •{" "}
            {data._model || "Gemini 3.5 Flash Lite"}
          </span>
        </div>

        <div className="flex items-center gap-3 font-label-sm text-label-sm text-slate-400">
          <button
            type="button"
            onClick={handlePrint}
            aria-label={t.printSummary || "Print summary"}
            className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              print
            </span>
            <span>{t.printSummary}</span>
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={handleShare}
            aria-label={t.shareLink || "Share summary"}
            className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              share
            </span>
            <span>{t.shareLink}</span>
          </button>
        </div>
      </div>

      {/* Main Result Card */}
      <div className="max-w-6xl mx-auto space-y-space-md relative z-10 print-clean">
        {/* Scam High-Alert Banner (if verdict is scam) */}
        {isScam && (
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
            {data.redFlags && data.redFlags.length > 0 && (
              <div className="pt-2">
                <span className="font-label-sm text-xs uppercase tracking-wider text-rose-300 font-bold block mb-1">
                  {t.redFlagsFound}
                </span>
                <ul className="list-disc list-inside space-y-1 text-sm text-rose-200/90">
                  {data.redFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Government of India Scam Reporting Card (Feature 2) */}
        {isScam && (
          <ScamReportingCard
            scamReporting={
              data.scamReporting || {
                isScam: true,
                scamCategory: "Cybercrime / Online Financial Fraud",
                helplineName: "National Cyber Crime Helpline (Govt. of India)",
                helplineNumber: "1930",
                portalName: "National Cyber Crime Reporting Portal",
                portalUrl: "https://cybercrime.gov.in",
                reportingSteps: [
                  "Take clear screenshots of the message, SMS, or notice and transaction details.",
                  "Note down the sender phone number, email address, or UPI handle.",
                  "Do not delete any messages or communication threads.",
                ],
              }
            }
            lang={lang}
          />
        )}

        {/* Top Header Overview Card */}
        <div className="bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] p-space-md lg:p-space-lg border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-space-md">
            {/* Left Notice Identity Badges */}
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* Example Notice Badge */}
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

                {/* Issuer Badge */}
                <span className="px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-200 font-label-sm text-label-sm font-semibold tracking-wide shadow-sm">
                  {data.issuer || "Official Authority"}
                </span>

                {/* Notice Type Badge */}
                {data.noticeType && (
                  <span className="px-3 py-1 rounded-md bg-blue-600/30 border border-blue-400/40 text-cyan-200 font-label-sm text-label-sm font-bold">
                    {data.noticeType}
                  </span>
                )}

                {/* Reference Number */}
                {data.referenceNumber && (
                  <span className="font-mono text-xs text-slate-400 px-2 py-0.5 rounded bg-white/[0.04]">
                    {data.referenceNumber}
                  </span>
                )}

                {/* Scam-Verdict / Action Status Badge */}
                {isScam && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-rose-500/20 border border-rose-400/50 text-rose-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(244,63,94,0.25)]">
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      warning
                    </span>
                    {t.verdictScam}
                  </span>
                )}
                {isNoAction && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(16,185,129,0.25)]">
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      verified
                    </span>
                    {t.noActionRequired || "No Action Required"}
                  </span>
                )}
                {isActionRecommended && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/50 text-cyan-200 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(14,165,233,0.25)]">
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      info
                    </span>
                    {t.actionRecommended || "Action Recommended"}
                  </span>
                )}
                {isUrgentAction && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 font-label-sm text-label-sm font-bold shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      notification_important
                    </span>
                    {t.verdictAction}
                  </span>
                )}
              </div>

              {/* Main Notice Title */}
              <p className="font-headline-sm text-headline-sm text-white font-bold pt-1">
                {data.noticeTitle}
              </p>
            </div>

            {/* Urgency / Cutoff Chip */}
            {isNoAction ? (
              <div className="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-emerald-500/15 border-emerald-400/35 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.15)]">
                <span
                  className="material-symbols-outlined text-[22px] text-emerald-400"
                  aria-hidden="true"
                >
                  task_alt
                </span>
                <div className="leading-tight">
                  <span className="font-label-md text-label-md font-bold block text-emerald-100">
                    {t.noActionTitle || "No Action Required"}
                  </span>
                  <span className="font-label-sm text-label-sm text-emerald-300 font-medium">
                    {t.noActionSubtitle ||
                      "Official Document • Valid for Records"}
                  </span>
                </div>
              </div>
            ) : isScam ? (
              <div className="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-rose-500/15 border-rose-400/35 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.15)]">
                <span
                  className="material-symbols-outlined text-[22px] text-rose-400 animate-pulse"
                  aria-hidden="true"
                >
                  warning
                </span>
                <div className="leading-tight">
                  <span className="font-label-md text-label-md font-bold block text-rose-100">
                    {data.deadline || "Immediate Scam Threat"}
                  </span>
                  <span className="font-label-sm text-label-sm text-rose-300 font-medium">
                    Do Not Pay or Share OTP
                  </span>
                </div>
              </div>
            ) : hasDeadline ? (
              <div className="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-amber-500/15 border-amber-400/35 text-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.15)]">
                <span
                  className="material-symbols-outlined text-[22px] text-amber-400 animate-pulse"
                  aria-hidden="true"
                >
                  notification_important
                </span>
                <div className="leading-tight">
                  <span className="font-label-md text-label-md font-bold block text-white">
                    {getDeadlineText()}
                  </span>
                  <span className="font-label-sm text-label-sm text-amber-300 font-medium">
                    {t.statutoryCutoff} {data.deadline}
                  </span>
                </div>
              </div>
            ) : (
              <div className="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-sky-500/15 border-sky-400/35 text-sky-200 shadow-[0_0_18px_rgba(14,165,233,0.15)]">
                <span
                  className="material-symbols-outlined text-[22px] text-sky-400"
                  aria-hidden="true"
                >
                  info
                </span>
                <div className="leading-tight">
                  <span className="font-label-md text-label-md font-bold block text-white">
                    {t.actionRecommended || "Action Recommended"}
                  </span>
                  <span className="font-label-sm text-label-sm text-sky-300 font-medium">
                    Review Notice Details
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Audio Readout */}
            <AudioPlayer
              text={data.spokenSummary || data.simpleSummary}
              lang={lang}
            />
          </div>
        </div>

        {/* 7:5 Split Layout (Legal Clarification & Next Steps Checklist) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md items-start">
          {/* Left Column (7 cols): What This Means in Simple Words */}
          <div className="lg:col-span-7 bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col">
            {/* Top Accent Gradient Line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-cyan-400 to-blue-600"></div>

            <div className="p-space-md md:p-space-lg space-y-space-lg">
              {/* Header */}
              <div className="flex items-center justify-between pb-space-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.2)]">
                    <span
                      className="material-symbols-outlined text-[22px]"
                      aria-hidden="true"
                    >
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
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    spellcheck
                  </span>
                  {t.noJargon}
                </span>
              </div>

              {/* Simple Words Main Summary Callout (Dynamic, Length-Aware) */}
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
                      <strong className="text-white font-bold">
                        {data.amount}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* 3 Question & Answer Cards */}
              <div className="space-y-space-md">
                {data.qa &&
                  data.qa.map((item, idx) => {
                    const icons = [
                      "compare_arrows",
                      "sentiment_satisfied",
                      "account_balance",
                    ];
                    const icon = icons[idx % icons.length];
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 hover:border-sky-400/30 transition-all flex items-start gap-3.5"
                      >
                        <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0 mt-1">
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            {icon}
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
                    );
                  })}
              </div>

              {/* Expandable Clause Comparison */}
              <ClauseCompare
                originalClause={data.originalClause}
                plainMeaning={data.plainMeaning}
                lang={lang}
              />
            </div>
          </div>

          {/* Right Column (5 cols): Next Steps Checklist */}
          <Checklist
            steps={data.steps}
            deadline={data.deadline}
            urgency={data.urgency}
            isNoAction={isNoAction}
            documentsNeeded={data.documentsNeeded}
            onOpenVerification={onOpenVerification}
            lang={lang}
            noticeTitle={data.noticeTitle}
          />
        </div>

        {/* Required Documents Checklist Card (Feature 1) */}
        <RequiredDocumentsCard
          documents={data.requiredDocuments}
          documentsNeeded={data.documentsNeeded}
          lang={lang}
        />

        {/* Bottom Ephemeral Privacy Guarantee & Model Line */}
        <div className="rounded-2xl bg-[#0c142e]/70 border border-sky-400/20 backdrop-blur-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-300 font-label-sm text-label-sm">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-[18px] text-emerald-400"
              aria-hidden="true"
            >
              security
            </span>
            <span>{t.privacyNotice}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <span className="font-mono text-xs text-sky-300">
              Model: {data._model || "Gemini 3.5 Flash Lite"}
            </span>
            <span>•</span>
            <span className="font-mono text-xs text-cyan-300">
              Ref: {data.referenceNumber || "#SEC-CIVIC-IND"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
