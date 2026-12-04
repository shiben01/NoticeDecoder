# NoticeDecoder Automated Quality Report

All figures below were directly measured from command runs on the repository (`NODE_ENV=production` / `DEMO_MODE=true` where applicable).

## Summary Scorecard

| Quality Dimension        | Enforced Gate                                                                      | Measured Result                                                                      |
| :----------------------- | :--------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **Formatting**           | `npm run format:check` (Prettier)                                                  | Pass (0 unformatted files)                                                           |
| **Linting & Complexity** | `npm run lint` (max 250 lines/file, 50/fn, complexity 12, max-depth 4, 0 warnings) | Pass (0 errors, 0 warnings)                                                          |
| **Static Type Safety**   | `npm run typecheck` (`tsc --allowJs --checkJs --strict` server & client)           | Pass (0 errors)                                                                      |
| **Dead Code**            | `npm run check:unused` (`knip`)                                                    | Pass (0 unused files/exports/deps)                                                   |
| **Code Duplication**     | `npm run check:duplication` (`jscpd --threshold 3`)                                | Pass (`0.58%` lines / `0.78%` tokens duplicated across 123 files)                    |
| **Architecture Rules**   | `npm run check:architecture` (`dependency-cruiser`)                                | Pass (0 violations across 109 modules, 271 dependencies)                             |
| **Server Tests & Cov.**  | `node --test --experimental-test-coverage` (92L / 92F / 85B)                       | **34 passed, 0 failed** (`98.53%` lines, `97.27%` funcs, `85.68%` branches)          |
| **Client Tests & Cov.**  | `vitest run --coverage` (92L / 92S / 92F / 85B)                                    | **121 passed (24 files), 0 failed** (`97.98%` L, `96.20%` S, `95.75%` F, `85.44%` B) |
| **Security & Secrets**   | Strict `npm audit` (all scopes) + `scripts/check-secrets.mjs`                      | **0 vulnerabilities** across root, server, client; 0 leaked secrets                  |
| **E2E & Axe A11y**       | `npm run test:e2e` (`@axe-core/playwright` + Demo Mode desktop/mobile)             | **3 passed, 1 skipped** (`live-smoke` skipped without key); 0 serious Axe issues     |
| **Bundle Budget**        | `npm run check:bundle`                                                             | Pass (`104.77 KB` total gzip vs `150 KB` limit)                                      |
| **Lighthouse Audit**     | `npm run test:lighthouse` (`>= 0.95` a11y/BP, `>= 0.85` perf)                      | **Accessibility 1.00, Best Practices 1.00, Performance 0.92**                        |
