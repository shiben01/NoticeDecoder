# Contributing to NoticeDecoder

Thank you for helping improve NoticeDecoder! Follow these guidelines to keep code quality, accessibility, and test coverage consistently high.

---

## Local Setup

1. **Prerequisites**: Node.js `20.x` or later and `npm` `10+`.
2. **Install all workspace dependencies**:
   ```bash
   npm run install:all
   ```
3. **Configure environment variables**:
   ```bash
   cp .env.example server/.env
   ```
   Leave `DEMO_MODE=true` to test offline using realistic bundled notices without a Gemini API key, or add your `GEMINI_API_KEY` from Google AI Studio and set `DEMO_MODE=false`.

---

## Available Scripts (Run from Repo Root)

| Script                    | Description                                                                                                        |
| :------------------------ | :----------------------------------------------------------------------------------------------------------------- |
| `npm run dev`             | Starts Express server (`:5000`) and Vite dev client (`:5173`) concurrently                                         |
| `npm start`               | Starts the Express backend (`server/src/index.js`)                                                                 |
| `npm run build`           | Builds the Vite production frontend into `client/dist`                                                             |
| `npm run lint`            | Runs ESLint across all client, server, shared, and E2E files                                                       |
| `npm run format`          | Formats repository files using Prettier                                                                            |
| `npm run format:check`    | Verifies Prettier formatting without writing changes                                                               |
| `npm test`                | Runs server (`node --test`) and client (`vitest`) unit/integration tests                                           |
| `npm run verify`          | Full quality gate (format, lint, typecheck, unused, duplication, architecture, coverage, security, build, bundle)  |
| `npm run test:coverage`   | Runs coverage suites with enforced thresholds (server/client lines, statements, functions >= 92%, branches >= 85%) |
| `npm run test:lighthouse` | Runs Lighthouse audit on the production build                                                                      |
| `npm run test:e2e`        | Runs the Playwright end-to-end smoke test against Demo Mode                                                        |

---

## Code Style & Quality Rules

- **Formatting & Linting**: All code must pass `npm run format:check` and `npm run lint -- --max-warnings=0`. Never add `eslint-disable` comments or silence lint rules.
- **Component & Function Size**: Keep React components concise (under ~250 lines) and functions small/single-purpose (under ~50 lines) by extracting hooks and subcomponents.
- **Types & Documentation**:
  - Every React component must declare `PropTypes`.
  - Every hook, utility module, and server service must have JSDoc (`@param`, `@returns`, and `@typedef` references to `shared/noticeSchema.js`).
- **Cleanliness**: No leftover dead files, commented-out blocks, magic numbers/repeated strings (place them in `constants.js`), or `console.log` statements.
- **No Unwanted Side Effects**: Preserve exact civic design, translations (`en`, `bn`, `hi`), fail-closed verdict checks, and user-click-only audio rules.

---

## Running Tests

- **Server unit & API tests**: `npm --prefix server test`
- **Client unit & accessibility tests**: `npm --prefix client test`
- **Enforced full coverage check**: `npm run test:coverage`
- **Playwright E2E smoke test** (first install browser binaries with `npx playwright install chromium`):
  ```bash
  npm run test:e2e
  ```
