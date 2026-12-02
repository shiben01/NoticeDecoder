import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function installAudioSpy(page) {
  await page.addInitScript(() => {
    window.__audioStarts = [];
    if (window.speechSynthesis) {
      window.speechSynthesis.speak = () => window.__audioStarts.push("speechSynthesis");
    }
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      window.__audioStarts.push("htmlMedia");
      return typeof origPlay === "function" ? origPlay.apply(this, arguments) : Promise.resolve();
    };
  });
}

async function expectNoSeriousA11yViolations(page) {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}

test("home and decoded result pass Axe audit and language switching stays silent", async ({
  page,
}) => {
  await installAudioSpy(page);
  await page.route("**/api/tts", () => {
    throw new Error("TTS API must never be called automatically without clicking Play/Listen");
  });

  await page.goto("/?intro=0");
  await expect(page.getByRole("dialog", { name: "NoticeDecoder intro" })).toHaveCount(0);
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: /Tax Notice \(Sec 143\/1\)/i }).click();
  const resultSection = page.locator("#result-section");
  await expect(resultSection).toBeVisible();
  await expect(resultSection).toContainText(/Income Tax Department/i);
  await expect(resultSection).toContainText(/Action Needed/i);
  await expect(resultSection).toContainText(/Next Steps Checklist/i);
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: "বাংলা" }).click();
  await expect(resultSection).toContainText(/আয়কর দপ্তর/);
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(resultSection).toContainText(/आयकर विभाग/);

  const audioStarts = await page.evaluate(() => window.__audioStarts);
  expect(audioStarts).toEqual([]);
});
