<div align="center">

<img src="client/public/logo.png" alt="NoticeDecoder Logo" width="110" />

# NoticeDecoder — AI Citizen Bridge

**Plain-Language Official Notice Decoder, Scam Shield & Action Planner for Indian Citizens**

[![React](https://img.shields.io/badge/Frontend-React_%2B_Vite-06B6D4?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js_%2B_Express-10B981?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Gemini AI](https://img.shields.io/badge/AI_Engine-Gemini_3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Languages](https://img.shields.io/badge/Languages-English_%7C_বাংলা_%7C_हिन्दी-F59E0B?style=for-the-badge)](#multilingual-accessibility--read-aloud-engine)

*Turning intimidating Income Tax notices, Court Summons, Bank KYC alerts, Utility disconnections, and Hospital billing letters into clear, reassuring guidance in seconds.*

[Overview](#-overview) • [Core Capabilities](#-core-capabilities) • [Scam & Helpline Directory](#-scam-detection--govt-of-india-helplines) • [Architecture](#-project-architecture) • [Quick Start](#-quick-start--local-setup) • [Deployment](#-vercel-deployment)

</div>

---

## 📌 Overview

Official government, legal, financial, and institutional notices in India are often written in dense statutory jargon that causes panic—or leaves citizens vulnerable to impersonation scams and missed deadlines.

**NoticeDecoder (AI Citizen Bridge)** bridges that gap. Citizens can snap a photo, upload a PDF, or paste the text of any notice to immediately understand:
1. **What the notice actually means** in everyday **English**, **Bengali (বাংলা)**, or **Hindi (हिन्दी)**.
2. **Whether it is genuine or a scam**, backed by red-flag analysis and instant Government of India helpline & complaint links.
3. **What exact documents are required** to resolve legitimate notices (such as hospital discharge clearances, tax replies, or bank KYC updates).
4. **What steps to take next**, complete with deadline countdowns, `.ics` calendar reminders, and spoken audio readouts.

---
[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_NoticeDecoder-2563EB?style=for-the-badge&logo=render&logoColor=white)](https://noticedecoder-m7uz.onrender.com)
> The demo runs on a free plan, so the first visit after a break may take about a minute to wake up.

## ✨ Core Capabilities

| Capability | What It Does |
| :--- | :--- |
| **Multimodal Document Ingestion** | **Upload** JPG, PNG, WEBP, or PDF files (up to 8 MB with magic-number header validation), **Paste** raw text (up to 20,000 chars via `Ctrl + Enter`), or **Scan via Camera** with live rectangular edge detection. |
| **Tri-Lingual Translation & Read-Aloud** | Translates full summaries, checklists, and required documents into **English (`en-IN`)**, **Hindi (`hi-IN`)**, and **Bengali (`bn-IN`)** with synchronized 6-bar audio visualizer and variable playback speeds (`1.0x`, `1.25x`, `1.5x`). |
| **Verdict & Red-Flag Detection** | Classifies every notice with a clear status badge—**Looks Genuine**, **Action Needed**, or **Possible Scam**—flagging fake UPI handles (`@okaxis`), 24-hour "digital arrest" threats, and WhatsApp OTP phishing. |
| **Required Documents Checklist** | Identifies the exact supporting paperwork needed for legitimate notices (e.g., hospital admission slips, itemized bills, Aadhaar/ID proof, TPA/insurance pre-authorization) with interactive checkboxes. |
| **Govt. of India Scam Reporting** | Automatically surfaces verified toll-free Government of India helpline numbers (one-tap call) and official `.gov.in` complaint portals matched to the detected scam category. |
| **Action Plan & `.ics` Calendar Alerts** | Tracks step-by-step completion (`0 of 3 Completed`), computes remaining deadline days, and exports one-click `.ics` calendar reminders. |
| **Clause-by-Clause Comparison** | Side-by-side expandable breakdown comparing original bureaucratic legalese against plain-language explanations. |
| **Civic Visual Experience & Print** | Built on a deep civic navy (`#070b19`) and high-contrast cyan palette with an instant autoplay intro sequence (`Skip Intro` & `Sound On/Off` controls), print-ready stylesheets, and Web Share support. |

---

## 🛡️ Scam Detection & Govt. of India Helplines

When **NoticeDecoder** flags a notice as fraudulent, phishing, or coercive, it displays a high-visibility safety banner (*"Do not pay or share any OTP"*) alongside verified official reporting channels:

| Detected Fraud Category | Official Helpline | Official Complaint Portal |
| :--- | :---: | :--- |
| **Cybercrime & Online Financial Fraud** | **1930** | [cybercrime.gov.in](https://cybercrime.gov.in) |
| **Banking, UPI & Unauthorized Loan Scams** | **14448** | [sachet.rbi.org.in](https://sachet.rbi.org.in) / [cms.rbi.org.in](https://cms.rbi.org.in) |
| **Consumer & Fake Billing / Service Fraud** | **1915** / **1800-11-4000** | [consumerhelpline.gov.in](https://consumerhelpline.gov.in) |
| **Phishing SMS & Impersonation Calls (Chakshu)** | — | [sancharsaathi.gov.in](https://sancharsaathi.gov.in) |
| **Legal Aid & Civil Court Verification** | **15100** | [nalsa.gov.in](https://nalsa.gov.in) / [services.ecourts.gov.in](https://services.ecourts.gov.in) |
| **Immediate Police / Threat Emergency** | **112** | Local Police / Emergency Response |

---

## 🔒 Privacy-First Architecture

NoticeDecoder is engineered so citizens never have to sacrifice privacy for clarity:

* **Zero Disk Storage:** Uploaded images and PDFs are handled strictly in-memory via Multer `memoryStorage()` and discarded immediately after processing—nothing is written to disk or persisted in a database.
* **Magic-Number File Validation:** Server-side byte-header verification (`fileValidator.js`) blocks spoofed or malformed file uploads before processing.
* **Hardened API Layer:** Protected with `Helmet`, strict CORS origins, rate limiting, and in-memory LRU caching for TTS fallback responses.
* **Third-Party AI Disclosure:** Document contents are transmitted securely to **Google Gemini AI** (`generativelanguage.googleapis.com`) strictly for real-time decoding under [Google's Privacy Policy](https://policies.google.com/privacy).

---


## ⚡ What Makes NoticeDecoder Different?

> Most AI tools summarize text. **NoticeDecoder** protects people from confusion, missed deadlines, and costly mistakes.

Generic document summarizers stop at condensing paragraphs into short English notes. **NoticeDecoder** is purpose-built for real-world Indian government, tax, legal, banking, and utility notices—where a single misunderstood line can trigger penalties, account freezes, or fraud.

### How It Compares to Generic Summarizers

| Capability | Typical AI Summarizers | NoticeDecoder |
| :--- | :--- | :--- |
| **Language & Accessibility** | Mostly English summaries or basic TTS | Plain-language **English, Hindi, and Bengali** with native audio read-aloud |
| **Physical Notices** | Requires manual typing or pre-cropped files | **Smart camera scanning** with document-boundary detection & invalid-frame rejection |
| **Next Steps** | Passive summary text | **Deadline extraction**, required document checklists, and official portal links |
| **Fraud & Safety** | No domain guardrails | **Scam & phishing red-flag alerts** + verified Indian helplines & legal aid (NALSA) |

### Key Differentiators at a Glance

* **🗣️ Spoken in the Language People Actually Think In:** Delivers clear, jargon-free explanations in **English, Hindi, and Bengali** paired with voice read-aloud—making critical notices accessible to first-generation readers, seniors, and regional speakers.
* **📷 On-Spot Camera Intelligence:** Captures physical notices directly from a phone camera with smart boundary detection and blank/off-target frame filtering so users don't waste time with messy scans.
* **🗓️ From "What Happened?" to "What Do I Do Next?":** Pinpoints response deadlines, outlines required documents, and links directly to legitimate official portals without claiming ownership of external domains.
* **🛡️ Built-In Scam Shield:** Spots suspicious threats, impersonation tactics, and fake payment pressure—guiding users toward official grievance channels and free legal aid instead of panic or middlemen.
* **✨ High-Trust, Low-Friction Design:** Combines clean visual hierarchy, generous typography, and mobile-ready responsiveness so anyone can decode a complex notice in seconds.

---


## Platform & Release Architecture

[![Platform](https://img.shields.io/badge/Platform-Web%20UI%20Application-0f172a?style=flat-square)](#platform--release-architecture)
[![Android App](https://img.shields.io/badge/Android%20App-Planned%20%28Future%29-1e3a8a?style=flat-square)](#platform--release-architecture)
[![Distribution](https://img.shields.io/badge/Google%20Play%20Store-Upcoming-065f46?style=flat-square)](#platform--release-architecture)

> **Current Status:** **NoticeDecoder** is built and delivered strictly as a **Web UI application**. A native mobile Android application has **not** been created yet; a dedicated Android app and **Google Play Store** release are part of our future roadmap.

| Track | Current Status | Details |
| :--- | :--- | :--- |
| **Web UI Application** | **Active** | Responsive browser-based experience accessible across desktop and mobile browsers (live deployment: `https://noticedecoder-m7uz.onrender.com`). |
| **Native Android App** | **Not Yet Built** | No standalone `.apk` or native Android client exists at this stage; mobile users access the platform via mobile web browsers. |
| **Google Play Store Release** | **Planned Roadmap** | Future engineering milestone to package a native Android application and publish it on the Google Play Store. |

### Roadmap Notes
* **Web-First Delivery:** All current capabilities—including document upload and scanning, plain-language notice explanations, and multilingual read-aloud support across **English**, **Hindi**, and **Bengali**—are engineered for the web interface.
* **Future Mobile Expansion:** Once the web platform and core workflows are stabilized, we plan to develop a native Android application and release it officially on the **Google Play Store**.

---



## 📁 Project Architecture

```text
NoticeDecoder/
├── client/                         # React + Vite + Tailwind Frontend
│   ├── public/                     # Static assets, logo & intro media
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx          # Navigation, language switcher, font scaling
│   │   │   ├── Hero.jsx            # Trust headline & verified civic badges
│   │   │   ├── InputCard.jsx       # Unified Upload / Paste / Camera switcher
│   │   │   ├── UploadPanel.jsx     # Drag-and-drop & file picker (up to 8 MB)
│   │   │   ├── PastePanel.jsx      # Direct notice text input (up to 20k chars)
│   │   │   ├── CameraPanel.jsx     # Live viewfinder & document contour scan
│   │   │   ├── SampleChips.jsx     # One-click sample Indian notices
│   │   │   ├── ResultView.jsx      # Verdict badge, summary, docs & scam cards
│   │   │   ├── AudioPlayer.jsx     # 6-bar waveform, TTS playback & speed control
│   │   │   ├── ClauseCompare.jsx   # Legalese vs. plain-language accordion
│   │   │   ├── Checklist.jsx       # Interactive tasks & .ics calendar generator
│   │   │   ├── VerificationModal.jsx # Authenticity & scam verification guide
│   │   │   └── Footer.jsx          # Privacy notice & official portal directory
│   │   ├── hooks/
│   │   │   └── useCamera.js        # Camera stream lifecycle & edge detection
│   │   ├── utils/
│   │   │   ├── documentDetector.js # Rectangular document boundary detector
│   │   │   └── tts.js              # Web SpeechSynthesis & fallback audio engine
│   │   ├── translations.js         # Localized UI copy (English, বাংলা, हिन्दी)
│   │   ├── App.jsx
│   │   └── index.css               # Theme tokens, focus rings & print styles
│   └── package.json
├── server/                         # Node.js + Express Backend
│   ├── src/
│   │   ├── config.js               # Environment configuration loader
│   │   ├── fileValidator.js        # Magic-byte header validator (JPG/PNG/WEBP/PDF)
│   │   ├── gemini.js               # Gemini 3.5 Flash Lite structured decoder
│   │   ├── lruCache.js             # In-memory LRU cache for TTS fallback
│   │   ├── sampleNotices.js        # Bundled offline demo notices
│   │   └── server.js               # Express server, security middleware & routes
│   ├── test/
│   │   └── api.test.js             # Supertest API test suite
│   ├── .env.example
│   └── package.json
├── package.json                    # Root scripts for unified dev, build & test
└── README.md
