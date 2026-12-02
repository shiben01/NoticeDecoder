/**
 * @fileoverview Government of India scam helpline channel defaults and portal resolution rules.
 */

import { GOI_SCAM_CHANNELS } from "../constants.js";

/** Default three-step checklist returned when an AI response omits reporting steps. */
export const DEFAULT_REPORTING_STEPS = [
  "Preserve screenshots of the fraudulent notice, sender phone/email, and UPI ID.",
  "Keep transaction ID / UTR number ready if any money was transferred.",
  "Call 1930 immediately or lodge a formal cyber complaint on cybercrime.gov.in.",
];

/** Safety phrases expected in scam spoken summaries across supported languages. */
export const SPOKEN_WARNING_PHRASES = ["do not pay", "টাকা দেবেন না", "पैसे न दें", "पैसा न दें"];

/**
 * Resolves default GOI helpline/portal matching scam category.
 *
 * @param {string} category - Scam category string.
 * @returns {typeof GOI_SCAM_CHANNELS.CYBERCRIME} Channel metadata.
 */
export function resolveDefaultGoiChannel(category) {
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
 * Normalizes portal name and HTTPS URL with safe GOI cybercrime fallback.
 *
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
 * Normalizes helpline name/number and portal fields from raw scam data.
 *
 * @param {Record<string, any>} raw - Raw scam reporting object.
 * @param {typeof GOI_SCAM_CHANNELS.CYBERCRIME} defaults - Fallback GOI channel metadata.
 * @returns {{ helplineName: string, helplineNumber: string, portalName: string, portalUrl: string }} Normalized channel fields.
 */
export function normalizeChannelFields(raw, defaults) {
  const rawNumber = String(raw.helplineNumber || "").trim();
  const hasValidNumber = Boolean(rawNumber && /\d/.test(rawNumber));
  const rawHelpline = String(raw.helplineName || "").trim();
  return {
    helplineName: hasValidNumber ? rawHelpline || defaults.helplineName : defaults.helplineName,
    helplineNumber: hasValidNumber ? rawNumber : defaults.helplineNumber,
    ...resolvePortalFields(raw, defaults, hasValidNumber),
  };
}
