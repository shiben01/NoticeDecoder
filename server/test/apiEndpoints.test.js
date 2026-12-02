process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createConfig } from "../src/config.js";
import { chunkTextForTTS } from "../src/routes/tts.js";
import { SimpleLRU } from "../src/lruCache.js";

const { default: app } = await import("../src/app.js");

it("GET /api/health, /api/nonexistent, and CORS work as expected", async () => {
  const health = await request(app).get("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.status, "healthy");

  const notFound = await request(app).get("/api/nonexistent");
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.code, "NOT_FOUND");

  const blocked = await request(app)
    .get("/api/health")
    .set("Origin", "https://unauthorized-attacker-site.com");
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.code, "CORS_FORBIDDEN");

  const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
  assert.equal(allowed.status, 200);
});

it("GET /api/samples returns localized en/bn/hi samples including certificate, hospital, bank", async () => {
  for (const lang of ["en", "bn", "hi"]) {
    const res = await request(app).get(`/api/samples?lang=${lang}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.samples.length, 6);
    assert.ok(res.body.samples[0].data.simpleSummary);
  }
  const bn = await request(app).get("/api/samples?lang=bn");
  const cert = bn.body.samples.find((s) => s.id === "certificate");
  const hospital = bn.body.samples.find((s) => s.id === "hospital");
  const bank = bn.body.samples.find((s) => s.id === "bank");
  assert.equal(cert.data.urgency, "No Action Required");
  assert.ok(hospital.data.requiredDocuments.length >= 3);
  assert.equal(bank.data.scamReporting.helplineNumber, "1930");
  assert.equal(bank.data.scamReporting.portalUrl, "https://cybercrime.gov.in");
});

it("POST /api/translate validates input and translates notices across bn and hi in Demo Mode", async () => {
  const bad = await request(app).post("/api/translate").send({});
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, "INVALID_NOTICE_DATA");

  const noticeData = {
    verdict: "action",
    urgency: "Urgent Action Required",
    issuer: "Income Tax Department (India)",
    noticeTitle: "Tax Assessment Mismatch Notice • Assessment Year 2024-25",
    referenceNumber: "DIN: #ITD-2024-88392K",
    simpleSummary: "The Tax Department reviewed your tax return.",
    _demo: true,
  };
  const resBn = await request(app).post("/api/translate").send({ noticeData, targetLang: "bn" });
  assert.equal(resBn.status, 200);
  assert.match(resBn.body.issuer, /আয়কর দপ্তর/);

  const resHi = await request(app).post("/api/translate").send({ noticeData, targetLang: "hi" });
  assert.equal(resHi.status, 200);
  assert.match(resHi.body.issuer, /आयकर विभाग/);
});

it("POST /api/tts validates length, handles bn request, chunks, caches, and returns 503 on failure", async () => {
  assert.equal((await request(app).post("/api/tts").send({})).status, 400);
  const longRes = await request(app)
    .post("/api/tts")
    .send({ text: "a".repeat(605), lang: "en" });
  assert.equal(longRes.status, 400);
  assert.match(longRes.body.error, /600 character/i);

  const liveOrUnavailable = await request(app)
    .post("/api/tts")
    .send({ text: "নমস্কার।", lang: "bn" });
  assert.ok(liveOrUnavailable.status === 200 || liveOrUnavailable.status === 503);

  let fetchCalls = 0;
  const mockApp = createApp({
    config: createConfig({
      DEMO_MODE: "true",
      RATE_LIMIT_MAX: "50",
      TTS_RATE_LIMIT_MAX: "50",
    }),
    ttsFetch: async () => {
      fetchCalls += 1;
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([0x49, 0x44, 0x33]).buffer,
      };
    },
  });
  const payload = {
    text: "First sentence. Second sentence! " + "word ".repeat(35),
    lang: "hi",
  };
  const first = await request(mockApp).post("/api/tts").send(payload);
  assert.equal(first.status, 200);
  assert.ok(fetchCalls >= 2);
  const second = await request(mockApp).post("/api/tts").send(payload);
  assert.equal(second.headers["x-cache"], "HIT");

  const failing = createApp({
    config: createConfig({ DEMO_MODE: "true" }),
    ttsFetch: async () => ({ ok: false, status: 500 }),
  });
  assert.equal(
    (await request(failing).post("/api/tts").send({ text: "Fail", lang: "en" })).status,
    503
  );
});

it("enforces global API rate limits and TTS rate limits", async () => {
  const ttsMock = async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => new Uint8Array([1]).buffer,
  });
  const limitedApp = createApp({
    config: createConfig({ DEMO_MODE: "true", RATE_LIMIT_MAX: "2", TTS_RATE_LIMIT_MAX: "1" }),
    ttsFetch: ttsMock,
  });
  assert.equal((await request(limitedApp).get("/api/health")).status, 200);
  assert.equal((await request(limitedApp).get("/api/health")).status, 200);
  const throttled = await request(limitedApp).get("/api/health");
  assert.equal(throttled.status, 429);
  assert.equal(throttled.body.code, "RATE_LIMITED");

  const ttsLimitedApp = createApp({
    config: createConfig({ DEMO_MODE: "true", RATE_LIMIT_MAX: "50", TTS_RATE_LIMIT_MAX: "1" }),
    ttsFetch: ttsMock,
  });
  assert.equal(
    (await request(ttsLimitedApp).post("/api/tts").send({ text: "One", lang: "en" })).status,
    200
  );
  const ttsBlocked = await request(ttsLimitedApp)
    .post("/api/tts")
    .send({ text: "Two", lang: "en" });
  assert.equal(ttsBlocked.status, 429);
  assert.equal(ttsBlocked.body.code, "TTS_RATE_LIMITED");
});

it("splits TTS words cleanly and evicts least-recently-used keys from SimpleLRU", () => {
  const longWord = "x".repeat(40);
  assert.equal(chunkTextForTTS(`${longWord} ${longWord}`, 50).length, 2);
  assert.deepEqual(chunkTextForTTS(""), []);

  const lru = new SimpleLRU(2);
  lru.set("a", 1);
  lru.set("b", 2);
  assert.equal(lru.get("a"), 1);
  lru.set("c", 3);
  assert.equal(lru.get("b"), null);
  lru.clear();
  assert.equal(lru.get("a"), null);
});
