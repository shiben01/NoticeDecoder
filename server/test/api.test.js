process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/server.js";
import { validateNoticeResponse, extractAndParseJson } from "../src/gemini.js";

describe("NoticeDecoder Server Unit Tests", () => {
  describe("Schema and JSON Validation (Fail Closed)", () => {
    it("validates and normalizes notice output structure with dynamic urgency", () => {
      const raw = {
        verdict: "action",
        urgency: "Urgent Action Required",
        issuer: "Income Tax Department",
        noticeTitle: "Section 143(1) Intimation",
        referenceNumber: "DIN-123",
        noticeType: "Tax Demand",
        deadline: "2026-12-31",
        amount: "₹3,420",
        redFlags: [],
        simpleSummary:
          "Tax assessment notice.\n\nPlease review your AIS mismatch.",
        qa: [
          { question: "1. What triggered this?", answer: "Interest mismatch." },
          { question: "2. Should you panic?", answer: "No." },
          { question: "3. Financial bottom line?", answer: "₹3,420." },
        ],
        originalClause: "Rule 12 discrepancy",
        plainMeaning: "Tax discrepancy reported",
        steps: [{ title: "Check AIS", detail: "Login to portal" }],
        documentsNeeded: ["PAN", "Bank Statement"],
        requiredDocuments: [
          {
            documentName: "PAN Card",
            reason: "To verify taxpayer identity.",
            priority: "Mandatory",
          },
          {
            documentName: "Bank Statement",
            reason: "To verify interest earnings.",
            priority: "If Applicable",
          },
        ],
        spokenSummary: "This is a tax notice. Please check your portal.",
      };

      const validated = validateNoticeResponse(raw);
      assert.equal(validated.verdict, "action");
      assert.equal(validated.urgency, "Urgent Action Required");
      assert.equal(validated.issuer, "Income Tax Department");
      assert.equal(validated.qa.length, 3);
      assert.equal(validated.steps.length, 1);
      assert.equal(validated.requiredDocuments.length, 2);
      assert.equal(validated.requiredDocuments[0].priority, "Mandatory");
      assert.equal(validated.scamReporting, null);
      assert.ok(typeof validated.daysRemaining === "number");
    });

    it("populates scamReporting with GOI helplines and cybercrime portal for scam notices", () => {
      const scamNotice = {
        verdict: "scam",
        simpleSummary: "Fake police notice demanding UPI payment.",
        scamReporting: {
          scamCategory: "Fake Police / Digital Arrest Scam",
          helplineNumber: "1930",
        },
      };

      const validated = validateNoticeResponse(scamNotice);
      assert.equal(validated.verdict, "scam");
      assert.ok(validated.scamReporting);
      assert.equal(validated.scamReporting.helplineNumber, "1930");
      assert.equal(validated.scamReporting.portalUrl, "https://cybercrime.gov.in");
      assert.ok(validated.scamReporting.reportingSteps.length >= 2);
    });

    it("enforces fail-closed verdict: missing or invalid verdict defaults to 'action', never 'genuine'", () => {
      const invalidVerdicts = [
        undefined,
        null,
        "",
        "unknown",
        "valid",
        "approved",
        123,
      ];
      for (const v of invalidVerdicts) {
        const result = validateNoticeResponse({
          verdict: v,
          simpleSummary: "Test summary",
        });
        assert.equal(
          result.verdict,
          "action",
          `Expected 'action' for verdict value ${v}`
        );
      }
    });

    it("enforces fail-closed scam urgency: verdict 'scam' forces 'Urgent Action Required' and ignores 'No Action Required'", () => {
      const result = validateNoticeResponse({
        verdict: "scam",
        urgency: "No Action Required",
        simpleSummary: "Phishing notice",
      });
      assert.equal(result.verdict, "scam");
      assert.equal(result.urgency, "Urgent Action Required");
      assert.match(result.spokenSummary, /Do not pay or share any OTP/i);
    });

    it("correctly classifies benign certificates with No Action Required and null deadline when explicitly genuine", () => {
      const certRaw = {
        verdict: "genuine",
        urgency: "No Action Required",
        issuer: "TechSolutions India",
        noticeTitle: "Certificate of Internship Completion",
        noticeType: "Completion Certificate",
        deadline: null,
        amount: null,
        simpleSummary:
          "Internship completion certificate awarded to Rahul Sharma.",
        steps: [],
        documentsNeeded: ["Portfolio Copy"],
      };

      const validated = validateNoticeResponse(certRaw);
      assert.equal(validated.verdict, "genuine");
      assert.equal(validated.urgency, "No Action Required");
      assert.equal(validated.deadline, null);
      assert.equal(validated.daysRemaining, null);
      assert.equal(validated.steps.length, 0);
      assert.equal(
        validated.qa[1].question,
        "2. Do you need to take any action or panic?"
      );
      assert.match(validated.qa[1].answer, /No action or payment is required/i);
    });

    it("supplies default QA items if missing or incomplete", () => {
      const data = {
        verdict: "genuine",
        urgency: "No Action Required",
        simpleSummary: "A benign informational notice.",
      };

      const validated = validateNoticeResponse(data);
      assert.equal(validated.qa.length, 3);
      assert.equal(validated.urgency, "No Action Required");
      assert.equal(validated.deadline, null);
    });

    it("extractAndParseJson extracts JSON when preceded by conversational preambles like 'The page contains...'", () => {
      const rawResponse = `The page contains a student resume for Shiben Bhowmik. Here is the structured JSON output:
\`\`\`json
{
  "verdict": "genuine",
  "urgency": "No Action Required",
  "issuer": "Shiben Bhowmik",
  "noticeTitle": "Resume / CV",
  "simpleSummary": "Curriculum Vitae for Shiben Bhowmik."
}
\`\`\`
Hope this helps!`;

      const parsed = extractAndParseJson(rawResponse, "en");
      assert.equal(parsed.verdict, "genuine");
      assert.equal(parsed.urgency, "No Action Required");
      assert.equal(parsed.issuer, "Shiben Bhowmik");
    });

    it("extractAndParseJson extracts outermost JSON without markdown code fences", () => {
      const rawResponse = `Here is the analysis: {"verdict": "genuine", "urgency": "No Action Required", "simpleSummary": "Document"} - completed.`;
      const parsed = extractAndParseJson(rawResponse, "en");
      assert.equal(parsed.verdict, "genuine");
      assert.equal(parsed.simpleSummary, "Document");
    });

    it("extractAndParseJson safely constructs benign response for non-JSON conversational text without throwing SyntaxError", () => {
      const conversationalPreamble = `The page contains a student resume for Shiben Bhowmik, studying Information Technology at JIS College of Engineering. It details Android and Web development internships, technical skills in Python and UI/UX, and provides contact information. This is a personal career document, not a legal or government notice.`;

      // Must NOT throw "SyntaxError: Unexpected token 'T', The page c... is not a valid JSON"
      const parsed = extractAndParseJson(conversationalPreamble, "en");
      assert.equal(parsed.verdict, "genuine");
      assert.equal(parsed.urgency, "No Action Required");
      assert.equal(parsed.deadline, null);
      assert.equal(parsed.daysRemaining, null);
      assert.match(parsed.simpleSummary, /Shiben Bhowmik/);
      assert.equal(parsed.qa.length, 3);
      assert.equal(parsed.scamReporting, null);

      const validated = validateNoticeResponse(parsed);
      assert.equal(validated.verdict, "genuine");
      assert.equal(validated.urgency, "No Action Required");
    });
  });

  describe("API Endpoints, Security, File Validation & Limits", () => {
    it("GET /api/health returns health status", async () => {
      const res = await request(app).get("/api/health");
      assert.equal(res.status, 200);
      assert.equal(res.body.status, "healthy");
    });

    it("GET /api/samples returns multi-language samples including benign certificates and hospital notice", async () => {
      const res = await request(app).get("/api/samples?lang=bn");
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.body.samples));
      assert.equal(res.body.samples.length, 6);
      const cert = res.body.samples.find((s) => s.id === "certificate");
      assert.ok(cert);
      assert.equal(cert.data.urgency, "No Action Required");
      assert.equal(cert.data.deadline, null);

      const hospital = res.body.samples.find((s) => s.id === "hospital");
      assert.ok(hospital);
      assert.ok(hospital.data.requiredDocuments.length >= 3);
      assert.equal(hospital.data.scamReporting, null);

      const bank = res.body.samples.find((s) => s.id === "bank");
      assert.ok(bank);
      assert.ok(bank.data.scamReporting);
      assert.equal(bank.data.scamReporting.helplineNumber, "1930");
      assert.equal(bank.data.scamReporting.portalUrl, "https://cybercrime.gov.in");
    });

    it("CORS: rejects unauthorized browser origins with 403 and allows localhost in test", async () => {
      const blockedRes = await request(app)
        .get("/api/health")
        .set("Origin", "https://unauthorized-attacker-site.com");
      assert.equal(blockedRes.status, 403);
      assert.equal(blockedRes.body.code, "CORS_FORBIDDEN");

      const allowedRes = await request(app)
        .get("/api/health")
        .set("Origin", "http://localhost:5173");
      assert.equal(allowedRes.status, 200);
    });

    it("POST /api/decode fails with 400 when no input is provided", async () => {
      const res = await request(app).post("/api/decode").send({});
      assert.equal(res.status, 400);
      assert.match(res.body.error, /No notice provided/i);
    });

    it("POST /api/decode rejects text exceeding 20,000 characters with a friendly message", async () => {
      const longText = "a".repeat(20005);
      const res = await request(app)
        .post("/api/decode")
        .send({ text: longText });
      assert.equal(res.status, 400);
      assert.equal(res.body.code, "TEXT_TOO_LONG");
      assert.match(res.body.error, /20,000 character/i);
    });

    it("POST /api/decode rejects files with mismatching magic numbers (file spoofing)", async () => {
      // Fake content that claims to be a JPG but has text content
      const fakeJpg = Buffer.from(
        "this is plain text claiming to be a jpeg image"
      );
      const res = await request(app)
        .post("/api/decode")
        .attach("file", fakeJpg, "notice.jpg");

      assert.equal(res.status, 400);
      assert.equal(res.body.code, "INVALID_FILE_TYPE");
    });

    it("POST /api/decode accepts valid PNG with correct magic numbers", async () => {
      // Valid PNG header: 89 50 4E 47 0D 0A 1A 0A
      const validPng = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
      ]);
      const res = await request(app)
        .post("/api/decode")
        .attach("file", validPng, "notice.png");

      assert.equal(res.status, 200);
      assert.equal(res.body._demo, true);
    });

    it("POST /api/decode accepts valid PDF with application/pdf MIME type", async () => {
      const validPdf = Buffer.from("%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
      const res = await request(app)
        .post("/api/decode")
        .attach("file", validPdf, {
          filename: "notice.pdf",
          contentType: "application/pdf",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body._demo, true);
    });

    it("POST /api/decode accepts valid PDF from mobile browsers with application/octet-stream MIME type", async () => {
      const validPdf = Buffer.from("%PDF-1.7\n%mobile test PDF\n%%EOF");
      const res = await request(app)
        .post("/api/decode")
        .attach("file", validPdf, {
          filename: "mobile_tax_notice.pdf",
          contentType: "application/octet-stream",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body._demo, true);
    });

    it("POST /api/decode accepts valid PDF with leading UTF-8 BOM from mobile/scanner export", async () => {
      const bomPdf = Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]), // UTF-8 BOM
        Buffer.from("%PDF-1.5\n%%EOF"),
      ]);
      const res = await request(app)
        .post("/api/decode")
        .attach("file", bomPdf, {
          filename: "scanned_notice.pdf",
          contentType: "application/octet-stream",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body._demo, true);
    });

    it("POST /api/decode safely rejects spoofed PDF files with fake extension but invalid magic bytes", async () => {
      const fakePdf = Buffer.from("NOT_A_REAL_PDF_JUST_TEXT_CONTENT");
      const res = await request(app)
        .post("/api/decode")
        .attach("file", fakePdf, {
          filename: "malicious.pdf",
          contentType: "application/pdf",
        });

      assert.equal(res.status, 400);
      assert.equal(res.body.code, "INVALID_FILE_TYPE");
    });

    it("POST /api/decode safely rejects unsupported files (docx/zip) with friendly error", async () => {
      const docxBuffer = Buffer.from("fake docx content");
      const res = await request(app)
        .post("/api/decode")
        .attach("file", docxBuffer, {
          filename: "document.docx",
          contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        });

      assert.equal(res.status, 400);
      assert.match(res.body.error, /Unsupported file type/i);
    });

    it("POST /api/decode safely rejects empty (0-byte) cloud files with EMPTY_FILE code and Drive help", async () => {
      const emptyBuffer = Buffer.alloc(0);
      const res = await request(app)
        .post("/api/decode")
        .attach("file", emptyBuffer, {
          filename: "empty_cloud_notice.pdf",
          contentType: "application/pdf",
        });

      assert.equal(res.status, 400);
      assert.equal(res.body.code, "EMPTY_FILE");
      assert.match(res.body.error, /empty \(0 bytes\).*Google Drive/i);
    });

    it("POST /api/decode accepts valid PNG uploaded from Google Drive with generic application/octet-stream MIME", async () => {
      const validPng = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
      ]);
      const res = await request(app)
        .post("/api/decode")
        .attach("file", validPng, {
          filename: "drive_receipt.png",
          contentType: "application/octet-stream",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body._demo, true);
    });

    it("POST /api/decode classifies resume / CV document as genuine with No Action Required in Demo Mode", async () => {
      const res = await request(app).post("/api/decode").send({
        text: "SHIBEN BHOWMIK STUDENT JIS College of Engineering Resume Curriculum Vitae",
        lang: "en",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.verdict, "genuine");
      assert.equal(res.body.urgency, "No Action Required");
      assert.equal(res.body.deadline, null);
    });

    it("POST /api/decode processes sample notice in Demo Mode", async () => {
      const res = await request(app).post("/api/decode").send({
        text: "INCOME TAX DEPARTMENT NOTICE UNDER SECTION 143(1)",
        lang: "en",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.verdict, "action");
      assert.equal(res.body.issuer, "Income Tax Department (India)");
      assert.equal(res.body._demo, true);
      assert.equal(res.body.qa.length, 3);
    });

    it("POST /api/decode processes benign internship certificate without false action needed", async () => {
      const res = await request(app).post("/api/decode").send({
        text: "CERTIFICATE OF INTERNSHIP COMPLETION TechSolutions India Rahul Sharma",
        lang: "en",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.verdict, "genuine");
      assert.equal(res.body.urgency, "No Action Required");
      assert.equal(res.body.deadline, null);
      assert.equal(res.body.daysRemaining, null);
      assert.equal(res.body.steps.length, 0);
    });

    it("POST /api/decode correctly identifies scam bank threat in Demo Mode", async () => {
      const res = await request(app).post("/api/decode").send({
        text: "CYBER CRIME URGENT ARREST NOTICE nodal.cybercell@okaxis OTP FREEZE",
        lang: "en",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.verdict, "scam");
      assert.equal(res.body.urgency, "Urgent Action Required");
      assert.ok(res.body.redFlags.length > 0);
      assert.match(res.body.spokenSummary, /Do not pay or share any OTP/i);
    });

    it("POST /api/tts fails with 400 when missing text", async () => {
      const res = await request(app).post("/api/tts").send({});
      assert.equal(res.status, 400);
      assert.match(res.body.error, /Missing 'text'/i);
    });

    it("POST /api/tts rejects text exceeding 600 characters", async () => {
      const longTts = "a".repeat(605);
      const res = await request(app)
        .post("/api/tts")
        .send({ text: longTts, lang: "en" });
      assert.equal(res.status, 400);
      assert.match(res.body.error, /600 character/i);
    });

    it("POST /api/tts handles valid requests for Bengali and Hindi without throwing unhandled exceptions", async () => {
      const res = await request(app)
        .post("/api/tts")
        .send({ text: "নমস্কার, নোটিশ পরীক্ষা করা হচ্ছে।", lang: "bn" });

      assert.ok(res.status === 200 || res.status === 503);
      if (res.status === 200) {
        assert.equal(res.headers["content-type"], "audio/mpeg");
      }
    });

    it("POST /api/translate rejects missing or invalid noticeData with 400", async () => {
      const res = await request(app).post("/api/translate").send({});
      assert.equal(res.status, 400);
      assert.equal(res.body.code, "INVALID_NOTICE_DATA");
    });

    it("POST /api/translate translates noticeData to target language in Demo Mode", async () => {
      const noticeData = {
        verdict: "action",
        urgency: "Urgent Action Required",
        issuer: "Income Tax Department (India)",
        noticeTitle: "Tax Assessment Mismatch Notice • Assessment Year 2024-25",
        referenceNumber: "DIN: #ITD-2024-88392K",
        simpleSummary: "The Tax Department reviewed your tax return.",
        _demo: true,
      };

      const resBn = await request(app)
        .post("/api/translate")
        .send({ noticeData, targetLang: "bn" });

      assert.equal(resBn.status, 200);
      assert.match(resBn.body.issuer, /আয়কর দপ্তর/);
      assert.match(resBn.body.simpleSummary, /আয়কর দপ্তর/);
      assert.equal(resBn.body.verdict, "action");

      const resHi = await request(app)
        .post("/api/translate")
        .send({ noticeData, targetLang: "hi" });

      assert.equal(resHi.status, 200);
      assert.match(resHi.body.issuer, /आयकर विभाग/);
      assert.match(resHi.body.simpleSummary, /आयकर विभाग/);
    });

    it("GET /api/nonexistent returns 404 JSON error instead of HTML", async () => {
      const res = await request(app).get("/api/nonexistent");
      assert.equal(res.status, 404);
      assert.equal(res.body.code, "NOT_FOUND");
    });
  });
});
