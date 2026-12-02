import { execFileSync } from "node:child_process";
import fs from "node:fs";

const SECRET_PATTERNS = [
  { name: "Google/Gemini API Key", regex: /AIza[0-9A-Za-z_-]{30,}/g },
  {
    name: "Private Key Block",
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
];

const TEXT_EXT_RE = /\.(?:js|jsx|mjs|cjs|ts|tsx|json|md|yml|yaml|env|txt|css|html|svg)$/i;
const TRACKED_ENV_RE = /(?:^|\/)\.env(?:\..+)?$/i;

function getTrackedFiles() {
  const output = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" });
  return output.split("\0").filter(Boolean);
}

function scanTrackedSecrets() {
  const findings = [];
  for (const filePath of getTrackedFiles()) {
    if (filePath.endsWith("scripts/check-secrets.mjs")) continue;
    const baseName = filePath.split("/").pop();
    if (TRACKED_ENV_RE.test(filePath) && baseName !== ".env.example") {
      findings.push({
        filePath,
        reason: "Tracked environment file (only .env.example allowed)",
      });
    }
    if (!TEXT_EXT_RE.test(filePath) || !fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf8");
    for (const pattern of SECRET_PATTERNS) {
      pattern.regex.lastIndex = 0;
      if (pattern.regex.test(content)) {
        findings.push({
          filePath,
          reason: `Potential ${pattern.name} pattern detected`,
        });
      }
    }
  }
  return findings;
}

const issues = scanTrackedSecrets();
if (issues.length > 0) {
  for (const issue of issues) {
    process.stderr.write(`[secret-scan] ${issue.filePath}: ${issue.reason}\n`);
  }
  process.exit(1);
}
process.stdout.write("[secret-scan] Clean: no leaked keys or tracked .env secrets found.\n");
