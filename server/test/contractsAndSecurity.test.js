process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { z } from "zod";
import { createApp } from "../src/app.js";
import { createConfig } from "../src/config.js";
import { decodeNoticeWithGemini, translateNoticeWithGemini } from "../src/services/gemini.js";
import { validateNoticeResponse } from "../src/services/validation.js";

const REQUIRED_DOCUMENT_SCHEMA = z.object({
  documentName: z.string().min(1),
  reason: z.string().min(1),
  priority: z.enum(["Mandatory", "If Applicable"]),
});

const SCAM_REPORTING_SCHEMA = z.object({
  isScam: z.literal(true),
  scamCategory: z.string().min(1),
  helplineName: z.string().min(1),
  helplineNumber: z.string().min(1),
  portalName: z.string().min(1),
  portalUrl: z.string().startsWith("https://"),
  reportingSteps: z.array(z.string().min(1)).min(1),
});

const NOTICE_RESPONSE_CONTRACT = z
  .object({
    verdict: z.enum(["scam", "genuine", "action"]),
    urgency: z.enum([
      "No Action Required",
      "Informational / Record Only",
      "Action Recommended",
      "Urgent Action Required",
    ]),
    issuer: z.string().min(1),
    noticeTitle: z.string().min(1),
    referenceNumber: z.string().nullable(),
    noticeType: z.string().min(1),
    deadline: z.string().nullable(),
    daysRemaining: z.number().nullable(),
    amount: z.string().nullable(),
    redFlags: z.array(z.string()),
    simpleSummary: z.string().min(1),
    qa: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })),
    originalClause: z.string().min(1),
    plainMeaning: z.string().min(1),
    steps: z.array(z.object({ title: z.string().min(1), detail: z.string().min(1) })),
    documentsNeeded: z.array(z.string()),
    requiredDocuments: z.array(REQUIRED_DOCUMENT_SCHEMA),
    scamReporting: SCAM_REPORTING_SCHEMA.nullable(),
    spokenSummary: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.verdict === "scam" && !val.scamReporting) {
      ctx.addIssue({ code: "custom", message: "scam verdict requires scamReporting" });
    }
    if (val.verdict !== "scam" && val.scamReporting !== null) {
      ctx.addIssue({ code: "custom", message: "non-scam verdict must have null scamReporting" });
    }
  });

const app = createApp({
  config: createConfig({ NODE_ENV: "test", DEMO_MODE: "true" }),
});
const liveCfg = createConfig({
  GEMINI_API_KEY: "super-secret-key-must-never-surface",
  GEMINI_MODEL: "gemini-3.5-flash-lite",
  GEMINI_TIMEOUT_MS: "1000",
  DEMO_MODE: "false",
});

