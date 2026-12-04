# NoticeDecoder Performance & Bundle Budget

This document records verified bundle budgets, static caching behavior, HTTP streaming support, and Lighthouse scores measured against the production Express + Vite build (`NODE_ENV=production`).

## Asset & Caching Strategy

- **HTTP Compression**: Express mounts `compression()` globally for compressed delivery of JSON API payloads, HTML, JS, and CSS.
- **Immutable Hashed Assets**: Hashed Vite bundles under `/assets/*` are served with `Cache-Control: public, max-age=31536000, immutable`.
- **Fresh HTML Entry**: `index.html` (both direct and SPA fallback routes) is served with `Cache-Control: no-cache, no-store, must-revalidate` so clients always resolve the latest hashed bundle manifest.
- **HTTP Range Streaming**: Video media (such as `/intro/noticedecoder-intro.mp4`) supports `206 Partial Content` byte-range requests via `express.static`.
- **Lazy Code Splitting & Memoization**: `CameraPanel` and its `documentDetector` canvas pipeline are loaded lazily via `React.lazy`; checklist rows (`ChecklistTaskItem`) and required-document rows (`RequiredDocItem`) use `React.memo` with memoized toggle callbacks.
- **Non-Blocking Webfonts & Zero Icon CLS**: External Google Fonts load asynchronously after module evaluation (`client/src/main.jsx`), while `.material-symbols-outlined` fixes an `em`-sized box in `client/src/index.css` to prevent layout shifts prior to webfont swap.

## Measured Bundle Sizes (`npm run check:bundle`)

Measured from `client/dist/assets` via `scripts/check-bundle-size.mjs`:

| Asset Pattern       | Raw Size  | Gzip Size (Level 9) | Budget Limit |
| :------------------ | :-------- | :------------------ | :----------- |
| Main JS (`index-*`) | 294.45 KB | 85.39 KB            | 115 KB       |
| Lazy Camera Chunk   | 35.90 KB  | 9.72 KB             | 25 KB        |
| Stylesheet CSS      | 61.28 KB  | 9.66 KB             | 20 KB        |
| **Total Assets**    | 391.63 KB | **104.77 KB**       | **150 KB**   |

## Measured Lighthouse Scores (`npm run test:lighthouse`)

Measured locally against `http://127.0.0.1:<ephemeral-port>/?intro=0` (`NODE_ENV=production DEMO_MODE=true`):

| Category       | Measured Score | Gate Threshold |
| :------------- | :------------- | :------------- |
| Performance    | **0.92**       | >= 0.85        |
| Accessibility  | **1.00**       | >= 0.95        |
| Best Practices | **1.00**       | >= 0.95        |
