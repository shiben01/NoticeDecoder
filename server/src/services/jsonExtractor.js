/**
 * @fileoverview JSON extraction and non-JSON descriptive record normalization helpers.
 */

import { URGENCY, VERDICT, normalizeLanguage } from "../constants.js";

/** @typedef {import("../../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */

const FALLBACK_COPY = {
  en: {
    issuer: "Personal / Academic Record",
    title: "Curriculum Vitae / Personal Profile",
    type: "Personal Document",
    q1: "1. What is this document?",
    q2: "2. Do you need to take any action or panic?",
    a2: "No action or payment is required. This is a personal document, not an official legal demand or notice.",
    q3: "3. What should you do with it?",
    a3: "Store this document safely in your personal records or portfolio.",
    plainMeaning:
      "This is a personal or educational document with no pending legal or financial obligations.",
    stepTitle: "Save in Personal Records",
    stepDetail: "No legal response or payment is required.",
    spoken: "This document is a personal or academic record. No action or payment is required.",
  },
  bn: {
    issuer: "ব্যক্তিগত / শিক্ষাগত রেকর্ড",
    title: "জীবনবৃত্তান্ত / ব্যক্তিগত প্রোফাইল",
    type: "ব্যক্তিগত নথি",
    q1: "১. এই নথিটি কী?",
    q2: "২. আপনার কি কোনো পদক্ষেপ বা চিন্তা করার দরকার আছে?",
    a2: "না, কোনো টাকা দেওয়ার বা চিন্তার কারণ নেই। এটি কোনো সরকারি নোটিশ বা আইনি দাবি নয়।",
    q3: "৩. এটি দিয়ে আপনার কী করা উচিত?",
    a3: "এটি আপনার নিজস্ব নথিপত্র বা ডিজিলকারে নিরাপদে সংরক্ষণ করে রাখুন।",
    plainMeaning: "এটি একটি ব্যক্তিগত তথ্যসম্বলিত নথি, যার সাথে কোনো আইনি বা আর্থিক দেনা জড়িত নেই।",
    stepTitle: "রেকর্ডে সংরক্ষণ করুন",
    stepDetail: "কোনো আইনি জবাব বা প্রতিক্রিয়া জানানোর প্রয়োজন নেই।",
    spoken: "এটি একটি ব্যক্তিগত বা শিক্ষাগত নথি। কোনো টাকা দেওয়ার বা চিন্তার কারণ নেই।",
  },
  hi: {
    issuer: "व्यक्तिगत / शैक्षणिक रिकॉर्ड",
    title: "बायोडाटा / व्यक्तिगत प्रोफ़ाइल",
    type: "व्यक्तिगत दस्तावेज़",
    q1: "1. यह दस्तावेज़ क्या है?",
    q2: "2. क्या आपको कोई कार्रवाई या चिंता करने की ज़रूरत है?",
    a2: "नहीं, कोई भुगतान या चिंता करने की ज़रूरत नहीं है। यह कोई सरकारी नोटिस या कानूनी मांग नहीं है।",
    q3: "3. आपको इसके साथ क्या करना चाहिए?",
    a3: "इसे अपने व्यक्तिगत रिकॉर्ड या डिजिलॉकर में सुरक्षित रखें।",
    plainMeaning: "यह एक व्यक्तिगत दस्तावेज़ है, जिसमें कोई कानूनी या वित्तीय देनदारी नहीं है।",
    stepTitle: "रिकॉर्ड में सुरक्षित रखें",
    stepDetail: "किसी कानूनी जवाब या प्रतिक्रिया की आवश्यकता नहीं है।",
    spoken: "यह एक व्यक्तिगत या शैक्षणिक दस्तावेज़ है। किसी भुगतान या चिंता की आवश्यकता नहीं है।",
  },
};

/**
 * Builds a structured benign record payload when the AI returns prose instead of JSON.
 *
 * @param {string} cleanDescription - Plain-text description returned by the model.
 * @param {'en' | 'bn' | 'hi'} lang - Normalized language code.
 * @returns {NoticeDecodeResponse} Localized structured record response.
 */
function buildNonJsonFallbackResponse(cleanDescription, lang) {
  const copy = FALLBACK_COPY[lang] || FALLBACK_COPY.en;
  return {
    verdict: /** @type {import("../../../shared/noticeSchema.js").NoticeVerdict} */ (
      VERDICT.GENUINE
    ),
    urgency: /** @type {import("../../../shared/noticeSchema.js").NoticeUrgency} */ (
      URGENCY.NO_ACTION
    ),
    issuer: copy.issuer,
    noticeTitle: copy.title,
    referenceNumber: null,
    noticeType: copy.type,
    deadline: null,
    daysRemaining: null,
    amount: null,
    redFlags: [],
    simpleSummary: cleanDescription,
    qa: [
      { question: copy.q1, answer: cleanDescription.slice(0, 300) },
      { question: copy.q2, answer: copy.a2 },
      { question: copy.q3, answer: copy.a3 },
    ],
    originalClause: "",
    plainMeaning: copy.plainMeaning,
    steps: [{ title: copy.stepTitle, detail: copy.stepDetail }],
    documentsNeeded: [],
    requiredDocuments: [],
    scamReporting: null,
    spokenSummary: copy.spoken,
  };
}

/**
 * Attempts JSON.parse safely, returning null on invalid JSON.
 *
 * @param {string} candidate - Candidate JSON string.
 * @returns {Record<string, any> | null} Parsed object or null.
 */
function tryParseJsonObject(candidate) {
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Extracts a JSON object directly, from fenced code blocks, or via brace bounds.
 *
 * @param {string} text - Raw LLM response string.
 * @returns {Record<string, any> | null} Parsed JSON object or null.
 */
function extractJsonObjectCandidate(text) {
  const direct = tryParseJsonObject(text);
  if (direct) return direct;

  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const fenced = codeBlockMatch?.[1] && tryParseJsonObject(codeBlockMatch[1].trim());
  if (fenced) return fenced;

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return tryParseJsonObject(text.slice(firstBrace, lastBrace + 1).trim());
  }
  return null;
}

/**
 * Extracts and parses JSON from Gemini output, supporting raw JSON, markdown code fences,
 * preambles with outermost JSON braces, truncated JSON detection, and conversational fallback.
 *
 * @param {string} responseText - Raw string returned by Gemini.
 * @param {string} [fallbackLang="en"] - Language used for non-JSON fallback localization.
 * @returns {Record<string, any>} Parsed notice object ready for schema validation.
 */
export function extractAndParseJson(responseText, fallbackLang = "en") {
  if (!responseText || typeof responseText !== "string") {
    throw new Error("Empty response from AI analysis engine.");
  }

  const text = responseText.trim();
  const parsed = extractJsonObjectCandidate(text);
  if (parsed) return parsed;

  if (text.startsWith("{") || /^```json/i.test(text) || /"verdict"\s*:/.test(text)) {
    throw new SyntaxError("Truncated or malformed JSON returned by AI analysis engine.");
  }

  const cleanDescription = text
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  return buildNonJsonFallbackResponse(cleanDescription, normalizeLanguage(fallbackLang));
}
