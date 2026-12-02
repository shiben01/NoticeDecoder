process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateDaysRemaining,
  extractAndParseJson,
  validateNoticeResponse,
} from "../src/services/validation.js";

function buildTaxRawSample() {
  return {
    verdict: "action",
    urgency: "Urgent Action Required",
    issuer: "Income Tax Department",
    noticeTitle: "Section 143(1) Intimation",
    referenceNumber: "DIN-123",
    noticeType: "Tax Demand",
    deadline: "2026-12-31",
    amount: "₹3,420",
    redFlags: [],
    simpleSummary: "Tax assessment notice.\n\nPlease review your AIS mismatch.",
    qa: [
      { question: "1. What triggered this?", answer: "Interest mismatch." },
      { question: "2. Should you panic?", answer: "No." },
      { question: "3. Financial bottom line?", answer: "₹3,420." },
    ],
    originalClause: "Rule 12 discrepancy",
    plainMeaning: "Tax discrepancy reported",
    steps: [{ title: "Check AIS", detail: "Login to portal" }],
    documentsNeeded: ["PAN", "Bank Statement"],
    requiredDocuments: [
      {
        documentName: "PAN Card",
        reason: "Verify identity.",
        priority: "Mandatory",
      },
      {
        documentName: "Bank Statement",
        reason: "Verify interest.",
        priority: "If Applicable",
      },
    ],
    spokenSummary: "This is a tax notice. Please check your portal.",
  };
}

it("validates and normalizes notice output structure with dynamic urgency", () => {
  const validated = validateNoticeResponse(buildTaxRawSample());
  assert.equal(validated.verdict, "action");
  assert.equal(validated.urgency, "Urgent Action Required");
  assert.equal(validated.issuer, "Income Tax Department");
  assert.equal(validated.qa.length, 3);
  assert.equal(validated.steps.length, 1);
  assert.equal(validated.requiredDocuments.length, 2);
  assert.equal(validated.requiredDocuments[0].priority, "Mandatory");
  assert.equal(validated.scamReporting, null);
  assert.ok(typeof validated.daysRemaining === "number");
});

it("populates scamReporting with GOI helplines and cybercrime portal for scam notices", () => {
  const validated = validateNoticeResponse({
    verdict: "scam",
    simpleSummary: "Fake police notice demanding UPI payment.",
    scamReporting: {
      scamCategory: "Fake Police / Digital Arrest Scam",
      helplineNumber: "1930",
    },
  });
  assert.equal(validated.verdict, "scam");
  assert.ok(validated.scamReporting);
  assert.equal(validated.scamReporting.helplineNumber, "1930");
  assert.equal(validated.scamReporting.portalUrl, "https://cybercrime.gov.in");
  assert.ok(validated.scamReporting.reportingSteps.length >= 2);
});

it("enforces fail-closed verdict: missing or invalid defaults to 'action'", () => {
  for (const v of [undefined, null, "", "unknown", "valid", "approved", 123]) {
    const result = validateNoticeResponse({
      verdict: v,
      simpleSummary: "Test summary",
    });
    assert.equal(result.verdict, "action", `Expected 'action' for verdict value ${v}`);
  }
});

it("enforces fail-closed scam urgency and benign certificate classification", () => {
  const scam = validateNoticeResponse({
    verdict: "scam",
    urgency: "No Action Required",
    simpleSummary: "Phishing notice",
  });
  assert.equal(scam.verdict, "scam");
  assert.equal(scam.urgency, "Urgent Action Required");
  assert.match(scam.spokenSummary, /Do not pay or share any OTP/i);

  const cert = validateNoticeResponse({
    verdict: "genuine",
    urgency: "No Action Required",
    issuer: "TechSolutions India",
    simpleSummary: "Internship completion certificate.",
    steps: [],
  });
  assert.equal(cert.verdict, "genuine");
  assert.equal(cert.deadline, null);
  assert.equal(cert.daysRemaining, null);
  assert.equal(cert.qa[1].question, "2. Do you need to take any action or panic?");
  assert.match(cert.qa[1].answer, /No action or payment is required/i);
});

