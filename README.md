# NoticeDecoder (AI Citizen Bridge)

**NoticeDecoder** is a web application designed for citizens in India to easily understand official letters and notices (Income Tax, Civil Court Summons, Bank KYC / Freeze intimations, Municipal & Electricity Disconnections).

It translates intimidating statutory jargon into plain, reassuring language in **English**, **Bengali (বাংলা)**, and **Hindi (हिन्दी)**, detects scam and phishing red flags, extracts financial deadlines and amounts, generates actionable next-step checklists, downloads `.ics` calendar alerts, and reads explanations aloud with synchronized waveforms and playback speed controls.

---

## 🏛️ Key Features

- **Strict Visual Fidelity**: Built directly from the official Stitch design system with deep civic navy backdrop (`#070b19`), radiant cyan glow, high-contrast accessible typography, and responsive layout.
- **Multimodal Document Ingestion**:
  - **Upload**: Drag-and-drop or browse smartphone photos (JPG, PNG, WEBP) and PDF files up to 8 MB with magic-number validation.
  - **Paste**: Direct text entry (up to 20,000 characters) with `Ctrl + Enter` shortcut.
  - **Camera**: Live camera scanning with rectangular document edge detection and explicit capture flow.
- **Scam & Fraud Verdict Badge**:
  - Highlights red flags (e.g. personal UPI IDs like `@okaxis`, 24-hour arrest threats, OTP requests via WhatsApp).
  - Prominent localized safety banner instructing citizens **"Do not pay or share any OTP"**.
  - One small, elegant verdict badge: **Possible Scam**, **Action Needed**, or **Looks Genuine**.
- **Interactive Audio Readout**:
  - Play / pause / stop with animated 6-bar audio visualizer.
  - Auto-reads explanation after user decodes a document.
  - Variable speed controls (`1.0x`, `1.25x`, `1.5x`).
  - Text-to-speech in Indian accents (`en-IN`, `hi-IN`, `bn-IN`) with browser `SpeechSynthesis` and backend audio fallback.
- **Interactive Next Steps Checklist**:
  - Real-time completed counter ("0 of 3 Completed").
  - Urgent days remaining chip computed from notice deadlines.
  - One-click `.ics` Calendar alert download.
- **Expandable Clause Comparison**: Parallel comparison of original bureaucratic legalese and plain language meaning.
- **Print & Share**:
  - `window.print()` with clean, high-contrast print stylesheet.
  - Web Share API with clipboard copy fallback.
- **True Civic References**:
  - Google Gemini Vision model integration (`gemini-3.5-flash-lite`).
  - Direct links to official portals: National Legal Services Authority (NALSA: `nalsa.gov.in`), Income Tax e-Filing, eCourts (`services.ecourts.gov.in`), and Cyber Crime (`cybercrime.gov.in` / 1930).

---

## 🛡️ Privacy & Notice Processing

We do not save or log your notices on our server:

