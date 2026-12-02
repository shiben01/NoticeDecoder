import { SAMPLE_NOTICES } from "../sampleNotices.js";
import { validateNoticeResponse } from "./validation.js";

/** @typedef {import("../../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../../shared/noticeSchema.js").NoticeLanguage} NoticeLanguage */

const DEMO_MATCH_RULES = [
  {
    key: "certificate",
    keywords: [
      "certificate",
      "internship",
      "completion",
      "receipt",
      "marksheet",
      "degree",
      "acknowledgment",
      "resume",
      "cv",
      "biodata",
      "student",
      "bhowmik",
    ],
  },
  {
    key: "bank",
    keywords: ["cyber", "freeze", "arrest", "otp", "nodal.cybercell", "bank"],
  },
  {
    key: "court",
    keywords: ["court", "summons", "judge", "pleader", "cnr"],
  },
  {
    key: "hospital",
    keywords: ["hospital", "patient", "discharge", "medical"],
  },
  {
    key: "utility",
    keywords: ["electricity", "utility", "disconnection", "power", "wbsedcl"],
  },
];

/**
 * Matches uploaded filename or pasted text against bundled demo notices.
 *
 * @param {string} text - Notice text submitted by client.
 * @param {Express.Multer.File | undefined} file - Uploaded file if present.
 * @returns {string} Matched sample identifier key.
 */
export function matchDemoSampleKey(text, file) {
  const target = `${text}${file ? ` ${file.originalname}` : ""}`.toLowerCase();
  const matched = DEMO_MATCH_RULES.find((rule) =>
    rule.keywords.some((keyword) => target.includes(keyword))
  );
  return matched ? matched.key : "tax";
}

/**
 * Finds a pre-translated bundled sample matching the given noticeData in demo mode.
 *
 * @param {NoticeDecodeResponse} noticeData - Current decoded notice.
 * @param {NoticeLanguage} lang - Target language code.
 * @param {string} geminiModel - Active model name for _model tag.
 * @returns {NoticeDecodeResponse | null} Translated sample payload or null if no match.
 */
export function findMatchingSampleTranslation(noticeData, lang, geminiModel) {
  for (const sample of Object.values(SAMPLE_NOTICES)) {
    const matches =
      sample.data?.en?.referenceNumber === noticeData.referenceNumber ||
      sample.data?.en?.noticeTitle === noticeData.noticeTitle ||
      sample.data?.[lang]?.noticeTitle === noticeData.noticeTitle;

    if (matches) {
      const sampleData = sample.data[lang] || sample.data.en;
      const validated = validateNoticeResponse(JSON.parse(JSON.stringify(sampleData)));
      return {
        ...validated,
        _demo: true,
        _model: `${geminiModel} (Demo Mode)`,
      };
    }
  }
  return null;
}
