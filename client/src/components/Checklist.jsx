import React, { useState } from "react";
import { TRANSLATIONS } from "../translations";

export default function Checklist({
  steps = [],
  deadline,
  urgency,
  isNoAction = false,
  documentsNeeded = [],
  onOpenVerification,
  lang,
  noticeTitle,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [completedIndices, setCompletedIndices] = useState(new Set());

  // Reset completed indices when steps change
  React.useEffect(() => {
    setCompletedIndices(new Set());
  }, [steps]);

  const toggleTask = (index) => {
    setCompletedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  // Calculate days remaining dynamically from deadline string (no hardcoded numbers)
  const calculateDaysRemaining = () => {
    if (
      !deadline ||
      isNoAction ||
      urgency === "No Action Required" ||
      urgency === "Informational / Record Only"
    ) {
      return null;
    }

    if (String(deadline).toLowerCase().includes("immediate")) {
      return {
        days: 0,
        isUrgent: true,
        isToday: false,
        isPassed: false,
        formattedDate: deadline,
      };
    }

    try {
      const targetDate = new Date(deadline);
      if (isNaN(targetDate.getTime())) {
        return {
          days: null,
          isUrgent: false,
          isToday: false,
          isPassed: false,
          formattedDate: `Deadline: ${deadline}`,
        };
      }

      const today = new Date();
      // Compare by midnight dates
      const diffTime =
        targetDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const formatted = targetDate.toLocaleDateString(
        lang === "hi" ? "hi-IN" : lang === "bn" ? "bn-IN" : "en-IN",
        {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        }
      );

      return {
        days: diffDays,
        isUrgent: diffDays >= 0 && diffDays <= 7,
        isToday: diffDays === 0,
        isPassed: diffDays < 0,
        formattedDate: `Deadline: ${formatted}`,
      };
    } catch {
      return null;
    }
  };

  const remainingInfo = calculateDaysRemaining();
  const hasRealDeadline = Boolean(remainingInfo);

  // Download generated .ics calendar file only when a real deadline is present
  const handleCalendarDownload = () => {
    if (!deadline) return;

    const title = noticeTitle || "Official Notice Deadline";
    const targetDate = new Date(deadline);
    const dateStr = !isNaN(targetDate.getTime())
      ? targetDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z"
      : new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//NoticeDecoder//Official Document Deadline//EN",
      "BEGIN:VEVENT",
      `UID:${Date.now()}@noticedecoder.org`,
      `DTSTAMP:${dateStr}`,
      `DTSTART:${dateStr}`,
      `DTEND:${dateStr}`,
      `SUMMARY:Deadline: ${title}`,
      `DESCRIPTION:Response deadline for official notice. Review your checklist on NoticeDecoder.`,
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Reminder: Notice Deadline Tomorrow",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `notice_deadline_${deadline.replace(/[^a-zA-Z0-9_-]/g, "_")}.ics`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalSteps = steps.length;
  const completedCount = completedIndices.size;
  const allCompleted = totalSteps > 0 && completedCount === totalSteps;

  return (
    <div className="lg:col-span-5 bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col">
      {/* Accent Header Bar */}
      <div
        className={`h-1.5 w-full ${isNoAction ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-cyan-400 to-indigo-500"}`}
      ></div>

      <div className="p-space-md md:p-space-lg space-y-space-lg">
        {/* Title and Counter */}
        <div className="flex items-center justify-between pb-space-xs">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.2)] ${
                isNoAction
                  ? "bg-emerald-500/20 border-emerald-400/30 text-emerald-300"
                  : "bg-cyan-500/20 border-cyan-400/30 text-cyan-300"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
              >
                {isNoAction ? "verified" : "checklist"}
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="font-headline-sm text-headline-sm text-white font-bold leading-snug">
                {isNoAction ? t.noActionTitle || "Record Keeping" : t.nextSteps}
              </h2>
              <p className="font-label-sm text-label-sm text-slate-300 tracking-wide">
                {isNoAction
                  ? t.noActionSubtitle ||
                    "Official Document • Valid for Records"
                  : t.nextStepsSub}
              </p>
            </div>
          </div>

          <div className="text-right">
            {totalSteps > 0 ? (
              <span
                id="steps-counter"
                className={`font-label-sm text-label-sm font-bold px-3 py-1.5 rounded-md border transition-all ${
                  allCompleted
                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                    : "bg-cyan-500/10 border-cyan-400/20 text-cyan-300"
                }`}
              >
                {completedCount} of {totalSteps} {t.completed}
              </span>
            ) : (
              <span
                id="steps-counter"
                className="font-label-sm text-label-sm font-bold px-3 py-1.5 rounded-md border bg-emerald-500/20 border-emerald-400/30 text-emerald-300"
              >
                {t.keepForRecords || "Record"}
              </span>
            )}
          </div>
        </div>

        {/* Days Remaining Banner OR Calm Record Banner */}
        {hasRealDeadline ? (
          <div
            className={`p-4 rounded-xl flex items-center justify-between border ${
              remainingInfo.isPassed
                ? "bg-slate-800/80 border-slate-700 text-slate-300"
                : remainingInfo.isUrgent
                  ? "bg-rose-500/15 border-rose-400/30 text-rose-200"
                  : "bg-amber-500/15 border-amber-400/30 text-amber-200"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`material-symbols-outlined text-[24px] ${
                  remainingInfo.isPassed
                    ? "text-slate-400"
                    : remainingInfo.isUrgent
                      ? "text-rose-400 animate-pulse"
                      : "text-amber-400"
                }`}
              >
                {remainingInfo.isPassed ? "event_busy" : "timer"}
              </span>
              <div className="space-y-0.5">
                <span className="font-label-md text-label-md font-bold block text-white">
                  {remainingInfo.isPassed
                    ? `${t.deadlinePassed || "Deadline Passed"} (${Math.abs(remainingInfo.days)} ${t.daysRemaining} ago)`
                    : remainingInfo.isToday
                      ? t.dueToday || "Due Today"
                      : `${remainingInfo.days} ${t.daysRemaining}`}
                </span>
                <span className="font-label-sm text-label-sm text-slate-300">
                  {remainingInfo.formattedDate}
                </span>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded font-mono text-xs font-bold border ${
                remainingInfo.isPassed
                  ? "bg-slate-700/50 border-slate-600 text-slate-300"
                  : remainingInfo.isUrgent
                    ? "bg-rose-500/30 border-rose-400/40 text-rose-200"
                    : "bg-amber-500/30 border-amber-400/40 text-amber-200"
              }`}
            >
              {remainingInfo.isPassed
                ? "Expired"
                : remainingInfo.isUrgent
                  ? t.urgent
                  : "Notice Window"}
            </span>
          </div>
        ) : (
          <div className="p-4 rounded-xl flex items-center justify-between border bg-emerald-500/10 border-emerald-400/25 text-emerald-200">
            <div className="flex items-center gap-3">
              <span
                className="material-symbols-outlined text-[24px] text-emerald-400"
                aria-hidden="true"
              >
                task_alt
              </span>
              <div className="space-y-0.5">
                <span className="font-label-md text-label-md font-bold block text-white">
                  {t.noActionTitle || "No Action Required"}
                </span>
                <span className="font-label-sm text-label-sm text-emerald-300">
                  {t.noDeadline ||
                    "No Deadline Applicable • Record Keeping Only"}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded font-mono text-xs font-bold border bg-emerald-500/20 border-emerald-400/30 text-emerald-200">
              {t.keepForRecords || "Record"}
            </span>
          </div>
        )}

        {/* Task Checkboxes List OR No Action Reassurance Box */}
        {steps.length > 0 ? (
          <div className="space-y-space-md" id="tasks-list">
            {steps.map((step, idx) => {
              const isChecked = completedIndices.has(idx);
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-3.5 p-4 rounded-xl border transition-all group select-none ${
                    isChecked
                      ? "bg-white/[0.06] border-emerald-400/30 line-through opacity-80"
                      : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 hover:border-sky-400/30"
                  }`}
                >
                  <input
                    id={`task-step-${idx}`}
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleTask(idx)}
                    className="task-checkbox mt-1.5 w-5 h-5 rounded text-sky-500 focus:ring-sky-400 accent-sky-500 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 space-y-1.5">
                    <label
                      htmlFor={`task-step-${idx}`}
                      className={`font-label-md text-label-md font-semibold block leading-snug transition-colors cursor-pointer ${
                        isChecked
                          ? "text-slate-400"
                          : "text-white group-hover:text-cyan-300"
                      }`}
                    >
                      {idx + 1}. {step.title}
                    </label>
                    <p className="font-body-md text-body-md text-slate-300 text-sm leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2 text-slate-300">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span>Document Cleared</span>
            </div>
            <p className="font-body-md text-sm text-slate-300 leading-relaxed">
              {t.noActionCardDesc ||
                "This is an official document or completed milestone record. No action, payment, or response is required from you. Keep it safely in your files or DigiLocker."}
            </p>
          </div>
        )}

        {/* Documents you may need */}
        {documentsNeeded.length > 0 && (
          <div className="space-y-2 pt-space-xs">
            <span className="font-label-sm text-label-sm text-slate-400 uppercase tracking-wider font-semibold block">
              {t.docsNeeded}
            </span>
            <div className="flex flex-wrap gap-2">
              {documentsNeeded.map((doc, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-md bg-white/[0.05] border border-white/10 text-slate-200 font-label-sm text-label-sm font-medium tracking-wide"
                >
                  {doc}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Calendar and Authenticity Actions */}
        <div className="space-y-3 pt-space-sm">
          {hasRealDeadline && (
            <button
              type="button"
              onClick={handleCalendarDownload}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white transition-all font-label-md text-label-md font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.25)] border border-emerald-400/30 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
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
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              qr_code_scanner
            </span>
            <span>{t.verifyNotice}</span>
          </button>
        </div>

        {/* Confirmed NALSA Official Legal Aid Link */}
        <div className="pt-space-sm text-center border-t border-white/10">
          <p className="font-label-sm text-label-sm text-slate-400 leading-relaxed">
            {t.legalAidNote} <br />
            <a
              href="https://nalsa.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-300 hover:text-cyan-200 font-bold hover:underline inline-flex items-center gap-1 mt-1"
            >
              <span
                className="material-symbols-outlined text-[14px]"
                aria-hidden="true"
              >
                support_agent
              </span>
              {t.legalAidLink}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
