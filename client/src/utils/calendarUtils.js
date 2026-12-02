/**
 * @fileoverview Deadline calculation and iCalendar (.ics) event generation utilities.
 */

import { URGENCY } from "../constants.js";

const MS_PER_DAY = 1000 * 60 * 60 * 24;
/** @type {Record<string, string>} */
const LOCALE_MAP = { hi: "hi-IN", bn: "bn-IN", en: "en-IN" };

/**
 * Computes date difference and formatted localized date display for a valid target date.
 *
 * @param {Date} targetDate - Parsed deadline date object.
 * @param {string} lang - Active UI language code.
 */
function computeDateDeadlineInfo(targetDate, lang) {
  const today = new Date();
  const diffTime = targetDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil(diffTime / MS_PER_DAY);
  const formatted = targetDate.toLocaleDateString(LOCALE_MAP[lang] || "en-IN", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return {
    days: diffDays,
    isUrgent: diffDays >= 0 && diffDays <= 7,
    isToday: diffDays === 0,
    isPassed: diffDays < 0,
    formattedDate: `Deadline: ${formatted}`,
  };
}

/**
 * Computes normalized deadline display metadata from a deadline string and urgency state.
 *
 * @param {object} params - Deadline computation inputs.
 * @param {string | null | undefined} params.deadline - Deadline date string or keyword.
 * @param {string | undefined} params.urgency - Notice urgency classification.
 * @param {boolean} [params.isNoAction=false] - Whether document requires no citizen action.
 * @param {string} [params.lang="en"] - Active UI language code.
 * @returns {{
 *   days: number | null,
 *   isUrgent: boolean,
 *   isToday: boolean,
 *   isPassed: boolean,
 *   formattedDate: string
 * } | null} Calculated deadline metadata or null if not applicable.
 */
export function calculateDeadlineInfo({ deadline, urgency, isNoAction = false, lang = "en" }) {
  if (
    !deadline ||
    isNoAction ||
    urgency === URGENCY.NO_ACTION ||
    urgency === URGENCY.INFORMATIONAL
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
    if (Number.isNaN(targetDate.getTime())) {
      return {
        days: null,
        isUrgent: false,
        isToday: false,
        isPassed: false,
        formattedDate: `Deadline: ${deadline}`,
      };
    }
    return computeDateDeadlineInfo(targetDate, lang);
  } catch {
    return null;
  }
}

/**
 * Formats an RFC 5545 iCalendar (.ics) string for a notice response deadline with a 1-day alarm.
 *
 * @param {string} deadline - ISO date or deadline string.
 * @param {string} [noticeTitle="Official Notice Deadline"] - Event title.
 * @param {number} [uidSeed=Date.now()] - Deterministic timestamp/UID seed for testing.
 * @returns {string} CRLF-delimited VCALENDAR payload.
 */
export function buildDeadlineIcsContent(
  deadline,
  noticeTitle = "Official Notice Deadline",
  uidSeed = Date.now()
) {
  const title = noticeTitle || "Official Notice Deadline";
  const parsed = new Date(deadline);
  const validDate = !Number.isNaN(parsed.getTime()) ? parsed : new Date();
  const dateStr = `${validDate.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NoticeDecoder//Official Document Deadline//EN",
    "BEGIN:VEVENT",
    `UID:${uidSeed}@noticedecoder.org`,
    `DTSTAMP:${dateStr}`,
    `DTSTART:${dateStr}`,
    `DTEND:${dateStr}`,
    `SUMMARY:Deadline: ${title}`,
    "DESCRIPTION:Response deadline for official notice. Review your checklist on NoticeDecoder.",
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Reminder: Notice Deadline Tomorrow",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/**
 * Triggers browser download of an `.ics` calendar reminder file.
 *
 * @param {string} deadline - Deadline string used in filename.
 * @param {string} [noticeTitle] - Optional notice title for event summary.
 * @returns {void}
 */
export function downloadDeadlineCalendar(deadline, noticeTitle) {
  if (!deadline) return;

  const icsContent = buildDeadlineIcsContent(deadline, noticeTitle);
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute(
    "download",
    `notice_deadline_${String(deadline).replace(/[^a-zA-Z0-9_-]/g, "_")}.ics`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
