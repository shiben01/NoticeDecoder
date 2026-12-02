import fs from "fs";

/**
 * Loads a pre-decoded sample notice JSON fixture from disk.
 *
 * @param {string} name - Sample base filename without extension.
 * @returns {Record<string, any>} Parsed sample fixture.
 */
function loadSample(name) {
  const fileUrl = new URL(`./samples/${name}.json`, import.meta.url);
  return JSON.parse(fs.readFileSync(fileUrl, "utf8"));
}

/**
 * Multi-language Indian official notice samples used for Demo Mode and quick-try pills.
 * @type {Record<string, Record<string, any>>}
 */
export const SAMPLE_NOTICES = {
  tax: loadSample("tax"),
  bank: loadSample("bank"),
  court: loadSample("court"),
  utility: loadSample("utility"),
  certificate: loadSample("certificate"),
  hospital: loadSample("hospital"),
};
