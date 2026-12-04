import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function installAudioAndTtsGuards(page) {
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
  await page.route("**/api/tts", () => {
    throw new Error("TTS API must never be called automatically without clicking Play/Listen");
  });
}

async function expectNoSeriousA11yViolations(page) {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}

test("decodes all three verdicts, keeps language switching silent, and passes Axe checks", async ({
  page,
}) => {
  await installAudioAndTtsGuards(page);
  await page.goto("/?intro=0");
  await expect(page.getByRole("dialog", { name: "NoticeDecoder intro" })).toHaveCount(0);
  await expectNoSeriousA11yViolations(page);

  const result = page.locator("#result-section");

  await page.getByRole("button", { name: /Bank Freeze Intimation/i }).click();
  await expect(result).toContainText(/Possible Scam/i);
  await expect(result).toContainText(/1930/);
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: /Internship Certificate/i }).click();
  await expect(result).toContainText(/No Action Required/i);
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: /Tax Notice \(Sec 143\/1\)/i }).click();
  await expect(result).toContainText(/Income Tax Department/i);
  await expectNoSeriousA11yViolations(page);

  await page.getByRole("button", { name: "বাংলা" }).click();
  await expect(result).toContainText(/আয়কর দপ্তর/);
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(result).toContainText(/आयकर विभाग/);
  expect(await page.evaluate(() => window.__audioStarts)).toEqual([]);
});

test("supports intro skip, verification modal Escape/Tab, upload PNG/PDF, and tab resets", async ({
  page,
}) => {
  await installAudioAndTtsGuards(page);
  await page.goto("/");
  const skipBtn = page.getByRole("button", { name: "Skip intro" });
  if (await skipBtn.isVisible()) await skipBtn.click();

  await page.getByRole("button", { name: /Tax Notice \(Sec 143\/1\)/i }).click();
  const result = page.locator("#result-section");
  await expect(result).toBeVisible();

  await page.getByRole("button", { name: /Notice Verification & Scam Check/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("tab", { name: /Upload Photo \/ PDF/i }).click();
  await expect(result).toHaveCount(0);

  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: "notice.png",
    mimeType: "image/png",
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
  });
  await page.getByRole("button", { name: /Decode This Now/i }).click();
  await expect(result).toBeVisible();

  await fileInput.setInputFiles({
    name: "notice.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%Demo upload\n"),
  });
  await page.getByRole("button", { name: /Decode This Now/i }).click();
  await expect(result).toBeVisible();

  await page.getByRole("tab", { name: /Paste Notice Text/i }).click();
  await expect(result).toHaveCount(0);
});

test("mobile viewport layout remains readable and accessible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installAudioAndTtsGuards(page);
  await page.goto("/?intro=0");
  await page.getByRole("button", { name: /Bank Freeze Intimation/i }).click();
  await expect(page.locator("#result-section")).toContainText(/1930/);
  await expectNoSeriousA11yViolations(page);
});
