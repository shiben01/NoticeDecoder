/**
 * Validates real file types using magic numbers (first bytes).
 * Supports JPEG, PNG, WEBP, and PDF.
 * Accepts optional originalname and mimetype for cloud upload normalization.
 */
export function detectFileType(buffer, originalname = "", mimetype = "") {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  // WEBP: 'RIFF' at 0..3 and 'WEBP' at 8..11
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  // PDF: %PDF (0x25, 0x50, 0x44, 0x46) at offset 0
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return "application/pdf";
  }

  // Also support PDFs with leading BOM or comment/whitespace within the first 1024 bytes (per ISO 32000-1)
  const searchLimit = Math.min(buffer.length, 1024);
  const pdfHeaderIndex = buffer.subarray(0, searchLimit).indexOf(Buffer.from("%PDF"));
  if (pdfHeaderIndex !== -1) {
    return "application/pdf";
  }

  return null;
}
