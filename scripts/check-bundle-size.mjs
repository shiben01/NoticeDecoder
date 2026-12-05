import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIST_DIR = path.resolve(process.cwd(), "client/dist");
const ASSETS_DIR = path.join(DIST_DIR, "assets");
const INDEX_HTML_PATH = path.join(DIST_DIR, "index.html");

/** Single source of truth for production bundle size limits (in bytes). */
const BUDGET_BYTES = {
  // First-screen JS (60.09 KB measured = 43.56 KB React vendor + 16.53 KB entry/shared runtime) + ~5% headroom
  firstScreenJsGzip: 63 * 1024,
  lazyChunkJsGzip: 25 * 1024,
  cssGzip: 20 * 1024,
  totalGzip: 150 * 1024,
};

if (!fs.existsSync(ASSETS_DIR) || !fs.existsSync(INDEX_HTML_PATH)) {
  throw new Error(`Missing built client artifacts in ${DIST_DIR}. Run npm run build first.`);
}

const indexHtml = fs.readFileSync(INDEX_HTML_PATH, "utf8");
const firstScreenJsFiles = new Set(
  [...indexHtml.matchAll(/\/assets\/([^"']+\.js)/g)].map((match) => match[1])
);

const files = fs
  .readdirSync(ASSETS_DIR)
  .filter((name) => name.endsWith(".js") || name.endsWith(".css"))
  .sort();

let firstScreenRaw = 0;
let firstScreenGzip = 0;
let totalRaw = 0;
let totalGzip = 0;
const breaches = [];

for (const name of files) {
  const data = fs.readFileSync(path.join(ASSETS_DIR, name));
  const gzipSize = zlib.gzipSync(data, { level: 9 }).length;
  totalRaw += data.length;
  totalGzip += gzipSize;

  const isCss = name.endsWith(".css");
  const isFirstScreenJs = !isCss && firstScreenJsFiles.has(name);

  if (isFirstScreenJs) {
    firstScreenRaw += data.length;
    firstScreenGzip += gzipSize;
    process.stdout.write(
      `[bundle:first-screen] ${name}: raw=${(data.length / 1024).toFixed(2)} KB, gzip=${(gzipSize / 1024).toFixed(2)} KB\n`
    );
    continue;
  }

  const limit = isCss ? BUDGET_BYTES.cssGzip : BUDGET_BYTES.lazyChunkJsGzip;
  if (gzipSize > limit) {
    breaches.push(`${name} gzip=${gzipSize}B exceeds budget=${limit}B`);
  }
  process.stdout.write(
    `[bundle] ${name}: raw=${(data.length / 1024).toFixed(2)} KB, gzip=${(gzipSize / 1024).toFixed(2)} KB (limit ${(limit / 1024).toFixed(0)} KB)\n`
  );
}

if (firstScreenGzip > BUDGET_BYTES.firstScreenJsGzip) {
  breaches.push(
    `first-screen JS gzip=${firstScreenGzip}B exceeds budget=${BUDGET_BYTES.firstScreenJsGzip}B`
  );
}
if (totalGzip > BUDGET_BYTES.totalGzip) {
  breaches.push(`total gzip=${totalGzip}B exceeds budget=${BUDGET_BYTES.totalGzip}B`);
}

process.stdout.write(
  `[bundle] First-screen JS (entry + vendor): raw=${(firstScreenRaw / 1024).toFixed(2)} KB, gzip=${(firstScreenGzip / 1024).toFixed(2)} KB (limit ${(BUDGET_BYTES.firstScreenJsGzip / 1024).toFixed(2)} KB)\n`
);
process.stdout.write(
  `[bundle] Total: raw=${(totalRaw / 1024).toFixed(2)} KB, gzip=${(totalGzip / 1024).toFixed(2)} KB\n`
);

if (breaches.length > 0) {
  throw new Error(`Bundle size budget exceeded:\n${breaches.join("\n")}`);
}
