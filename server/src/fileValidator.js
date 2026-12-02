/**
 * @fileoverview Magic-byte header validator for uploaded notice documents and images.
 */

const PDF_HEADER_SEARCH_BYTES = 1024;
const PDF_SIGNATURE = Buffer.from("%PDF");

/**
 * Checks whether a buffer matches an expected byte sequence at the given offset.
 *
 * @param {Buffer} buffer - File bytes.
 * @param {number} offset - Starting byte offset.
 * @param {number[]} expectedBytes - Expected byte sequence.
 * @returns {boolean} True when all bytes match.
 */
function matchesBytes(buffer, offset, expectedBytes) {
  return expectedBytes.every((byte, idx) => buffer[offset + idx] === byte);
}

/**
 * Checks WEBP RIFF header signature.
 *
 * @param {Buffer} buffer - File bytes.
 * @returns {boolean} True if buffer starts with RIFF....WEBP.
 */
function isWebpBuffer(buffer) {
  return (
    buffer.length >= 12 &&
    matchesBytes(buffer, 0, [0x52, 0x49, 0x46, 0x46]) &&
    matchesBytes(buffer, 8, [0x57, 0x45, 0x42, 0x50])
  );
}

/**
 * Detects real MIME type from magic-number byte headers instead of trusting extensions alone.
 * Supports JPEG, PNG, WEBP, and PDF (including leading UTF-8 BOM or whitespace up to 1 KB).
 *
 * @param {Buffer} buffer - File bytes uploaded into memory.
 * @returns {string | null} Normalized MIME type or null if unrecognized.
 */
export function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }
  if (matchesBytes(buffer, 0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (matchesBytes(buffer, 0, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (isWebpBuffer(buffer)) return "image/webp";

  const searchLimit = Math.min(buffer.length, PDF_HEADER_SEARCH_BYTES);
  const pdfIndex = buffer.subarray(0, searchLimit).indexOf(PDF_SIGNATURE);
  return pdfIndex !== -1 ? "application/pdf" : null;
}