it("all localized /api/samples conform to shared NoticeDecodeResponse contract", async () => {
  for (const lang of ["en", "bn", "hi"]) {
    const res = await request(app).get(`/api/samples?lang=${lang}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.samples.length, 6);
    for (const sample of res.body.samples) {
      assert.ok(sample.id && sample.title && sample.label);
      const normalized = validateNoticeResponse(JSON.parse(JSON.stringify(sample.data)));
      const parsed = NOTICE_RESPONSE_CONTRACT.safeParse(normalized);
      assert.equal(
        parsed.success,
        true,
        `Sample ${sample.id} (${lang}) contract mismatch: ${JSON.stringify(parsed.error?.issues)}`
      );
    }
  }
});

it("demo /api/decode PDF, PNG, text, and /api/translate satisfy schema contract", async () => {
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const pdfBytes = Buffer.from("%PDF-1.4\n%sample test pdf\n");

  const pngRes = await request(app)
    .post("/api/decode")
    .field("lang", "en")
    .attach("file", pngBytes, { filename: "notice.png", contentType: "application/octet-stream" });
  assert.equal(pngRes.status, 200);
  assert.equal(NOTICE_RESPONSE_CONTRACT.safeParse(pngRes.body).success, true);

  const pdfRes = await request(app)
    .post("/api/decode")
    .field("lang", "hi")
    .attach("file", pdfBytes, { filename: "drive-notice.pdf", contentType: "application/pdf" });
  assert.equal(pdfRes.status, 200);
  assert.equal(NOTICE_RESPONSE_CONTRACT.safeParse(pdfRes.body).success, true);

  const txtRes = await request(app)
    .post("/api/decode")
    .send({ text: "KYC blocked account freeze pay Rs 2000 penalty urgently", lang: "bn" });
  assert.equal(txtRes.status, 200);
  assert.equal(txtRes.body.verdict, "scam");
  assert.equal(NOTICE_RESPONSE_CONTRACT.safeParse(txtRes.body).success, true);

  const trRes = await request(app)
    .post("/api/translate")
    .send({ noticeData: txtRes.body, targetLang: "hi" });
  assert.equal(trRes.status, 200);
  assert.equal(trRes.body.verdict, "scam");
  assert.equal(NOTICE_RESPONSE_CONTRACT.safeParse(trRes.body).success, true);
});

it("handles Gemini safety block cleanly without leaking API key", async () => {
  const safetyClient = () => ({
    getGenerativeModel: () => ({
      generateContent: async () => ({
        response: {
          text: () => {
            throw new Error(`Candidate blocked due to SAFETY key=${liveCfg.geminiApiKey}`);
          },
        },
      }),
    }),
  });
  await assert.rejects(
    () =>
      decodeNoticeWithGemini({
        text: "Suspicious notice",
        lang: "en",
        config: liveCfg,
        clientFactory: safetyClient,
      }),
    (err) =>
      err.status === 503 &&
      err.code === "ANALYSIS_UNAVAILABLE" &&
      !err.message.includes(liveCfg.geminiApiKey)
  );
});

it("handles Gemini SDK 5xx translation failures without leaking API key", async () => {
  const translateErrClient = () => ({
    getGenerativeModel: () => ({
      generateContent: async () => {
        throw Object.assign(new Error(`500 Internal error key=${liveCfg.geminiApiKey}`), {
          code: "500",
        });
      },
    }),
  });
  await assert.rejects(
    () =>
      translateNoticeWithGemini({
        noticeData: /** @type {any} */ ({
          verdict: "action",
          urgency: "Action Recommended",
          deadline: null,
          daysRemaining: null,
          simpleSummary: "Test",
        }),
        targetLang: "bn",
        config: liveCfg,
        clientFactory: translateErrClient,
      }),
    (err) =>
      err.status === 503 &&
      err.code === "TRANSLATION_UNAVAILABLE" &&
      !err.message.includes(liveCfg.geminiApiKey)
  );
});

it("emits strict CSP and core security headers plus trust proxy configuration", async () => {
  assert.equal(app.get("trust proxy"), 1);
  const health = await request(app).get("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.headers["x-content-type-options"], "nosniff");
  assert.equal(health.headers["x-frame-options"], "SAMEORIGIN");
  assert.equal(health.headers["cross-origin-resource-policy"], "cross-origin");
  const csp = health.headers["content-security-policy"] || "";
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /media-src 'self' blob:/);

  const missing = await request(app).get("/api/does-not-exist");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "NOT_FOUND");
});

it("enforces Zod query/body validation and per-route decodeLimiter caps", async () => {
  const badSamples = await request(app).get("/api/samples?lang[]=en&lang[]=hi");
  assert.equal(badSamples.status, 400);
  assert.equal(badSamples.body.code, "BAD_REQUEST");

  const badDecode = await request(app)
    .post("/api/decode")
    .send({ text: { nested: true }, lang: "en" });
  assert.equal(badDecode.status, 400);
  assert.equal(badDecode.body.code, "BAD_REQUEST");

  const limitedApp = createApp({
    config: createConfig({ NODE_ENV: "test", DEMO_MODE: "true" }),
    decodeRateLimitMax: 1,
  });
  const first = await request(limitedApp).post("/api/decode").send({ text: "tax demand notice" });
  assert.equal(first.status, 200);
  const second = await request(limitedApp).post("/api/decode").send({ text: "tax demand notice" });
  assert.equal(second.status, 429);
  assert.equal(second.body.code, "RATE_LIMITED");
});
