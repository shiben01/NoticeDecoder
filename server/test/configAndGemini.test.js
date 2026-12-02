process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it } from "node:test";
import assert from "node:assert/strict";
import { createConfig } from "../src/config.js";
import { decodeNoticeWithGemini, translateNoticeWithGemini } from "../src/services/gemini.js";

const baseCfg = createConfig({
  GEMINI_API_KEY: "secret-api-key-should-never-leak",
  GEMINI_MODEL: "gemini-3.5-flash-lite",
  GEMINI_TIMEOUT_MS: "1000",
  DEMO_MODE: "false",
});

it("config.createConfig applies defaults and parses valid overrides", () => {
  const def = createConfig({});
  assert.equal(def.port, 5000);
  assert.equal(def.nodeEnv, "development");
  assert.equal(def.isProduction, false);
  assert.equal(def.demoMode, true);
  assert.equal(def.geminiModel, "gemini-3.5-flash-lite");
  assert.equal(def.rateLimitMax, 120);

  const prod = createConfig({
    PORT: "8080",
    NODE_ENV: "production",
    GEMINI_API_KEY: "test-key-xyz",
    GEMINI_MODEL: "gemini-custom",
    GEMINI_TIMEOUT_MS: "45000",
    DEMO_MODE: "false",
    CLIENT_ORIGIN: "https://noticedecoder.example.com",
    RATE_LIMIT_MAX: "250",
    TTS_RATE_LIMIT_MAX: "30",
  });
  assert.equal(prod.port, 8080);
  assert.equal(prod.isProduction, true);
  assert.equal(prod.demoMode, false);
  assert.equal(prod.geminiModel, "gemini-custom");
  assert.equal(prod.ttsRateLimitMax, 30);
});

it("config.createConfig rejects invalid PORT, NODE_ENV, DEMO_MODE, and bounds", () => {
  assert.throws(() => createConfig({ PORT: "not-a-number" }), /PORT/);
  assert.throws(() => createConfig({ PORT: "0" }), /between 1 and 65535/);
  assert.throws(() => createConfig({ PORT: "70000" }), /between 1 and 65535/);
  assert.throws(() => createConfig({ NODE_ENV: "staging" }), /NODE_ENV/);
  assert.throws(() => createConfig({ DEMO_MODE: "maybe" }), /DEMO_MODE/);
  assert.throws(() => createConfig({ GEMINI_TIMEOUT_MS: "500" }), /GEMINI_TIMEOUT_MS/);
  assert.throws(() => createConfig({ RATE_LIMIT_MAX: "0" }), /RATE_LIMIT_MAX/);
});

it("decodes multimodal notice cleanly when mocked Gemini succeeds", async () => {
  let capturedParts = null;
  const payload = {
    verdict: "action",
    issuer: "WBSEDCL",
    noticeTitle: "Electricity Bill Notice",
    simpleSummary: "Pay pending bill.",
  };
  const clientFactory = () => ({
    getGenerativeModel: () => ({
      generateContent: async (parts) => {
        capturedParts = parts;
        return { response: { text: () => JSON.stringify(payload) } };
      },
    }),
  });
  const res = await decodeNoticeWithGemini({
    text: "Pay electricity bill",
    file: { buffer: Buffer.from("abc"), mimetype: "image/png" },
    lang: "en",
    config: baseCfg,
    clientFactory,
  });
  assert.equal(res.verdict, "action");
  assert.equal(res.issuer, "WBSEDCL");
  assert.equal(capturedParts.length, 2);
  assert.ok(capturedParts[1].inlineData.data);
});

it("retries once on truncated JSON and succeeds if second attempt recovers", async () => {
  let calls = 0;
  const clientFactory = () => ({
    getGenerativeModel: () => ({
      generateContent: async () => {
        calls += 1;
        const txt =
          calls === 1
            ? '{"verdict": "action", "broken":'
            : JSON.stringify({
                verdict: "action",
                issuer: "Recovered Authority",
                simpleSummary: "Ok.",
              });
        return { response: { text: () => txt } };
      },
    }),
  });
  const res = await decodeNoticeWithGemini({
    text: "Notice text",
    lang: "en",
    config: baseCfg,
    clientFactory,
  });
  assert.equal(calls, 2);
  assert.equal(res.issuer, "Recovered Authority");
});

it("sanitizes errors after timeout or failed retry without leaking API key", async () => {
  let calls = 0;
  const timeoutCfg = { ...baseCfg, geminiTimeoutMs: 25 };
  const clientFactory = () => ({
    getGenerativeModel: () => ({
      generateContent: () =>
        new Promise((resolve) => {
          calls += 1;
          setTimeout(() => resolve({ response: { text: () => "{}" } }), 200);
        }),
    }),
  });

  await assert.rejects(
    () =>
      decodeNoticeWithGemini({
        text: "Slow",
        lang: "en",
        config: timeoutCfg,
        clientFactory,
      }),
    (err) => {
      assert.equal(err.code, "ANALYSIS_UNAVAILABLE");
      assert.equal(err.status, 503);
      assert.ok(!err.message.includes("secret-api-key"));
      return true;
    }
  );
  assert.equal(calls, 2);
});

it("rejects immediately without API key and translates cleanly while preserving verdict", async () => {
  const noKeyCfg = createConfig({ GEMINI_API_KEY: "", DEMO_MODE: "false" });
  await assert.rejects(
    () => decodeNoticeWithGemini({ text: "Hi", config: noKeyCfg }),
    /not configured/
  );

  const clientFactory = () => ({
    getGenerativeModel: () => ({
      generateContent: async () => ({
        response: {
          text: () =>
            JSON.stringify({
              verdict: "genuine",
              issuer: "আয়কর দপ্তর",
              simpleSummary: "বাংলা সারাংশ",
              spokenSummary: "বাংলা সারসংক্ষেপ",
            }),
        },
      }),
    }),
  });
  const translated = await translateNoticeWithGemini({
    noticeData: {
      verdict: "action",
      urgency: "Urgent Action Required",
      deadline: "2026-12-31",
      daysRemaining: 10,
      simpleSummary: "Original summary",
    },
    targetLang: "bn",
    config: baseCfg,
    clientFactory,
  });
  assert.equal(translated.verdict, "action");
  assert.equal(translated.urgency, "Urgent Action Required");
  assert.equal(translated.issuer, "আয়কর দপ্তর");
});
