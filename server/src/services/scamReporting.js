/**
 * @fileoverview GOI helpline channel resolution and safety spoken-summary normalization.
 */

import { VERDICT } from "../constants.js";
import {
  DEFAULT_REPORTING_STEPS,
  SPOKEN_WARNING_PHRASES,
  normalizeChannelFields,
  resolveDefaultGoiChannel,
} from "./scamRules.js";

/**
 * Populates verified GOI helpline and portal details whenever verdict is "scam".
 *
 * @param {Record<string, any>} data - Mutable normalized response object.
 * @returns {void}
 */
export function normalizeScamReporting(data) {
  if (data.verdict !== VERDICT.SCAM) {
    data.scamReporting = null;
    return;
  }

  const raw =
    data.scamReporting && typeof data.scamReporting === "object" ? data.scamReporting : {};
  const category = String(raw.scamCategory || "").trim() || "Cybercrime / Online Financial Fraud";
  const defaults = resolveDefaultGoiChannel(category);
  const channel = normalizeChannelFields(raw, defaults);
  const steps = (Array.isArray(raw.reportingSteps) ? raw.reportingSteps : [])
    .map((/** @type {unknown} */ s) => String(s).trim())
    .filter(Boolean);

  data.scamReporting = {
    isScam: true,
    scamCategory: category,
    ...channel,
    reportingSteps: steps.length ? steps : DEFAULT_REPORTING_STEPS,
  };
}

/**
 * Ensures spokenSummary contains an explicit safety warning for scam notices.
 *
 * @param {Record<string, any>} data - Mutable normalized response object.
 * @returns {void}
 */
export function normalizeSpokenSummary(data) {
  data.spokenSummary =
    typeof data.spokenSummary === "string" ? data.spokenSummary : data.simpleSummary.slice(0, 150);

  if (data.verdict !== VERDICT.SCAM) return;
  const lower = data.spokenSummary.toLowerCase();
  const hasWarning = SPOKEN_WARNING_PHRASES.some(
    (phrase) => lower.includes(phrase) || data.spokenSummary.includes(phrase)
  );
  if (!hasWarning) {
    data.spokenSummary = `Do not pay or share any OTP! ${data.spokenSummary}`;
  }
}
