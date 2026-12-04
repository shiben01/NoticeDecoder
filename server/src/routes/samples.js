import { Router } from "express";
import { z } from "zod";
import { SAMPLE_NOTICES } from "../sampleNotices.js";
import { ERROR_CODES, normalizeLanguage } from "../constants.js";
import { AppError } from "../errors/AppError.js";

const SAMPLES_QUERY_SCHEMA = z.object({
  lang: z.string().trim().optional(),
});

/**
 * Creates the sample notices router returning localized pre-decoded notice datasets.
 *
 * @returns {import("express").Router} Express router mounted at /api/samples.
 */
export function createSamplesRouter() {
  const router = Router();

  router.get("/", (req, res, next) => {
    const parsed = SAMPLES_QUERY_SCHEMA.safeParse(req.query);
    if (!parsed.success) {
      return next(new AppError(400, ERROR_CODES.BAD_REQUEST, "Invalid query parameter 'lang'."));
    }
    const safeLang = normalizeLanguage(parsed.data.lang || "");

    const samples = Object.values(SAMPLE_NOTICES).map((sample) => ({
      id: sample.id,
      title: sample.title,
      label: sample.label,
      issuer: sample.issuer,
      sampleText: sample.sampleText,
      data: sample.data[safeLang] || sample.data.en,
    }));

    return res.json({ samples });
  });

  return router;
}
