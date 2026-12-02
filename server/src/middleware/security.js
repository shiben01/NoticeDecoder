import helmet from "helmet";

/**
 * Configures Helmet HTTP security headers while allowing media playback and webfonts.
 *
 * @returns {import("express").RequestHandler} Express middleware handler.
 */
export function createSecurityMiddleware() {
  return helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  });
}
