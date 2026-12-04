# NoticeDecoder Testing Strategy & Suites

NoticeDecoder enforces automated unit, integration, contract, accessibility, end-to-end, and Lighthouse gates without relying on external APIs in CI.

## Coverage Thresholds

Both workspaces fail the build if any threshold drops below:

- **Lines**: `92%`
- **Statements**: `92%`
- **Functions**: `92%`
- **Branches**: `85%`

Run locally from the repository root:

```bash
npm run test:coverage
```

## Server Suite (`server/test/*.test.js`)

Executed via Node's native test runner and built-in coverage (`node --test --experimental-test-coverage`), generating `server/coverage/lcov.info`:

- `apiDecode.test.js`: File upload validation (magic bytes, BOM PDFs, `octet-stream` mobile Drive files, > 8 MB rejection, > 20,000 char text guard, malformed JSON).
- `apiEndpoints.test.js`: `/api/health`, `/api/samples`, `/api/translate`, `/api/tts` chunking, LRU caching, and CORS blocking.
- `configAndGemini.test.js`: Environment schema validation (`createConfig`), multimodal Gemini retry logic, and timeout handling.
- `contractsAndSecurity.test.js`: Strict Zod contract validation against `shared/noticeSchema.js` across localized samples and decoded payloads, Gemini safety-block sanitization, strict CSP headers, Zod route error responses, and per-route `decodeLimiter` caps.
- `productionAndError.test.js`: Production SPA serving, gzip compression, immutable `/assets/*` caching, `no-cache` `index.html`, HTTP `Range` (`206`), and central `errorHandler` scrubbing.
- `validation.test.js`: Fail-closed verdict normalization, date countdown math, and GOI helpline channel mapping.

Latest observed server run: **34 passed, 0 failed** (`98.53%` lines, `85.68%` branches, `97.27%` functions).

## Client Suite (`client/src/test/*.test.{js,jsx}`)

Executed via Vitest (`jsdom`, `@testing-library/react`, `vitest-axe`, `@vitest/coverage-v8`):

- Covers silent UI language switching, audio click-only safeguards, mobile file materialization timeouts/fallbacks, camera stream lifecycle isolation, tab state reset, API `AbortController` handling, verdict card rendering, and accessibility (`vitest-axe`).

Latest observed client run: **24 files, 121 passed, 0 failed** (`96.20%` statements, `85.44%` branches, `95.75%` functions, `97.98%` lines).

## Playwright E2E, Axe & Live Smoke

- **Demo Mode E2E + Axe (`npm run test:e2e`)**: Runs `e2e/smoke.spec.js` against a built `NODE_ENV=production` Express server in Chromium across desktop and mobile (`390x844`) viewports, testing all 3 verdicts (`Possible Scam`, `No Action Required`, `Action Needed`), silent Bengali/Hindi translation switches, PNG/PDF upload decoding, keyboard modal navigation (`Tab`/`Escape`), and zero serious/critical `@axe-core/playwright` violations (**3 passed, 1 skipped** without API key).
- **Live Gemini Smoke (`npm run test:live-smoke`)**: `e2e/live-smoke.spec.js` skips safely when `GEMINI_API_KEY` is unset and verifies end-to-end live Gemini decoding when a key is provided.
- **Lighthouse Gate (`npm run test:lighthouse`)**: Verifies `accessibility >= 0.95`, `best-practices >= 0.95`, and `performance >= 0.85` against the production build.
