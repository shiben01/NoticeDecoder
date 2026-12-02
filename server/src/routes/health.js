import { Router } from "express";

/** @typedef {import("../../../shared/noticeSchema.js").ServerConfig} ServerConfig */

/**
 * Creates the health check router returning public service status.
 * Redacts model/configuration flags in production mode.
 *
 * @param {ServerConfig} config - Server configuration snapshot.
 * @returns {import("express").Router} Express router mounted at /api/health.
 */
export function createHealthRouter(config) {
  const router = Router();

  router.get("/", (_req, res) => {
    if (config.isProduction) {
      return res.json({ status: "healthy" });
    }
    return res.json({
      status: "healthy",
      demoMode: config.demoMode,
      geminiConfigured: Boolean(config.geminiApiKey),
      model: config.geminiModel,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
