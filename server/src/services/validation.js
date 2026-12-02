/**
 * @fileoverview Fail-closed response schema normalization for decoded notice outputs.
 */

import {
  DOCUMENT_PRIORITY,
  URGENCY,
  VALID_URGENCIES,
  VALID_VERDICTS,
  VERDICT,
} from "../constants.js";
import { normalizeScamReporting, normalizeSpokenSummary } from "./scamReporting.js";
export { extractAndParseJson } from "./jsonExtractor.js";

/** @typedef {import("../../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * @param {unknown} value - Candidate optional field.
 * @returns {string | null} Trimmed string or null for empty/placeholder strings.
 */
function cleanOptionalString(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();
  const isBlank =
    !trimmed || lower.includes("null") || lower.includes("none") || lower.includes("n/a");
  return isBlank ? null : trimmed;
}

/**
 * Computes whole days remaining until an ISO date deadline.
 *
 * @param {string} deadline - ISO date string or deadline text.
 * @returns {number | null} Days remaining (negative if past), or null if unparseable.
 */
export function calculateDaysRemaining(deadline) {
  try {
    const targetDate = new Date(deadline);
    if (Number.isNaN(targetDate.getTime())) return null;
    return Math.ceil((targetDate.getTime() - Date.now()) / MS_PER_DAY);
  } catch {
    return null;
  }
}

/**
 * @param {Record<string, any>} data - Mutable notice response object.
 */
function normalizeVerdictAndUrgency(data) {
  const raw = typeof data.verdict === "string" ? data.verdict.toLowerCase().trim() : "";
  data.verdict = VALID_VERDICTS.includes(/** @type {any} */ (raw)) ? raw : VERDICT.ACTION;

  if (data.verdict === VERDICT.SCAM) {
    data.urgency = URGENCY.URGENT;
    return;
  }

  if (!VALID_URGENCIES.includes(/** @type {any} */ (data.urgency))) {
    data.urgency =
      data.verdict === VERDICT.ACTION || data.deadline ? URGENCY.URGENT : URGENCY.NO_ACTION;
  }
}

/**
 * @param {Record<string, any>} data - Mutable notice response object.
 */
function normalizeDeadlineAndAmount(data) {
  data.deadline = cleanOptionalString(data.deadline);
  data.amount = cleanOptionalString(data.amount);

  if (data.urgency === URGENCY.NO_ACTION || data.urgency === URGENCY.INFORMATIONAL) {
    data.deadline = null;
    data.daysRemaining = null;
    return;
  }
  data.daysRemaining = data.deadline ? calculateDaysRemaining(data.deadline) : null;
}

/**
 * @param {Record<string, any>} data - Mutable notice response object.
 */
function normalizeQaItems(data) {
  data.qa = Array.isArray(data.qa)
    ? data.qa.map((/** @type {any} */ item) => ({
        question: String(item?.question || ""),
        answer: String(item?.answer || ""),
      }))
    : [];

  if (data.qa.length >= 3) return;

  const isBenign = data.urgency === URGENCY.NO_ACTION || data.urgency === URGENCY.INFORMATIONAL;

  data.qa = isBenign
    ? [
        { question: "1. What is this document?", answer: data.simpleSummary },
        {
          question: "2. Do you need to take any action or panic?",
          answer:
            "No action or payment is required. This is an official record or milestone document.",
        },
        {
          question: "3. What should you do with it?",
          answer:
            "Store this document securely in your personal records, portfolio, or DigiLocker.",
        },
      ]
    : [
        { question: "1. What triggered this notice?", answer: data.simpleSummary },
        {
          question: "2. Do you need to panic?",
          answer: "No, follow official procedures calmly and verify with the issuing authority.",
        },
        {
          question: "3. What is the financial bottom line?",
          answer: data.amount
            ? `Total amount referenced: ${data.amount}`
            : "No specific financial demand identified.",
        },
      ];
}

/**
 * @param {Record<string, any>} data - Mutable notice response object.
 */