- Uploaded files are processed in-memory buffers using Multer `memoryStorage()`; nothing is written to disk or stored in any database.
- **Third-Party Processing**: To analyze notices, document text and images are sent to **Google's Gemini AI service** (`generativelanguage.googleapis.com`) and are processed under [Google's Terms of Service and Privacy Policy](https://policies.google.com/privacy). Do not upload documents you are not comfortable sharing with Google's AI services.
- **Scam Protection**: Any notice instructing users to send money via personal UPI, click unverified links, or share OTPs is immediately flagged with high-visibility red warnings.

---

## 🚀 Quick Start & Setup

### 1. Prerequisites

- **Node.js**: v18+ or v20+ LTS
- **npm**: v9+

### 2. Install Dependencies

Run from the root directory:

```bash
npm run install:all
```

_(Or individually: `npm install`, `npm --prefix server install`, and `npm --prefix client install`)_

### 3. Environment Variables

Copy `.env.example` to `server/.env`:

```bash
cp server/.env.example server/.env
```

Configurable variables in `server/.env`:

| Variable         | Description                                                  | Default                 |
| ---------------- | ------------------------------------------------------------ | ----------------------- |
| `GEMINI_API_KEY` | Your Google Gemini API Key from Google AI Studio             | _(empty)_               |
| `GEMINI_MODEL`   | Gemini Model identifier                                      | `gemini-3.5-flash-lite` |
| `NODE_ENV`       | Environment mode (`development` or `production`)             | `development`           |
| `DEMO_MODE`      | Set `true` to test realistic bundled samples without API key | `true`                  |
| `PORT`           | Backend server port                                          | `5000`                  |
| `CLIENT_ORIGIN`  | Allowed client origin(s) for CORS (comma-separated)          | `http://localhost:5173` |

### 4. Running in Demo Mode (No API Key Required)

Set `DEMO_MODE=true` in `server/.env`. NoticeDecoder will accurately match bundled authentic Indian notices (Income Tax 143(1), Bank Cyber Freeze scam, Civil Court Summons, Electricity Disconnection, and Internship Certificate) across English, Bengali, and Hindi without making outbound API calls.

### 5. Running in Live AI Mode

Add your Gemini API Key in `server/.env` and set `DEMO_MODE=false`:

```env
GEMINI_API_KEY=AIzaSy...
DEMO_MODE=false
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the development servers concurrently:

```bash
npm run dev
```

Open your browser at `http://localhost:5173`.

### 6. Building and Running in Production

When `NODE_ENV=production`, the Express server automatically serves the compiled frontend from `client/dist`:

```bash
# 1. Build the frontend
npm run build

# 2. Start the unified production server
npm start
```

The full application runs on `http://localhost:5000`.

---

## 🧪 Testing and Linting

### Run All Unit Tests

```bash
npm test
```

### Server Tests (Node test runner + Supertest)

```bash
npm --prefix server test
```

### Client Tests (Vitest + React Testing Library)

```bash
npm --prefix client test
```

### Code Formatting & Linting

```bash
# Check code style and accessibility rules
npm run lint

# Format codebase with Prettier
npm run format
```

---

## 📁 Project Architecture

```
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx          # Top navigation, language toggles, Listen, font size
│   │   │   ├── Hero.jsx            # Trust headline, verified feature tags
│   │   │   ├── InputCard.jsx       # Composed input container
│   │   │   ├── UploadPanel.jsx     # Drag-and-drop & file picker panel
│   │   │   ├── PastePanel.jsx      # Pasted text area (max 20k chars)
│   │   │   ├── CameraPanel.jsx     # Camera viewfinder & document boundary detector
│   │   │   ├── SampleChips.jsx     # Document sample chips
│   │   │   ├── ResultView.jsx      # Results, scam banner, QA cards, checklist
│   │   │   ├── AudioPlayer.jsx     # Waveform, play/pause, speed cycling (SpeechSynthesis)
│   │   │   ├── ClauseCompare.jsx   # Original statutory text vs plain language accordion
│   │   │   ├── Checklist.jsx       # Interactive tasks, calendar .ics generator, NALSA link
│   │   │   ├── VerificationModal.jsx # Scam checklist & authenticity guide
│   │   │   └── Footer.jsx          # Privacy disclosure, verified government portals
│   │   ├── hooks/
│   │   │   └── useCamera.js        # Camera stream, device lifecycle & detection hook
│   │   ├── utils/
│   │   │   ├── documentDetector.js # Live rectangular contour & edge detector
│   │   │   └── tts.js              # SpeechSynthesis & fallback audio engine
│   │   ├── translations.js         # Full English, Bengali, and Hindi localized copy
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css               # Tailwind CSS, focus rings & print styles
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config.js               # Centralized environment configuration
│   │   ├── fileValidator.js        # Magic number byte header validator (JPEG, PNG, WEBP, PDF)
│   │   ├── lruCache.js             # In-memory LRU cache for TTS fallback
│   │   ├── sampleNotices.js        # Bundled realistic notices (Tax, Bank Scam, Court, Utility, Cert)
│   │   ├── gemini.js               # Gemini 3.5 Flash Lite multimodal parser & security validator
│   │   └── server.js               # Express, Helmet, CORS, RateLimiter, in-memory Multer
│   ├── test/
│   │   └── api.test.js             # Comprehensive server test suite
│   ├── .env.example
│   └── package.json
├── package.json
└── README.md
```
