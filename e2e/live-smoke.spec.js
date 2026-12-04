import { test, expect } from "@playwright/test";

test.describe("Live Gemini API Smoke Test", () => {
  test.skip(!process.env.GEMINI_API_KEY, "Skipped without GEMINI_API_KEY");

  test("decodes pasted notice text against live Gemini backend", async ({ request }) => {
    const res = await request.post("/api/decode", {
      data: {
        text: "Income Tax Department Intimation u/s 143(1) DIN ITBA/AST/S/143/2026-27 pay demand before 30 Nov 2026",
        lang: "en",
      },
    });
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(["scam", "genuine", "action"]).toContain(body.verdict);
    expect(body.simpleSummary.length).toBeGreaterThan(10);
  });
});
