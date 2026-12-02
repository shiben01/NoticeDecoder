# NoticeDecoder Architecture

NoticeDecoder is structured as a modular monorepo that builds into a single deployable Node.js + Express web service in production (`NODE_ENV=production`), serving the compiled React/Vite client alongside hardened REST API endpoints.

---

## Directory Layout

```text
NoticeDecoder/
├── .github/
│   ├── workflows/ci.yml              # GitHub Actions CI pipeline (lint, format, coverage, build)
│   └── pull_request_template.md      # Standard PR verification checklist
├── docs/
│   └── ARCHITECTURE.md               # System overview, request flows, and design decisions
├── e2e/
│   └── smoke.spec.js                 # Playwright end-to-end smoke test
├── shared/
│   └── noticeSchema.js               # Shared JSDoc typedefs, limits, verdict/urgency constants
├── client/                           # React 18 + Vite + Tailwind CSS Frontend
│   ├── public/intro/                 # Intro gate MP4, poster image, WebVTT caption track
│   ├── src/
│   │   ├── components/
│   │   │   ├── camera/               # Camera viewfinder, captured preview, error screens
│   │   │   ├── checklist/            # Deadline urgency banner, interactive step rows
│   │   │   ├── result/               # Result header, scam alert banner, explanation card
│   │   │   ├── upload/               # Dropzone prompt and selected file preview card
│   │   │   └── *.jsx                 # Slim page shell components with PropTypes
│   │   ├── hooks/                    # useNoticeInput, useDecode, useAudioPlayer, useCameraScanner
│   │   ├── utils/                    # calendarUtils, cameraUtils, documentDetector, fileUtils, tts
│   │   └── test/                     # Vitest unit, integration, and vitest-axe a11y suites
│   └── package.json
└── server/                           # Node.js + Express Backend
    ├── src/
    │   ├── middleware/               # security (Helmet), cors, rateLimit, upload, errorHandler
    │   ├── routes/                   # decode (/decode & /translate), health, samples, tts
    │   ├── services/                 # gemini (AI wrapper), validation (fail-closed normalizer)
    │   ├── utils/ApiError.js         # Operational HTTP error class
    │   ├── app.js                    # Express app factory (testable without listening)
    │   ├── config.js                 # Environment loader and strict validator
    │   ├── constants.js              # Named constants & error strings
    │   ├── fileValidator.js          # Magic-byte header verifier (JPG/PNG/WEBP/PDF)
    │   ├── index.js                  # HTTP port binding entrypoint
    │   ├── lruCache.js               # In-memory LRU cache for TTS & translations
    │   └── sampleNotices.js          # Bundled offline multilingual Indian notice samples
    └── test/                         # Node test runner + Supertest + c8 coverage suites
```

---

## Request Flow

```mermaid
flowchart TD
    User["Citizen Browser / Mobile Client"] --> Input["InputCard (Upload / Paste / Camera)"]
    Input -->|"Mobile File Materialization"| ClientMem["In-Memory File Clone (<= 8 MB)"]
    ClientMem -->|"POST /api/decode"| API["Express API Router (/api)"]
    API --> Guard["Helmet + CORS (/api only) + Rate Limiter"]
    Guard --> Multer["Multer MemoryStorage & Magic-Byte Validator"]
    Multer --> Mode{"Demo Mode?"}
    Mode -->|"Yes"| Samples["Bundled Localized Samples"]
    Mode -->|"No"| Gemini["Gemini AI Wrapper (60s timeout + 1 retry)"]
    Samples --> Validator["Fail-Closed Schema Validator"]
    Gemini --> Validator
    Validator -->|"Normalized JSON"| UI["ResultView (Verdict / Docs / Helpline / Checklist)"]
    UI -->|"Optional Click"| Audio["useAudioPlayer (Web Speech -> /api/tts MP3 fallback)"]
```

---

## Key Design Decisions

1. **Zero Disk Storage (Volatile RAM Only)**
   Uploaded files are buffered solely inside `multer.memoryStorage()` and never touch the filesystem or persistent databases. Magic-number headers (`%PDF`, `FFD8FF`, `89504E47`, `RIFF..WEBP`) are verified via `fileValidator.js` before forwarding bytes to Gemini.

2. **Android Cloud Picker Materialization**
   Mobile browsers choosing files directly from Android's Google Drive provider frequently supply `content://` streams with missing MIME types or `NotReadableError` disconnects during `fetch()`. `fileUtils.js` eagerly clones the bytes via `arrayBuffer()` / `FileReader` inside the `onChange` handler before storing the `File` in React state.

3. **Fail-Closed Verdict Validation**
   `services/validation.js` guarantees that missing, unknown, or ambiguous verdicts strictly default to `"action"` (verify before acting)—never `"genuine"`. Whenever `"scam"` is flagged, urgency is locked to `"Urgent Action Required"`, safety warnings are prepended to `spokenSummary`, and verified Government of India helpline & portal data is populated.

4. **Strict Silent UI / User-Click-Only Audio**
   Switching languages (`en`, `bn`, `hi`), receiving decode results, or picking samples updates translations silently and immediately cancels any running `speechSynthesis` or `<audio>` stream. Audio starts strictly on explicit Play/Listen button clicks.

5. **CORS Scoped to `/api` Only**
   CORS origin validation guards `/api/*` endpoints while static frontend bundles and intro media in `client/dist` remain openly servable in single-service production deployments (`NODE_ENV=production`).

6. **Single Shared Contract (`shared/noticeSchema.js`)**
   Shared constants and JSDoc `@typedef` annotations define the `NoticeDecodeResponse` payload once across both server validation and client hooks.
