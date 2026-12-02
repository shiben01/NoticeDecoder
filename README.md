<div align="center">

<img src="client/public/logo.png" alt="NoticeDecoder Logo" width="110" />

# NoticeDecoder — AI Citizen Bridge

**Plain-Language Official Notice Decoder, Scam Shield & Action Planner for Indian Citizens**

[![CI](https://github.com/shiben01/NoticeDecoder/actions/workflows/ci.yml/badge.svg)](https://github.com/shiben01/NoticeDecoder/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/Frontend-React_%2B_Vite-06B6D4?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js_%2B_Express-10B981?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Gemini AI](https://img.shields.io/badge/AI_Engine-Gemini_3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Languages](https://img.shields.io/badge/Languages-English_%7C_%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE_%7C_%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-F59E0B?style=for-the-badge)](#multilingual-accessibility--read-aloud-engine)

**Test Coverage**: Enforced thresholds — Server lines `>= 85%` (`c8`) • Client lines `>= 80%` (`Vitest v8`) • Automated accessibility (`vitest-axe`) & Playwright E2E smoke test.

_Turning intimidating Income Tax notices, Court Summons, Bank KYC alerts, Utility disconnections, and Hospital billing letters into clear, reassuring guidance in seconds._

[Overview](#-overview) • [Core Capabilities](#-core-capabilities) • [Scam & Helpline Directory](#-scam-detection--govt-of-india-helplines) • [Architecture](#-project-architecture) • [Quick Start](#-quick-start--local-setup)

</div>

---

## 📌 Overview

Official government, legal, financial, and institutional notices in India are often written in dense statutory jargon that causes panic—or leaves citizens vulnerable to impersonation scams and missed deadlines.

**NoticeDecoder (AI Citizen Bridge)** bridges that gap. Citizens can snap a photo, upload a PDF, or paste the text of any notice to immediately understand:

1. **What the notice actually means** in everyday **English**, **Bengali (বাংলা)**, or **Hindi (हिन्दी)**.
2. **Whether it is genuine or a scam**, backed by fail-closed analysis and instant Government of India helpline & complaint links.
3. **What exact documents are required** to resolve legitimate notices (such as hospital discharge clearances, tax replies, or bank KYC updates).
4. **What steps to take next**, complete with deadline countdowns, `.ics` calendar reminders, and spoken audio readouts triggered on user click.

---

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_NoticeDecoder-2563EB?style=for-the-badge&logo=render&logoColor=white)](https://noticedecoder-m7uz.onrender.com)

> The live demo runs on a free plan, so the first visit after inactivity may take about a minute to wake up.

---

## ✨ Core Capabilities

| Capability                               | What It Does                                                                                                                                                                                                                                                  |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Multimodal Document Ingestion**        | **Upload** JPG, PNG, WEBP, or PDF files (up to 8 MB with magic-number header validation & mobile Drive memory cloning), **Paste** raw text (up to 20,000 chars via `Ctrl + Enter`), or **Scan via Camera** with live rectangular edge detection.              |
| **Tri-Lingual Translation & Read-Aloud** | Translates full summaries, checklists, and required documents into **English (`en-IN`)**, **Hindi (`hi-IN`)**, and **Bengali (`bn-IN`)** with synchronized 6-bar audio visualizer, variable speeds (`1.0x`, `1.25x`, `1.5x`), and strict click-only playback. |
| **Verdict & Red-Flag Detection**         | Classifies every notice with a fail-closed badge—**Looks Genuine**, **Action Needed**, or **Possible Scam**—flagging fake UPI handles (`@okaxis`), 24-hour "digital arrest" threats, and WhatsApp OTP phishing.                                               |
| **Required Documents Checklist**         | Identifies the exact supporting paperwork needed for legitimate notices with interactive checkboxes and `Mandatory` / `If Applicable` badges.                                                                                                                 |
| **Govt. of India Scam Reporting**        | Automatically surfaces verified toll-free Government of India helpline numbers (`tel:` dial) and official `.gov.in` / `.org.in` complaint portals matched to the detected scam category.                                                                      |
| **Action Plan & `.ics` Calendar Alerts** | Tracks step-by-step completion, computes remaining deadline days, and exports `.ics` calendar reminders.                                                                                                                                                      |
| **Clause-by-Clause Comparison**          | Expandable side-by-side comparison contrasting original legalese against plain-language explanations.                                                                                                                                                         |

---

## 🛡️ Scam Detection & Govt. of India Helplines

| Detected Fraud Category                          |      Official Helpline      | Official Complaint Portal                                                                         |
| :----------------------------------------------- | :-------------------------: | :------------------------------------------------------------------------------------------------ |
| **Cybercrime & Online Financial Fraud**          |          **1930**           | [cybercrime.gov.in](https://cybercrime.gov.in)                                                    |
| **Banking, UPI & Unauthorized Loan Scams**       |          **14448**          | [sachet.rbi.org.in](https://sachet.rbi.org.in) / [cms.rbi.org.in](https://cms.rbi.org.in)         |
| **Consumer & Fake Billing / Service Fraud**      | **1915** / **1800-11-4000** | [consumerhelpline.gov.in](https://consumerhelpline.gov.in)                                        |
| **Phishing SMS & Impersonation Calls (Chakshu)** |              —              | [sancharsaathi.gov.in](https://sancharsaathi.gov.in)                                              |
| **Legal Aid & Civil Court Verification**         |          **15100**          | [nalsa.gov.in](https://nalsa.gov.in) / [services.ecourts.gov.in](https://services.ecourts.gov.in) |

---

## 📁 Project Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete architecture diagram, request flow, and module layout across `client/`, `server/`, `shared/`, and `e2e/`.

---

## 🚀 Quick Start & Local Setup

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Environment Variables

Copy `.env.example` to `server/.env`:

```bash
cp .env.example server/.env
```

| Variable             | Default                 | Purpose                                                             |
| :------------------- | :---------------------- | :------------------------------------------------------------------ |
| `GEMINI_API_KEY`     | `""`                    | Google Gemini API key (leave empty or use `DEMO_MODE=true` offline) |
| `GEMINI_MODEL`       | `gemini-3.5-flash-lite` | Active Gemini multimodal model                                      |
| `GEMINI_TIMEOUT_MS`  | `60000`                 | AI request timeout in ms (`1000`–`300000`)                          |
| `NODE_ENV`           | `development`           | `development`, `production`, or `test`                              |
| `DEMO_MODE`          | `true`                  | Uses bundled Indian notice samples when `true` or key missing       |
| `PORT`               | `5000`                  | HTTP port bound by Express (`1`–`65535`)                            |
| `CLIENT_ORIGIN`      | `http://localhost:5173` | Comma-separated allowed CORS origins for `/api`                     |
| `RATE_LIMIT_MAX`     | `120`                   | Max `/api/*` requests per 15-minute window                          |
| `TTS_RATE_LIMIT_MAX` | `20`                    | Max `/api/tts` requests per 15-minute window                        |

### 3. Available Scripts

```bash
npm run dev            # Run backend (:5000) and Vite dev client (:5173) concurrently
npm run build          # Build production static assets into client/dist
NODE_ENV=production npm start  # Serve API + built SPA on PORT (single web service)
npm run lint           # Run ESLint across entire project (0 warnings enforced)
npm run format:check   # Check Prettier formatting across all tracked files
npm run format         # Auto-format project files with Prettier
npm test               # Run server and client unit/integration tests
npm run test:coverage  # Enforce coverage thresholds (>=85% server lines, >=80% client lines)
npm run test:e2e       # Run Playwright end-to-end smoke test in Demo Mode
```