function normalizeSteps(data) {
  data.steps = Array.isArray(data.steps)
    ? data.steps
        .map((/** @type {any} */ s) => ({
          title: String(s?.title || "").trim(),
          detail: String(s?.detail || "").trim(),
        }))
        .filter((/** @type {{ title: string }} */ s) => s.title)
    : [];

  const needsAction =
    data.urgency === URGENCY.URGENT || data.urgency === URGENCY.ACTION_RECOMMENDED;

  if (data.steps.length === 0 && needsAction) {
    data.steps = [
      {
        title: "Review Notice Details",
        detail: "Read through the specific instructions and reference numbers carefully.",
      },
      {
        title: "Verify on Official Portal",
        detail: "Consult official government portals or the issuing authority directly.",
      },
    ];
  }
}

/**
 * @param {unknown} doc - Raw document item.
 * @returns {import("../../../shared/noticeSchema.js").RequiredDocument | null} Normalized document or null.
 */
function mapStructuredDoc(doc) {
  if (!doc || typeof doc !== "object") return null;
  const record = /** @type {Record<string, unknown>} */ (doc);
  const name = String(record.documentName || record.name || "").trim();
  if (!name) return null;
  const isApplicable = String(record.priority || "")
    .toLowerCase()
    .includes("applicable");
  return {
    documentName: name,
    reason:
      String(record.reason || record.detail || "").trim() ||
      "Required for verification and records under this notice.",
    priority: isApplicable
      ? /** @type {const} */ ("If Applicable")
      : /** @type {const} */ ("Mandatory"),
  };
}

/**
 * @param {Record<string, any>} data - Mutable notice response object.
 */
function normalizeRequiredDocuments(data) {
  data.documentsNeeded = Array.isArray(data.documentsNeeded)
    ? data.documentsNeeded.map((/** @type {unknown} */ d) => String(d).trim()).filter(Boolean)
    : [];

  const rawDocs = Array.isArray(data.requiredDocuments) ? data.requiredDocuments : [];
  data.requiredDocuments = rawDocs.map(mapStructuredDoc).filter(Boolean);

  if (data.requiredDocuments.length === 0 && data.documentsNeeded.length > 0) {
    data.requiredDocuments = data.documentsNeeded.map(
      (/** @type {string} */ doc, /** @type {number} */ idx) => ({
        documentName: doc,
        reason: "Required to verify your identity and substantiate notice compliance.",
        priority: idx === 0 ? DOCUMENT_PRIORITY.MANDATORY : DOCUMENT_PRIORITY.IF_APPLICABLE,
      })
    );
  }
}

/**
 * Validates and normalizes parsed Gemini output into a strict NoticeDecodeResponse.
 *
 * @param {Record<string, any>} data - Raw parsed AI or sample payload.
 * @returns {NoticeDecodeResponse} Normalized and validated notice decode response.
 */
export function validateNoticeResponse(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid response: not an object");
  }

  normalizeVerdictAndUrgency(data);
  data.issuer = typeof data.issuer === "string" ? data.issuer : "Unknown Authority";
  data.noticeTitle = typeof data.noticeTitle === "string" ? data.noticeTitle : "Official Document";
  data.referenceNumber = typeof data.referenceNumber === "string" ? data.referenceNumber : null;
  data.noticeType = typeof data.noticeType === "string" ? data.noticeType : "Official Record";
  data.redFlags = Array.isArray(data.redFlags)
    ? data.redFlags.map((/** @type {unknown} */ f) => String(f).trim()).filter(Boolean)
    : [];
  data.simpleSummary =
    typeof data.simpleSummary === "string" ? data.simpleSummary : "Official document summary.";
  data.originalClause = typeof data.originalClause === "string" ? data.originalClause : "";
  data.plainMeaning = typeof data.plainMeaning === "string" ? data.plainMeaning : "";

  normalizeDeadlineAndAmount(data);
  normalizeQaItems(data);
  normalizeSteps(data);
  normalizeRequiredDocuments(data);
  normalizeScamReporting(data);
  normalizeSpokenSummary(data);

  return /** @type {NoticeDecodeResponse} */ (data);
}
