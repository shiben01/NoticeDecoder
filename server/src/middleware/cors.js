import cors from "cors";
import { AppError } from "../errors/AppError.js";
import { ERROR_CODES, ERROR_MESSAGES } from "../constants.js";

/**
 * Checks whether an HTTP Origin belongs to a loopback host.
 *
 * @param {string} origin - Request Origin header value.
 * @returns {boolean} True if localhost, 127.0.0.1, or [::1].
 */
function isLocalhostOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  } catch {
    return false;
  }
}

/**
 * Builds CORS middleware restricting API access to allowlisted or loopback origins.
 *
 * @param {string} clientOrigin - Comma-separated list of allowed origin URLs.
 * @returns {import("express").RequestHandler} Express CORS middleware.
 */
export function createCorsMiddleware(clientOrigin = "") {
  const configuredOrigins = clientOrigin
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

  return cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.trim().replace(/\/$/, "");
      if (configuredOrigins.includes(normalized) || isLocalhostOrigin(normalized)) {
        return callback(null, true);
      }
      return callback(
        new AppError(403, ERROR_CODES.CORS_FORBIDDEN, ERROR_MESSAGES.CORS_FORBIDDEN),
        false
      );
    },
    credentials: true,
  });
}
