/**
 * @fileoverview Centralized application error class handled by Express error middleware.
 */

/**
 * Operational error representing an HTTP failure with status code and machine-readable code.
 */
export class AppError extends Error {
  /**
   * Creates an AppError instance.
   *
   * @param {number} status - HTTP status code.
   * @param {string} code - Machine-readable error code.
   * @param {string} message - User-safe error message.
   */
  constructor(status, code, message) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}
