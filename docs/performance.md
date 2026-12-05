# NoticeDecoder Performance & Bundle Budget

This document records verified bundle budgets, code splitting, static caching behavior, HTTP streaming support, and Lighthouse scores measured against the production Express + Vite build (`NODE_ENV=production`).

## Asset & Caching Strategy

- **HTTP Compression**: Express mounts `compression()` globally for compressed delivery of JSON API payloads, HTML, JS, and CSS.
- **Immutable Hashed Assets**: Hashed Vite bundles under `/assets/*` are served with `Cache-Control: public, max-age=31536000, immutable`.
- **Fresh HTML Entry**: `index.html` (both direct and SPA fallback routes) is served with `Cache-Control: no-cache, no-store, must-revalidate` so clients always resolve the latest hashed bundle manifest.
- **HTTP Range Streaming**: Video media (such as `/intro/noticedecoder-intro.mp4`) supports `206 Partial Content` byte-range requests via `express.static`.
- **Code Splitting, Production Env Enforcement & Vendor Isolation**:
  - `client/vite.config.js` forces `NODE_ENV="production"` during `vite build` (preventing CI `NODE_ENV=test` from ever bundling React development/JSX-dev builds), strips `prop-types` runtime via a build-only virtual stub (`prop-types-noop`), targets `es2020`, enables `cssCodeSplit: true`, disables production `sourcemap`, and places `react`, `react-dom`, and `scheduler` into a cacheable `react-vendor-*` chunk via `manualChunks`.
  - Non-initial UI (`ResultView`, `VerificationModal`, `Footer`, `BackgroundDecor`, `PastePanel`, `UploadFilePreview`, `InputErrorBanner`, and `CameraPanel`) uses `React.lazy` and styled `Suspense` fallbacks, with `ResultView` preloaded on decode/sample start so results appear without delay.
  - Non-English dictionaries (`bn.js`, `hi.js`), extended English UI strings (`enExtended.js`), TTS playback (`tts.js`), file materialization (`fileMaterializer.js`), and post-decode sync helpers (`decodeSyncEffects.js`) load dynamically only when triggered, while sample notices load from `/api/samples` with per-language caching.
- **Memoization & Fonts**: `ChecklistTaskItem` and `RequiredDocItem` use `React.memo`; Google Fonts load asynchronously after module evaluation (`client/src/main.jsx`), while `.material-symbols-outlined` fixes an `em`-sized box in `client/src/index.css` to prevent layout shift.

## First-Screen JS Budget & Before/After Numbers

`scripts/check-bundle-size.mjs` enforces gzip (level 9) budgets across `client/dist/assets`. **What is counted as first-screen JavaScript**: every `<script type="module">` and `<link rel="modulepreload">` JS file referenced in `client/dist/index.html` (`index-*` entry chunk, `react-vendor-*` vendor chunk, and shared `rolldown-runtime-*` / `noticeSchema-*` chunks). Lazy chunks (`CameraPanel-*`, `ResultView-*`, `VerificationModal-*`, `bn-*`, `hi-*`, etc.) are checked separately against the `25.00 KB` lazy-chunk limit.

- **Why the first-screen JS budget is `63 KB` (`64,512 B`)**: React 18 (`react` + `react-dom` + `scheduler` in `react-vendor-*`) alone accounts for **43.56 KB** level-9 gzip (**45.24 kB** Vite gzip), leaving a ~45 KB floor regardless of app code. After splitting non-initial code and stripping `prop-types` in production, our entry app code is **15.58 KB** level-9 gzip (plus **0.68 KB** runtime/schema), totaling **59.81 KB** first-screen JS (`115.17 KB -> 59.81 KB` once CI `NODE_ENV=test` no longer forced React dev builds). Setting `BUDGET_BYTES.firstScreenJsGzip` in `scripts/check-bundle-size.mjs` to **`63 * 1024`** (`63.00 KB`, measured `59.81 KB + ~5%`, rounded up) enforces strict regression protection above the React floor.

### First-Screen Comparison (`check:bundle` level-9 KB / Vite kB)

| Metric                       | Before (Initial Single Entry) | Previous CI (`NODE_ENV=test` leak) | After Fix (`check:bundle` / Vite)                  | Budget Limit     |
| :--------------------------- | :---------------------------- | :--------------------------------- | :------------------------------------------------- | :--------------- |
| Entry JS (`index-*`)         | 294.45 KB / 85.39 KB gz       | 73.81 KB / 20.56 KB gz             | 51.36 KB / 15.58 KB gz (`52.59 kB` / `16.06 kB`)   | —                |
| Vendor JS (`react-vendor-*`) | _(inline in entry)_           | 309.57 KB / 93.92 KB gz            | 136.14 KB / 43.56 KB gz (`139.40 kB` / `45.24 kB`) | —                |
| Shared Runtime + Schema      | _(inline in entry)_           | 1.08 KB / 0.68 KB gz               | 1.08 KB / 0.68 KB gz (`1.09 kB` / `0.68 kB`)       | —                |
| **Total First-Screen JS**    | **294.45 KB / 85.39 KB gz**   | **384.46 KB / 115.17 KB gz**       | **188.58 KB / 59.81 KB gz**                        | **63.00 KB gz**  |
| Stylesheet CSS (`index-*`)   | 61.28 KB / 9.66 KB gz         | 63.39 KB / 9.81 KB gz              | 63.39 KB / 9.81 KB gz                              | 20.00 KB gz      |
| **Total Dist Assets**        | 391.63 KB / 104.77 KB gz      | 628.30 KB / 171.98 KB gz           | 397.74 KB / 112.60 KB gz                           | **150.00 KB gz** |

### Lazy-Loaded Chunks (All Within `25.00 KB` Gzip Limit)

| Chunk                 | Raw Size | Gzip Size (Level 9) |
| :-------------------- | :------- | :------------------ |
| `ResultView-*`        | 45.75 KB | 10.93 KB            |
| `CameraPanel-*`       | 35.62 KB | 9.82 KB             |
| `hi-*`                | 15.59 KB | 4.46 KB             |
| `bn-*`                | 15.89 KB | 4.31 KB             |
| `enExtended-*`        | 6.01 KB  | 2.71 KB             |
| `VerificationModal-*` | 4.85 KB  | 1.91 KB             |
| `Footer-*`            | 5.71 KB  | 1.89 KB             |
| `tts-*`               | 4.43 KB  | 1.51 KB             |
| `UploadFilePreview-*` | 3.48 KB  | 1.24 KB             |
| `fileMaterializer-*`  | 2.41 KB  | 1.10 KB             |
| `BackgroundDecor-*`   | 2.31 KB  | 1.04 KB             |
| `PastePanel-*`        | 1.88 KB  | 0.93 KB             |
| `InputErrorBanner-*`  | 1.05 KB  | 0.58 KB             |
| `decodeSyncEffects-*` | 0.59 KB  | 0.38 KB             |
| `en-*`                | 0.19 KB  | 0.16 KB             |

## Measured Lighthouse Scores (`npm run test:lighthouse`)

Measured locally against `http://127.0.0.1:<ephemeral-port>/?intro=0` (`NODE_ENV=production DEMO_MODE=true`):

| Category       | Measured Score | Gate Threshold |
| :------------- | :------------- | :------------- |
| Performance    | **0.91**       | >= 0.85        |
| Accessibility  | **1.00**       | >= 0.95        |
| Best Practices | **1.00**       | >= 0.95        |