it("supplies default QA items and cleans placeholder dates/amounts", () => {
  const defaults = validateNoticeResponse({
    verdict: "genuine",
    urgency: "No Action Required",
    simpleSummary: "A benign informational notice.",
  });
  assert.equal(defaults.qa.length, 3);
  assert.equal(defaults.deadline, null);

  const cleaned = validateNoticeResponse({
    verdict: "action",
    deadline: "N/A",
    amount: "Rs. 4,500",
    simpleSummary: "Assessment notice",
  });
  assert.equal(cleaned.deadline, null);
  assert.equal(cleaned.amount, "Rs. 4,500");
});

it("computes daysRemaining, channels, non-object errors, and legacy documentsNeeded", () => {
  const future = new Date(Date.now() + 5 * 86400 * 1000).toISOString().slice(0, 10);
  assert.ok(calculateDaysRemaining(future) >= 4);
  assert.ok(calculateDaysRemaining("2020-01-01") < 0);
  assert.equal(calculateDaysRemaining("not-a-date"), null);

  const consumerScam = validateNoticeResponse({
    verdict: "scam",
    simpleSummary: "Fake billing fraud",
    scamReporting: { scamCategory: "Consumer / Fake Hospital Billing Fraud" },
  });
  assert.equal(consumerScam.scamReporting.helplineNumber, "1915");
  assert.equal(consumerScam.scamReporting.portalUrl, "https://consumerhelpline.gov.in");

  const bankScam = validateNoticeResponse({
    verdict: "scam",
    simpleSummary: "Loan scam",
    scamReporting: { scamCategory: "Banking / RBI Loan Scam" },
  });
  assert.equal(bankScam.scamReporting.helplineNumber, "14448");
  assert.equal(bankScam.scamReporting.portalUrl, "https://sachet.rbi.org.in");

  assert.throws(() => validateNoticeResponse(null), /not an object/);
  assert.throws(() => validateNoticeResponse(["bad"]), /not an object/);
  const migrated = validateNoticeResponse({
    verdict: "action",
    documentsNeeded: ["Aadhaar Card", "Bank Passbook"],
    simpleSummary: "KYC update notice.",
  });
  assert.equal(migrated.requiredDocuments[0].priority, "Mandatory");
  assert.equal(migrated.requiredDocuments[1].priority, "If Applicable");
});

it("extractAndParseJson extracts fenced/braced JSON and rejects truncated JSON", () => {
  const fenced = extractAndParseJson(
    'The page contains a resume.\n```json\n{"verdict":"genuine","urgency":"No Action Required","issuer":"Shiben Bhowmik","simpleSummary":"CV."}\n```\nHope this helps!',
    "en"
  );
  assert.equal(fenced.verdict, "genuine");
  assert.equal(fenced.issuer, "Shiben Bhowmik");

  const braced = extractAndParseJson(
    'Analysis: {"verdict":"genuine","urgency":"No Action Required","simpleSummary":"Doc"} - end.',
    "en"
  );
  assert.equal(braced.simpleSummary, "Doc");
  assert.equal(
    extractAndParseJson('```\n{"verdict":"action","simpleSummary":"Notice"}\n```', "en").verdict,
    "action"
  );

  assert.throws(() => extractAndParseJson("", "en"), /Empty response/);
  assert.throws(
    () => extractAndParseJson('{"verdict": "scam", "issuer": "Fake', "en"),
    SyntaxError
  );
  assert.throws(
    () => extractAndParseJson('```json\n{"verdict": "action", "steps": [', "en"),
    SyntaxError
  );
});

it("extractAndParseJson safely builds localized fallback for plain conversational text", () => {
  const en = extractAndParseJson("The page contains a student resume for Shiben Bhowmik.", "en");
  const validated = validateNoticeResponse(en);
  assert.equal(validated.verdict, "genuine");
  assert.equal(validated.urgency, "No Action Required");
  assert.equal(validated.deadline, null);
  assert.equal(validated.qa.length, 3);
  assert.equal(validated.scamReporting, null);

  assert.match(extractAndParseJson("এটি একটি সাধারণ জীবনবৃত্তান্ত।", "bn").issuer, /ব্যক্তিগত/);
  assert.match(extractAndParseJson("यह एक व्यक्तिगत दस्तावेज़ है।", "hi").issuer, /व्यक्तिगत/);
});
