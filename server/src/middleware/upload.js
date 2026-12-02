import multer from "multer";
import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  ERROR_CODES,
  ERROR_MESSAGES,
  GENERIC_UPLOAD_MIMES,
  LIMITS,
} from "../constants.js";
import { AppError } from "../errors/AppError.js";

/**
 * Validates incoming uploaded file MIME type and filename extension before buffering.
 *
 * @param {import("express").Request} _req - Incoming Express request.
 * @param {Express.Multer.File} file - Multer file metadata.
 * @param {multer.FileFilterCallback} cb - Multer callback.
 * @returns {void}
 */
function uploadFileFilter(_req, file, cb) {
  const rawMime = (file.mimetype || "").toLowerCase().trim();
  const filename = (file.originalname || "").toLowerCase().trim();

  if (ALLOWED_MIME_TYPES.includes(rawMime)) {
    return cb(null, true);
  }

  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => filename.endsWith(ext));
  const isGenericMime = !rawMime || GENERIC_UPLOAD_MIMES.includes(rawMime);

  if (hasAllowedExtension && isGenericMime) {
    return cb(null, true);
  }

  if (hasAllowedExtension) {
    return cb(null, true);
  }

  return cb(
    new AppError(400, ERROR_CODES.UNSUPPORTED_FILE_TYPE, ERROR_MESSAGES.UNSUPPORTED_FILE_TYPE)
  );
}

/**
 * Creates in-memory Multer upload middleware enforcing the 8 MB limit without disk writes.
 *
 * @returns {multer.Multer} Configured Multer instance.
 */
export function createUploadMiddleware() {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: LIMITS.MAX_FILE_SIZE_BYTES,
    },
    fileFilter: uploadFileFilter,
  });
}
