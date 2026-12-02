/**
 * @fileoverview Minimal structured server logger; the sole location permitted to call console.warn/error.
 */

/**
 * Formats an optional metadata payload for concise single-line logging.
 *
 * @param {string} level - Log severity tag.
 * @param {string} message - Log message.
 * @param {Record<string, unknown>} [meta] - Optional structured fields.
 * @returns {string} Formatted log string.
 */
function formatEntry(level, message, meta) {
  const base = `[${level}] ${message}`;
  if (!meta || Object.keys(meta).length === 0) return base;
  return `${base} ${JSON.stringify(meta)}`;
}

/**
 * Structured single-line server logger wrapping stdout and console warn/error streams.
 */
export const logger = {
  /**
   * Emits an informational line to stdout without using console.log.
   *
   * @param {string} message - Informational message.
   * @param {Record<string, unknown>} [meta] - Optional metadata.
   * @returns {void}
   */
  info(message, meta) {
    process.stdout.write(`${formatEntry("INFO", message, meta)}\n`);
  },

  /**
   * Emits a warning log via console.warn.
   *
   * @param {string} message - Warning message.
   * @param {Record<string, unknown>} [meta] - Optional metadata.
   * @returns {void}
   */
  warn(message, meta) {
    console.warn(formatEntry("WARN", message, meta));
  },

  /**
   * Emits an error log via console.error.
   *
   * @param {string} message - Error description.
   * @param {Record<string, unknown>} [meta] - Optional metadata.
   * @returns {void}
   */
  error(message, meta) {
    console.error(formatEntry("ERROR", message, meta));
  },
};
