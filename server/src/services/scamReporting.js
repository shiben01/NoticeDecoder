/**
 * @fileoverview GOI helpline channel resolution and safety spoken-summary normalization.
 */

import { GOI_SCAM_CHANNELS, VERDICT } from "../constants.js";

const DEFAULT_REPORTING_STEPS = [
  "Preserve screenshots of the fraudulent notice, sender phone/email, and UPI ID.",
  "Keep transaction ID / UTR number ready if any money was transferred.",
  "Call 1930 immediately or lodge a formal cyber complaint on cybercrime.gov.in.",
];

const SPOKEN_WARNING_PHRASES = ["do not pay", "টাকা দেবেন না", "পैसे न दें", "पैसा न दें"];

/**
 * Resolves default GOI helpline/portal matching scam category.
 *
 * @param {string} category - Scam category string.
 * @returns {typeof GOI_SCAM_CHANNELS.CYBERCRIME} Channel metadata.
 */
function resolveDefaultGoiChannel(category) {
  const lower = category.toLowerCase();
  if (lower.includes("consumer") || lower.includes("hospital")) {
    return GOI_SCAM_CHANNELS.CONSUMER;
  }
  if (lower.includes("bank") || lower.includes("rbi") || lower.includes("loan")) {
    return GOI_SCAM_CHANNELS.BANKING;
  }
  return GOI_SCAM_CHANNELS.CYBERCRIME;
}

/**
 * @param {Record<string, any>} raw - Raw scam reporting object.
 * @param {typeof GOI_SCAM_CHANNELS.CYBERCRIME} defaults - Fallback GOI channel metadata.
 * @param {boolean} hasValidNumber - Whether helplineNumber contains digits.
 * @returns {{ portalName: string, portalUrl: string }} Portal name and HTTPS URL.
 */
function resolvePortalFields(raw, defaults, hasValidNumber) {
  if (!hasValidNumber) {
    return { portalName: defaults.portalName, portalUrl: defaults.portalUrl };
  }
  const url = String(raw.portalUrl || "").trim();
  if (!url.startsWith("http")) {
    return {
      portalName: GOI_SCAM_CHANNELS.CYBERCRIME.portalName,
      portalUrl: GOI_SCAM_CHANNELS.CYBERCRIME.portalUrl,
    };
  }
  const name = String(raw.portalName || "").trim();
  return { portalName: name || defaults.portalName, portalUrl: url };
}

/**
 * @param {Record<string, any>} raw - Raw scam reporting object.
 * @param {typeof GOI_SCAM_CHANNELS.CYBERCRIME} defaults - Fallback GOI channel metadata.
 * @returns {{ helplineName: string, helplineNumber: string, portalName: string, portalUrl: string }} Normalized channel fields.
 */
function normalizeChannelFields(raw, defaults) {
  const rawNumber = String(raw.helplineNumber || "").trim();
  const hasValidNumber = Boolean(rawNumber && /\d/.test(rawNumber));
  const rawHelpline = String(raw.helplineName || "").trim();
  return {
    helplineName: hasValidNumber ? rawHelpline || defaults.helplineName : defaults.helplineName,
    helplineNumber: hasValidNumber ? rawNumber : defaults.helplineNumber,
    ...resolvePortalFields(raw, defaults, hasValidNumber),
  };
}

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
