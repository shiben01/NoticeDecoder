import multer from "multer";
import { ERROR_CODES, ERROR_MESSAGES } from "../constants.js";
import { AppError } from "../errors/AppError.js";

/**
 * Responds with JSON 404 for unmatched API endpoints.
 *
 * @param {import("express").Request} _req - Express request.
 * @param {import("express").Response} res - Express response.
 * @returns {import("express").Response} JSON 404 response.
 */
export function notFoundHandler(_req, res) {
  return res.status(404).json({
    error: ERROR_MESSAGES.NOT_FOUND,
    code: ERROR_CODES.NOT_FOUND,
  });
}

/**
 * @param {import("multer").MulterError} err - Multer error instance.
 * @returns {{ status: number, error: string, code: string }} Formatted error payload.
 */
function formatMulterError(err) {
  if (err.code === "LIMIT_FILE_SIZE") {
    return {
      status: 400,
      error: ERROR_MESSAGES.FILE_TOO_LARGE,
      code: ERROR_CODES.FILE_TOO_LARGE,
    };
  }
  return {
    status: 400,
    error: `Upload error: ${err.message}`,
    code: ERROR_CODES.UPLOAD_ERROR,
  };
}

/**
 * @param {any} err - Unknown thrown error object.
 * @returns {{ status: number, error: string, code: string }} Formatted error payload.
 */
function formatFallbackError(err) {
  const status = typeof err.status === "number" && err.status >= 400 ? err.status : 500;
  const code = err.code || (status >= 500 ? "INTERNAL_ERROR" : ERROR_CODES.BAD_REQUEST);
  const message =
    status >= 500
      ? "An unexpected internal server error occurred."
      : err.message || "An unexpected error occurred during processing.";
  return { status, error: message, code };
}

/**
 * @param {any} err - Error passed to Express error middleware.
 * @returns {{ status: number, error: string, code: string }} Normalized HTTP status and JSON body fields.
 */
function resolveErrorPayload(err) {
  if (err instanceof AppError) {
    return { status: err.status, error: err.message, code: err.code };
  }
  if (err.status === 403 || err.message === "CORS origin not allowed") {
    return {
      status: 403,
      error: ERROR_MESSAGES.CORS_FORBIDDEN,
      code: ERROR_CODES.CORS_FORBIDDEN,
    };
  }
  if (err instanceof multer.MulterError) {
    return formatMulterError(err);
  }
  if (err instanceof SyntaxError && "body" in err) {
    return {
      status: 400,
      error: "Invalid JSON payload in request body.",
      code: ERROR_CODES.BAD_REQUEST,
    };
  }
  return formatFallbackError(err);
}

/**
 * Central Express error handler converting Multer, CORS, JSON parse, and AppError exceptions
 * into consistent, user-safe JSON error payloads.
 *
 * @param {Error} err - Thrown or passed error instance.
 * @param {import("express").Request} _req - Express request.
 * @param {import("express").Response} res - Express response.
 * @param {import("express").NextFunction} _next - Express next callback.
 * @returns {import("express").Response} JSON error response.
 */
export function errorHandler(err, _req, res, _next) {
  const { status, error, code } = resolveErrorPayload(err);
  return res.status(status).json({ error, code });
}
