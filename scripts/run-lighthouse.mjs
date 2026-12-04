import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import lighthouse from "lighthouse";
import { chromium } from "@playwright/test";
import { createApp } from "../server/src/app.js";
import { createConfig } from "../server/src/config.js";

const MIN_SCORES = {
  accessibility: 0.95,
  "best-practices": 0.95,
  performance: 0.85,
};

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function startStaticServer() {
  const distPath = path.resolve(process.cwd(), "client/dist");
  const config = createConfig({ NODE_ENV: "production", DEMO_MODE: "true", PORT: "5066" });
  const app = createApp({ config, staticDir: distPath });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5066;
  return { server, url: `http://127.0.0.1:${port}/?intro=0` };
}

function summarizeAudits(lhr) {
  const scores = {};
  for (const key of Object.keys(MIN_SCORES)) {
    scores[key] = Number((lhr.categories[key]?.score ?? 0).toFixed(2));
  }
  const failing = Object.values(lhr.audits || {})
    .filter((a) => a.score !== null && a.score < 1 && a.details?.type !== "debugdata")
    .slice(0, 15)
    .map((a) => `${a.id}: ${a.score} (${a.displayValue || a.title})`);
  return { scores, failing };
}

async function main() {
  const { server, url } = await startStaticServer();
  const chromePort = await getFreePort();
  const browser = await chromium.launch({
    headless: true,
    args: [`--remote-debugging-port=${chromePort}`, "--no-sandbox"],
  });

  try {
    const result = await lighthouse(url, {
      port: chromePort,
      output: "json",
      logLevel: "error",
      onlyCategories: Object.keys(MIN_SCORES),
      formFactor: "desktop",
      screenEmulation: { disabled: true },
    });
    if (!result?.lhr) throw new Error("Lighthouse did not return an LHR report");

    const { scores, failing } = summarizeAudits(result.lhr);
    fs.mkdirSync(".lighthouseci", { recursive: true });
    fs.writeFileSync(".lighthouseci/report.json", JSON.stringify({ scores, failing }, null, 2));
    process.stdout.write(`Lighthouse scores: ${JSON.stringify(scores)}\n`);

    const breaches = Object.entries(MIN_SCORES).filter(([k, min]) => (scores[k] ?? 0) < min);
    if (breaches.length > 0) {
      process.stderr.write(`Sample non-1.0 audits:\n${failing.join("\n")}\n`);
      throw new Error(`Lighthouse threshold failed: ${JSON.stringify(breaches)}`);
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

await main();
