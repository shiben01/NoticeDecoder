process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import express from "express";
import { createConfig } from "../src/config.js";
import { createApp } from "../src/app.js";
import { AppError } from "../src/errors/AppError.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { logger } from "../src/utils/logger.js";

const tempDirs = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

function createProdTestApp() {
  const distDir = fs.mkdtempSync(path.join(os.tmpdir(), "nd-dist-"));
  tempDirs.push(distDir);
  fs.mkdirSync(path.join(distDir, "intro"), { recursive: true });
  fs.mkdirSync(path.join(distDir, "assets"), { recursive: true });
  fs.writeFileSync(
    path.join(distDir, "index.html"),
    "<!doctype html><html><body>SPA Root</body></html>"
  );
  fs.writeFileSync(path.join(distDir, "intro", "test.txt"), "intro-asset-ok");
  fs.writeFileSync(
    path.join(distDir, "intro", "sample.mp4"),
    Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz")
  );
  fs.writeFileSync(
    path.join(distDir, "assets", "app.hash123.js"),
    `console.log("${"x".repeat(2048)}");`
  );

  return createApp({
    config: createConfig({
      NODE_ENV: "production",
      DEMO_MODE: "true",
      CLIENT_ORIGIN: "https://trusted.example.com",
    }),
    staticDir: distDir,
  });
}

it("serves production API with CORS enforcement while keeping static assets and SPA fallback open", async () => {
  const prodApp = createProdTestApp();
  assert.equal((await request(prodApp).get("/api/health")).status, 200);
  const trusted = await request(prodApp)
    .get("/api/health")
    .set("Origin", "https://trusted.example.com");
  assert.equal(trusted.status, 200);
  const blocked = await request(prodApp)
    .get("/api/health")
    .set("Origin", "https://evil.example.com");
  assert.equal(blocked.status, 403);

  const staticRes = await request(prodApp)
    .get("/intro/test.txt")
    .set("Origin", "https://evil.example.com");
  assert.equal(staticRes.status, 200);
  assert.equal(staticRes.text, "intro-asset-ok");

  const spaRes = await request(prodApp).get("/some/unknown/client/route");
  assert.equal(spaRes.status, 200);
  assert.match(spaRes.text, /SPA Root/);
  assert.match(spaRes.headers["cache-control"] || "", /no-cache/);

  const assetRes = await request(prodApp)
    .get("/assets/app.hash123.js")
    .set("Accept-Encoding", "gzip");
  assert.equal(assetRes.status, 200);
  assert.match(assetRes.headers["cache-control"] || "", /immutable/);
  assert.equal(assetRes.headers["content-encoding"], "gzip");

  const rangeRes = await request(prodApp).get("/intro/sample.mp4").set("Range", "bytes=0-9");
  assert.equal(rangeRes.status, 206);
  assert.match(rangeRes.headers["content-range"] || "", /^bytes 0-9\//);

  assert.equal((await request(prodApp).get("/api/does-not-exist")).status, 404);
});

it("returns sanitized 500 error in central errorHandler without leaking internals", async () => {
  const testApp = express();
  testApp.get("/boom", () => {
    throw new Error("Database password secret-123 failed");
  });
  testApp.use(errorHandler);

  const res = await request(testApp).get("/boom");
  assert.equal(res.status, 500);
  assert.equal(res.body.code, "INTERNAL_ERROR");
  assert.ok(!res.body.error.includes("secret-123"));
});

it("handles mocked Gemini failure inside /api/decode and /api/translate cleanly", async () => {
  const failingApp = createApp({
    config: createConfig({ GEMINI_API_KEY: "mock-key", DEMO_MODE: "false" }),
    decodeNotice: async () => {
      throw new Error("Raw internal failure");
    },
    translateNotice: async () => {
      throw new AppError(
        503,
        "TRANSLATION_UNAVAILABLE",
        "Notice translation is temporarily unavailable."
      );
    },
  });

  const decRes = await request(failingApp).post("/api/decode").send({ text: "Test notice" });
  assert.equal(decRes.status, 503);
  assert.equal(decRes.body.code, "ANALYSIS_UNAVAILABLE");

  const trRes = await request(failingApp)
    .post("/api/translate")
    .send({ noticeData: { noticeTitle: "T" }, targetLang: "bn" });
  assert.equal(trRes.status, 503);
  assert.equal(trRes.body.code, "TRANSLATION_UNAVAILABLE");
});

it("keeps logger silent in test/LOG_LEVEL=silent mode while preserving spy checks and formatting", (t) => {
  const errorSpy = t.mock.method(logger, "error");
  const warnSpy = t.mock.method(console, "warn", () => {});
  const consoleErrorSpy = t.mock.method(console, "error", () => {});
  const stdoutSpy = t.mock.method(process.stdout, "write", () => true);

  logger.info("suppressed-info");
  logger.warn("suppressed-warn");
  logger.error("suppressed-error", { code: "E_TEST" });
  assert.equal(errorSpy.mock.callCount(), 1);
  assert.equal(warnSpy.mock.callCount(), 0);
  assert.equal(consoleErrorSpy.mock.callCount(), 0);

  const prevNodeEnv = process.env.NODE_ENV;
  const prevLogLevel = process.env.LOG_LEVEL;
  try {
    process.env.NODE_ENV = "development";
    process.env.LOG_LEVEL = "silent";
    logger.warn("silent-override");
    assert.equal(warnSpy.mock.callCount(), 0);

    process.env.LOG_LEVEL = "";
    logger.info("active-info");
    logger.warn("active-warn", { step: 1 });
    logger.error("active-error", { code: "ERR" });
    assert.equal(warnSpy.mock.callCount(), 1);
    assert.equal(consoleErrorSpy.mock.callCount(), 1);
    assert.ok(
      stdoutSpy.mock.calls.some((c) => String(c.arguments[0]).includes("[INFO] active-info"))
    );
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevLogLevel === undefined) delete process.env.LOG_LEVEL;
    else process.env.LOG_LEVEL = prevLogLevel;
  }
});
