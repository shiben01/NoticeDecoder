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
[![Coverage](https://img.shields.io/badge/Coverage_Gate-92%25_Lines_%2F_85%25_Branches-10B981?style=for-the-badge)](docs/testing.md)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-1.00_A11y_%2F_0.91_Perf-0EA5E9?style=for-the-badge)](docs/accessibility.md)
[![Security](https://img.shields.io/badge/Security-0_Audit_Vulns-059669?style=for-the-badge)](docs/security.md)

## 🎯 Problem & Impact

Public notices, bank alerts, utility disconnections, hospital bills, and legal summons are often dense, jargon-heavy, or written in an unfamiliar language — making citizens vulnerable to missed deadlines, penalties, and impersonation scams. **NoticeDecoder** converts any uploaded photo, PDF, camera scan, or pasted text into clear plain-language takeaways, an urgency/scam risk assessment, a step-by-step action checklist, and click-to-listen voice summaries in **English**, **Bengali (বাংলা)**, and **Hindi (हिन्दी)** — built with accessible semantic HTML, offline Demo Mode fallback, and single-service Express deployment.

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

## 📁 Project Architecture & Documentation

See [docs/architecture.md](docs/architecture.md) for the complete architecture diagram, request flow, and module layout across `client/`, `server/`, `shared/`, and `e2e/`.

### Quality & Verification Reports

| Report                                                         | Scope                                      | Verified Result                                            |
| -------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| [Quality Report](docs/quality-report.md)                       | Overall gate summary                       | `npm run verify` clean pass                                |
| [Testing & Coverage](docs/testing.md)                          | Unit, contract, E2E & Axe                  | Server `98.58%` L / Client `97.98%` L (`34` + `121` tests) |
| [Security](docs/security.md)                                   | CSP, Zod validation, rate limits, audit    | `0` npm audit vulns (`root`, `server`, `client`)           |
| [Accessibility](docs/accessibility.md)                         | WCAG landmarks, heading order, contrast    | Lighthouse `1.00` A11y / `0` serious+ Axe issues           |
| [Performance](docs/performance.md)                             | Compression, caching, range media, bundles | Lighthouse `0.91` Perf / `59.81 KB` first-screen JS        |
| [Requirements Traceability](docs/requirements-traceability.md) | Problem-to-code-to-test matrix             | End-to-end feature coverage                                |

---

## ⚡ What Makes NoticeDecoder Different?

> Most AI tools summarize text. **NoticeDecoder** protects people from confusion, missed deadlines, and costly mistakes.

Generic document summarizers stop at condensing paragraphs into short English notes. **NoticeDecoder** is purpose-built for real-world Indian government, tax, legal, banking, and utility notices—where a single misunderstood line can trigger penalties, account freezes, or fraud.

### How It Compares to Generic Summarizers

| Capability                   | Typical AI Summarizers                      | NoticeDecoder                                                                        |
| :--------------------------- | :------------------------------------------ | :----------------------------------------------------------------------------------- |
| **Language & Accessibility** | Mostly English summaries or basic TTS       | Plain-language **English, Hindi, and Bengali** with native audio read-aloud          |
| **Physical Notices**         | Requires manual typing or pre-cropped files | **Smart camera scanning** with document-boundary detection & invalid-frame rejection |
| **Next Steps**               | Passive summary text                        | **Deadline extraction**, required document checklists, and official portal links     |
| **Fraud & Safety**           | No domain guardrails                        | **Scam & phishing red-flag alerts** + verified Indian helplines & legal aid (NALSA)  |

### Key Differentiators at a Glance

- **🗣️ Spoken in the Language People Actually Think In:** Delivers clear, jargon-free explanations in **English, Hindi, and Bengali** paired with voice read-aloud—making critical notices accessible to first-generation readers, seniors, and regional speakers.
- **📷 On-Spot Camera Intelligence:** Captures physical notices directly from a phone camera with smart boundary detection and blank/off-target frame filtering so users don't waste time with messy scans.
- **🗓️ From "What Happened?" to "What Do I Do Next?":** Pinpoints response deadlines, outlines required documents, and links directly to legitimate official portals without claiming ownership of external domains.
- **🛡️ Built-In Scam Shield:** Spots suspicious threats, impersonation tactics, and fake payment pressure—guiding users toward official grievance channels and free legal aid instead of panic or middlemen.
- **✨ High-Trust, Low-Friction Design:** Combines clean visual hierarchy, generous typography, and mobile-ready responsiveness so anyone can decode a complex notice in seconds.

---

## Platform & Release Architecture

[![Platform](https://img.shields.io/badge/Platform-Web%20UI%20Application-0f172a?style=flat-square)](#platform--release-architecture)
[![Android App](https://img.shields.io/badge/Android%20App-Planned%20%28Future%29-1e3a8a?style=flat-square)](#platform--release-architecture)
[![Distribution](https://img.shields.io/badge/Google%20Play%20Store-Upcoming-065f46?style=flat-square)](#platform--release-architecture)

> **Current Status:** **NoticeDecoder** is built and delivered strictly as a **Web UI application**. A native mobile Android application has **not** been created yet; a dedicated Android app and **Google Play Store** release are part of our future roadmap.

| Track                         | Current Status      | Details                                                                                                                                         |
| :---------------------------- | :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web UI Application**        | **Active**          | Responsive browser-based experience accessible across desktop and mobile browsers (live deployment: `https://noticedecoder-m7uz.onrender.com`). |
| **Native Android App**        | **Not Yet Built**   | No standalone `.apk` or native Android client exists at this stage; mobile users access the platform via mobile web browsers.                   |
| **Google Play Store Release** | **Planned Roadmap** | Future engineering milestone to package a native Android application and publish it on the Google Play Store.                                   |

### Roadmap Notes

- **Web-First Delivery:** All current capabilities—including document upload and scanning, plain-language notice explanations, and multilingual read-aloud support across **English**, **Hindi**, and **Bengali**—are engineered for the web interface.
- **Future Mobile Expansion:** Once the web platform and core workflows are stabilized, we plan to develop a native Android application and release it officially on the **Google Play Store**.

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
npm test                 # Run server (node:test) and client (Vitest) test suites
npm run test:coverage    # Enforce >=92% lines/funcs/stmts and >=85% branches (Node coverage + Vitest v8)
npm run test:e2e         # Run Playwright + Axe end-to-end tests in Demo Mode (live test skips without key)
npm run test:live-smoke  # Run live Gemini API Playwright smoke check (requires GEMINI_API_KEY)
npm run test:lighthouse  # Audit production build with Lighthouse (A11y, Best Practices, Perf)
npm run check:bundle     # Enforce raw and gzip production asset size budgets
npm run verify           # Full gate: format, lint, typecheck, unused, duplication, architecture, coverage, security, build, bundle
```
