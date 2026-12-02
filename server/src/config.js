import dotenv from "dotenv";
import { z } from "zod";
import {
  DEFAULT_CLIENT_ORIGIN,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_TIMEOUT_MS,
  DEFAULT_NODE_ENV,
  DEFAULT_PORT,
  DEFAULT_RATE_LIMIT_MAX,
  DEFAULT_TTS_RATE_LIMIT_MAX,
  VALID_NODE_ENVS,
} from "./constants.js";

if (process.env.NODE_ENV !== "test") {
  dotenv.config({ quiet: true });
}

/**
 * Builds a Zod integer schema for an optional bounded environment variable.
 *
 * @param {string} name - Environment variable name for error messages.
 * @param {number} defaultValue - Fallback value when env var is missing or blank.
 * @param {number} min - Minimum allowed integer value.
 * @param {number} max - Maximum allowed integer value.
 */
const optionalBoundedInt = (name, defaultValue, min, max) =>
  z.preprocess(
    (val) => (val === undefined || val === null || String(val).trim() === "" ? defaultValue : val),
    z.coerce
      .number({
        error: `Invalid environment variable ${name}: expected integer`,
      })
      .int(`Invalid environment variable ${name}: expected integer`)
      .min(min, `Invalid environment variable ${name}: must be between ${min} and ${max}`)
      .max(max, `Invalid environment variable ${name}: must be between ${min} and ${max}`)
  );

const envSchema = z.object({
  NODE_ENV: z.preprocess(
    (val) => (val && String(val).trim() ? String(val).trim().toLowerCase() : DEFAULT_NODE_ENV),
    z.enum(VALID_NODE_ENVS)
  ),
  PORT: optionalBoundedInt("PORT", DEFAULT_PORT, 1, 65535),
  GEMINI_API_KEY: z
    .string()
    .optional()
    .default("")
    .transform((v) => v.trim()),
  GEMINI_MODEL: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : DEFAULT_GEMINI_MODEL)),
  GEMINI_TIMEOUT_MS: optionalBoundedInt(
    "GEMINI_TIMEOUT_MS",
    DEFAULT_GEMINI_TIMEOUT_MS,
    1000,
    300000
  ),
  DEMO_MODE: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? "" : v.trim().toLowerCase()))
    .refine((v) => v === "" || v === "true" || v === "false", {
      message: 'Invalid environment variable DEMO_MODE: expected "true" or "false".',
    }),
  CLIENT_ORIGIN: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : DEFAULT_CLIENT_ORIGIN)),
  RATE_LIMIT_MAX: optionalBoundedInt("RATE_LIMIT_MAX", DEFAULT_RATE_LIMIT_MAX, 1, 100000),
  TTS_RATE_LIMIT_MAX: optionalBoundedInt(
    "TTS_RATE_LIMIT_MAX",
    DEFAULT_TTS_RATE_LIMIT_MAX,
    1,
    10000
  ),
});

/**
 * Validates environment variables once against the Zod schema and returns an immutable config object.
 *
 * @param {Record<string, string | undefined>} [env=process.env] - Environment variable map.
 * @returns {import("../../shared/noticeSchema.js").ServerConfig} Immutable validated configuration object.
 */
export function createConfig(env = process.env) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path?.join(".") || "ENV";
    throw new Error(`Configuration error (${field}): ${issue?.message || "Invalid value"}`);
  }

  const parsed = result.data;
  const demoMode = parsed.DEMO_MODE === "true" || !parsed.GEMINI_API_KEY;

  return Object.freeze({
    port: parsed.PORT,
    geminiApiKey: parsed.GEMINI_API_KEY,
    geminiModel: parsed.GEMINI_MODEL,
    geminiTimeoutMs: parsed.GEMINI_TIMEOUT_MS,
    nodeEnv: parsed.NODE_ENV,
    isProduction: parsed.NODE_ENV === "production",
    demoMode,
    clientOrigin: parsed.CLIENT_ORIGIN,
    rateLimitMax: parsed.RATE_LIMIT_MAX,
    ttsRateLimitMax: parsed.TTS_RATE_LIMIT_MAX,
  });
}

export const config = createConfig(process.env);
