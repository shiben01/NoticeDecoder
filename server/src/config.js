import dotenv from "dotenv";

dotenv.config();

export const config = {
  get port() {
    return parseInt(process.env.PORT, 10) || 5000;
  },
  get geminiApiKey() {
    return process.env.GEMINI_API_KEY || "";
  },
  get geminiModel() {
    return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  },
  get nodeEnv() {
    return process.env.NODE_ENV || "development";
  },
  get isProduction() {
    return (process.env.NODE_ENV || "").trim().toLowerCase() === "production";
  },
  get demoMode() {
    return process.env.DEMO_MODE === "true" || !process.env.GEMINI_API_KEY;
  },
  get clientOrigin() {
    return process.env.CLIENT_ORIGIN || "http://localhost:5173";
  },
};

export default config;
