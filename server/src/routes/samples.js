import { Router } from "express";
import { SAMPLE_NOTICES } from "../sampleNotices.js";
import { normalizeLanguage } from "../constants.js";

/**
 * Creates the sample notices router returning localized pre-decoded notice datasets.
 *
 * @returns {import("express").Router} Express router mounted at /api/samples.
 */
export function createSamplesRouter() {
  const router = Router();

  router.get("/", (req, res) => {
    const rawLang = typeof req.query.lang === "string" ? req.query.lang : "";
    const safeLang = normalizeLanguage(rawLang);

    const samples = Object.values(SAMPLE_NOTICES).map((sample) => ({
      id: sample.id,
      title: sample.title,
      label: sample.label,
      issuer: sample.issuer,
      sampleText: sample.sampleText,
      data: sample.data[safeLang] || sample.data.en,
    }));

    res.json({ samples });
  });

  return router;
}
