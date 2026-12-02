/**
 * @fileoverview Shared schema definitions, types, and domain constants for NoticeDecoder.
 * Used across server validation/AI services and client UI components for strict contract alignment.
 */

/**
 * @typedef {Object} QAItem
 * @property {string} question - Plain-language citizen question.
 * @property {string} answer - Plain-language answer derived from the notice.
 */

/**
 * @typedef {Object} ActionStep
 * @property {string} title - Short imperative step title.
 * @property {string} detail - Clear instruction describing what to do.
 */

/**
 * @typedef {'Mandatory' | 'If Applicable'} DocumentPriority
 */

/**
 * @typedef {Object} RequiredDocument
 * @property {string} documentName - Specific document title required to resolve the notice.
 * @property {string} reason - Short plain-language explanation of why this document is needed.
 * @property {DocumentPriority} priority - Whether the document is mandatory or conditional.
 */

/**
 * @typedef {Object} ScamReporting
 * @property {boolean} isScam - Always true when scamReporting is present.
 * @property {string} scamCategory - Classification of the suspected scam.
 * @property {string} helplineName - Name of the official Government of India helpline.
 * @property {string} helplineNumber - Verified toll-free helpline number (e.g. "1930").
 * @property {string} portalName - Official complaint portal title.
 * @property {string} portalUrl - Verified HTTPS official portal URL.
 * @property {string[]} reportingSteps - Evidence preservation steps before filing a complaint.
 */

/**
 * @typedef {'scam' | 'genuine' | 'action'} NoticeVerdict
 */

/**
 * @typedef {'No Action Required' | 'Informational / Record Only' | 'Action Recommended' | 'Urgent Action Required'} NoticeUrgency
 */

/**
 * @typedef {Object} NoticeDecodeResponse
 * @property {NoticeVerdict} verdict - Classification of the notice ("scam", "genuine", or "action").
 * @property {NoticeUrgency} urgency - Urgency level derived from content and verdict.
 * @property {string} issuer - Organization or authority named on the document.
 * @property {string} noticeTitle - Human-readable title of the notice or document.
 * @property {string | null} referenceNumber - Reference / DIN / case number if present.
 * @property {string} noticeType - Category label of the notice.
 * @property {string | null} deadline - Response cutoff date string (YYYY-MM-DD) or null.
 * @property {number | null} daysRemaining - Whole days until deadline, negative if overdue, or null.
 * @property {string | null} amount - Financial demand or reference amount if applicable.
 * @property {string[]} redFlags - Warning signs found when a notice is suspicious or a scam.
 * @property {string} simpleSummary - Plain-language multi-paragraph explanation for citizens.
 * @property {QAItem[]} qa - Three citizen-oriented Q&A pairs.
 * @property {string} originalClause - Verbatim excerpt from the source notice.
 * @property {string} plainMeaning - Everyday explanation of the quoted clause.
 * @property {ActionStep[]} steps - Ordered checklist steps the citizen should take.
 * @property {string[]} documentsNeeded - Legacy flat list of needed document names.
 * @property {RequiredDocument[]} requiredDocuments - Detailed checklist of documents to prepare.
 * @property {ScamReporting | null} scamReporting - GOI helpline & portal data when verdict is "scam".
 * @property {string} spokenSummary - Concise read-aloud summary in the target language.
 * @property {boolean} [_demo] - Indicates demo-mode response.
 * @property {string} [_model] - Model name used for analysis.
 * @property {boolean} [_cached] - Indicates cached translation response.
 */

/**
 * @typedef {'en' | 'bn' | 'hi'} NoticeLanguage
 */

/**
 * @typedef {Object} ApiErrorPayload
 * @property {string} error - Safe user-facing error message.
 * @property {string} code - Machine-readable error code.
 */

/**
 * @typedef {Object} SampleNoticeItem
 * @property {string} id - Unique sample notice identifier.
 * @property {string} title - Display title of the sample notice.
 * @property {string} label - Short badge/chip label.
 * @property {string} issuer - Issuing organization name.
 * @property {string} sampleText - Raw sample notice text.
 * @property {NoticeDecodeResponse} data - Pre-decoded structured output in target language.
 */

/**
 * @typedef {Object} ServerConfig
 * @property {'development' | 'production' | 'test'} nodeEnv - Runtime environment mode.
 * @property {boolean} isProduction - Whether NODE_ENV === 'production'.
 * @property {number} port - Bound HTTP listening port.
 * @property {string} geminiApiKey - Gemini API key (empty in Demo Mode).
 * @property {string} geminiModel - Active Gemini model identifier.
 * @property {number} geminiTimeoutMs - AI request timeout in milliseconds.
 * @property {boolean} demoMode - Whether bundled samples replace live AI calls.
 * @property {string} clientOrigin - Allowed CORS origin(s).
 * @property {number} rateLimitMax - General API rate limit per window.
 * @property {number} ttsRateLimitMax - TTS endpoint rate limit per window.
 */

/** @type {readonly NoticeVerdict[]} */
export const VALID_VERDICTS = ["scam", "genuine", "action"];

/** @type {readonly NoticeUrgency[]} */
export const VALID_URGENCIES = [
  "No Action Required",
  "Informational / Record Only",
  "Action Recommended",
  "Urgent Action Required",
];

export const URGENCY = {
  NO_ACTION: "No Action Required",
  INFORMATIONAL: "Informational / Record Only",
  ACTION_RECOMMENDED: "Action Recommended",
  URGENT: "Urgent Action Required",
};

export const VERDICT = {
  SCAM: "scam",
  GENUINE: "genuine",
  ACTION: "action",
};

export const DOCUMENT_PRIORITY = {
  MANDATORY: "Mandatory",
  IF_APPLICABLE: "If Applicable",
};

export const GOI_SCAM_CHANNELS = {
  CONSUMER: {
    helplineName: "National Consumer Helpline (NCH)",
    helplineNumber: "1915",
    portalName: "National Consumer Helpline Portal",
    portalUrl: "https://consumerhelpline.gov.in",
  },
  BANKING: {
    helplineName: "RBI Financial Fraud Helpline & Sachet",
    helplineNumber: "14448",
    portalName: "RBI Sachet Fraud Portal",
    portalUrl: "https://sachet.rbi.org.in",
  },
  CYBERCRIME: {
    helplineName: "National Cyber Crime Helpline (Govt. of India)",
    helplineNumber: "1930",
    portalName: "National Cyber Crime Reporting Portal",
    portalUrl: "https://cybercrime.gov.in",
  },
};

export const LIMITS = {
  MAX_FILE_SIZE_BYTES: 8 * 1024 * 1024,
  MAX_FILE_SIZE_MB: 8,
  MAX_TEXT_LENGTH: 20000,
  MAX_TTS_LENGTH: 600,
};

/**
 * Normalizes a requested language code to one of the supported languages.
 *
 * @param {string | undefined | null} lang - Requested language code.
 * @returns {NoticeLanguage} Supported language code, defaulting to 'en'.
 */
export function normalizeLanguage(lang) {
  const normalized = typeof lang === "string" ? lang.toLowerCase().trim() : "";
  if (normalized === "en" || normalized === "bn" || normalized === "hi") {
    return normalized;
  }
  return "en";
}
