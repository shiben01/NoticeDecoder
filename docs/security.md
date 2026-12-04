# NoticeDecoder Security Architecture

## Data Handling & Privacy

- **Zero Persistent Document Storage**: Files are processed in memory via `multer` (`v2.x`) `memoryStorage()` (`LIMITS.MAX_FILE_SIZE_BYTES = 8 MB`, max `1` file per request) and discarded after request completion.
- **No Sensitive Request Logging**: `server/src/utils/logger.js` logs only structured error codes and non-PII status metadata. API keys are never returned to clients.

## Defense-in-Depth Controls

| Layer                      | Control Implemented                                                                                                                                                               | Location                                    |
| :------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------ |
| **HTTP Security Headers**  | Helmet with strict CSP (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `media-src 'self' blob:`, Google Fonts allowlisted) and `X-Content-Type-Options: nosniff` | `server/src/middleware/security.js`         |
| **Proxy & Rate Limiting**  | `trust proxy = 1` for Render reverse proxies; separate `globalLimiter` (`120`/15m), `decodeLimiter` (`60`/15m), and `ttsLimiter` (`20`/15m)                                       | `server/src/app.js`, `rateLimit.js`         |
| **Input Validation**       | Zod schemas validate environment config and request payloads on `/api/decode`, `/api/translate`, `/api/tts`, and `/api/samples`                                                   | `server/src/config.js`, `routes/*.js`       |
| **Binary File Inspection** | Magic-byte header verification rejects spoofed extensions or non-JPG/PNG/WEBP/PDF buffers before AI invocation                                                                    | `server/src/fileValidator.js`               |
| **CORS Scoping**           | Origin allowlist enforced strictly on `/api/*` routes while keeping production frontend static assets open                                                                        | `server/src/middleware/cors.js`             |
| **HTTP Server Timeouts**   | `server.requestTimeout` and `server.headersTimeout` protect sockets against slowloris / stalled requests                                                                          | `server/src/index.js`, `app.js`             |
| **Automated Audits**       | Strict `npm audit` across root, server, and client (`0` known vulnerabilities), secret scanner, and `.github/dependabot.yml`                                                      | `package.json`, `scripts/check-secrets.mjs` |
