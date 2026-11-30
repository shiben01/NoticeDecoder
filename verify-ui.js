import puppeteer from "puppeteer-core";

const CHROME_PATH =
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

async function run() {
  console.log("[Verify UI] Launching Chrome at:", CHROME_PATH);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });

  console.log("[Verify UI] Navigating to http://localhost:5173...");
  await page.goto("http://localhost:5173", {
    waitUntil: "networkidle0",
    timeout: 30000,
  });

  // Wait 1 second for webfonts and animations
  await new Promise((r) => setTimeout(r, 1000));

  console.log("[Verify UI] Capturing initial screenshot (Tax Notice)...");
  await page.screenshot({ path: "screenshot.png", fullPage: true });

  // Test Checklist Ticking
  console.log("[Verify UI] Testing checklist checkboxes...");
  const checkboxes = await page.$$(".task-checkbox");
  if (checkboxes.length >= 2) {
    await checkboxes[0].click();
    await checkboxes[1].click();
    await new Promise((r) => setTimeout(r, 300));
    const counterText = await page.$eval(
      "#steps-counter",
      (el) => el.innerText
    );
    console.log(
      "[Verify UI] Steps counter after ticking 2 items:",
      counterText
    );
  }

  // Test Accordion
  console.log("[Verify UI] Testing Accordion...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const accBtn = btns.find((b) =>
      b.textContent.includes("Compare Original Legal Clause")
    );
    if (accBtn) accBtn.click();
  });
  await new Promise((r) => setTimeout(r, 300));

  // Test Bank Freeze Scam Sample
  console.log("[Verify UI] Testing Bank Freeze scam notice sample...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const bankBtn = btns.find((b) =>
      b.textContent.includes("Bank Freeze Intimation")
    );
    if (bankBtn) bankBtn.click();
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: "screenshot_scam_bank.png", fullPage: true });

  // Test Benign Document (Internship Certificate)
  console.log("[Verify UI] Testing benign Internship Certificate sample...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const certBtn = btns.find((b) =>
      b.textContent.includes("Internship Certificate")
    );
    if (certBtn) certBtn.click();
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: "screenshot_certificate.png", fullPage: true });

  // Test Hindi Language Switch
  console.log("[Verify UI] Testing Hindi switch...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const hiBtn = btns.find((b) => b.textContent.trim() === "हिन्दी");
    if (hiBtn) hiBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: "screenshot_hindi.png", fullPage: true });

  // Test Bengali Language Switch
  console.log("[Verify UI] Testing Bengali switch...");
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const bnBtn = btns.find((b) => b.textContent.trim() === "বাংলা");
    if (bnBtn) bnBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: "screenshot_bengali.png", fullPage: true });

  console.log("[Verify UI] All UI verification tests completed successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("[Verify UI Error]:", err);
  process.exit(1);
});
