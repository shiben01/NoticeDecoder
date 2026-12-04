import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ASSETS_DIR = path.resolve(process.cwd(), "client/dist/assets");
const BUDGET_BYTES = {
  mainJsGzip: 115 * 1024,
  lazyChunkJsGzip: 25 * 1024,
  cssGzip: 20 * 1024,
  totalGzip: 150 * 1024,
};

if (!fs.existsSync(ASSETS_DIR)) {
  throw new Error(`Missing built assets directory at ${ASSETS_DIR}. Run npm run build first.`);
}

const files = fs
  .readdirSync(ASSETS_DIR)
  .filter((name) => name.endsWith(".js") || name.endsWith(".css"))
  .sort();

let totalRaw = 0;
let totalGzip = 0;
const breaches = [];

for (const name of files) {
  const data = fs.readFileSync(path.join(ASSETS_DIR, name));
  const gzipSize = zlib.gzipSync(data, { level: 9 }).length;
  totalRaw += data.length;
  totalGzip += gzipSize;

  const isCss = name.endsWith(".css");
  const isMainJs = name.startsWith("index-") && name.endsWith(".js");
  const limit = isCss
    ? BUDGET_BYTES.cssGzip
    : isMainJs
      ? BUDGET_BYTES.mainJsGzip
      : BUDGET_BYTES.lazyChunkJsGzip;

  if (gzipSize > limit) {
    breaches.push(`${name} gzip=${gzipSize}B exceeds budget=${limit}B`);
  }
  process.stdout.write(
    `[bundle] ${name}: raw=${(data.length / 1024).toFixed(2)} KB, gzip=${(gzipSize / 1024).toFixed(2)} KB (limit ${(limit / 1024).toFixed(0)} KB)\n`
  );
}

if (totalGzip > BUDGET_BYTES.totalGzip) {
  breaches.push(`total gzip=${totalGzip}B exceeds budget=${BUDGET_BYTES.totalGzip}B`);
}

process.stdout.write(
  `[bundle] Total: raw=${(totalRaw / 1024).toFixed(2)} KB, gzip=${(totalGzip / 1024).toFixed(2)} KB\n`
);

if (breaches.length > 0) {
  throw new Error(`Bundle size budget exceeded:\n${breaches.join("\n")}`);
}
