process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";

import { it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

const { default: app } = await import("../src/app.js");

it("POST /api/decode fails cleanly when input is empty or text > 20,000 chars", async () => {
  const emptyRes = await request(app).post("/api/decode").send({});
  assert.equal(emptyRes.status, 400);
  assert.match(emptyRes.body.error, /No notice provided/i);

  const longRes = await request(app)
    .post("/api/decode")
    .send({ text: "a".repeat(20005) });
  assert.equal(longRes.status, 400);
  assert.equal(longRes.body.code, "TEXT_TOO_LONG");
  assert.match(longRes.body.error, /20,000 character/i);
});

it("POST /api/decode rejects spoofed, unsupported, empty, and oversized files", async () => {
  const fakeJpg = await request(app)
    .post("/api/decode")
    .attach("file", Buffer.from("plain text fake jpg"), "notice.jpg");
  assert.equal(fakeJpg.status, 400);
  assert.equal(fakeJpg.body.code, "INVALID_FILE_TYPE");

  const fakePdf = await request(app)
    .post("/api/decode")
    .attach("file", Buffer.from("NOT_A_REAL_PDF"), {
      filename: "x.pdf",
      contentType: "application/pdf",
    });
  assert.equal(fakePdf.status, 400);
  assert.equal(fakePdf.body.code, "INVALID_FILE_TYPE");

  const docx = await request(app).post("/api/decode").attach("file", Buffer.from("fake docx"), {
    filename: "doc.docx",
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  assert.equal(docx.status, 400);
  assert.match(docx.body.error, /Unsupported file type/i);

  const emptyDrive = await request(app).post("/api/decode").attach("file", Buffer.alloc(0), {
    filename: "empty.pdf",
    contentType: "application/pdf",
  });
  assert.equal(emptyDrive.status, 400);
  assert.equal(emptyDrive.body.code, "EMPTY_FILE");
  assert.match(emptyDrive.body.error, /empty \(0 bytes\).*Google Drive/i);
});

it("POST /api/decode rejects over 8 MB, wrong field names, and malformed JSON", async () => {
  const over8Mb = Buffer.alloc(8 * 1024 * 1024 + 50, 0x25);
  const sizeRes = await request(app).post("/api/decode").attach("file", over8Mb, {
    filename: "huge.pdf",
    contentType: "application/pdf",
  });
  assert.equal(sizeRes.status, 400);
  assert.equal(sizeRes.body.code, "FILE_TOO_LARGE");

  const fieldRes = await request(app)
    .post("/api/decode")
    .attach("wrong_field", Buffer.from("%PDF-1.4"), "a.pdf");
  assert.equal(fieldRes.status, 400);
  assert.equal(fieldRes.body.code, "UPLOAD_ERROR");

  const badJsonRes = await request(app)
    .post("/api/decode")
    .set("Content-Type", "application/json")
    .send("{bad json");
  assert.equal(badJsonRes.status, 400);
  assert.equal(badJsonRes.body.code, "BAD_REQUEST");
});

it("POST /api/decode accepts valid PNG, WEBP, and standard/BOM/octet-stream PDFs", async () => {
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const pngRes = await request(app).post("/api/decode").attach("file", validPng, "notice.png");
  assert.equal(pngRes.status, 200);

  const drivePngRes = await request(app).post("/api/decode").attach("file", validPng, {
    filename: "drive.png",
    contentType: "application/octet-stream",
  });
  assert.equal(drivePngRes.status, 200);

  const validWebp = Buffer.from([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  const webpRes = await request(app).post("/api/decode").attach("file", validWebp, {
    filename: "notice.webp",
    contentType: "image/webp",
  });
  assert.equal(webpRes.status, 200);

  const stdPdf = await request(app)
    .post("/api/decode")
    .attach("file", Buffer.from("%PDF-1.4\n%%EOF"), {
      filename: "a.pdf",
      contentType: "application/pdf",
    });
  assert.equal(stdPdf.status, 200);

  const octetPdf = await request(app)
    .post("/api/decode")
    .attach("file", Buffer.from("%PDF-1.7\n%%EOF"), {
      filename: "mobile.pdf",
      contentType: "application/octet-stream",
    });
  assert.equal(octetPdf.status, 200);

  const bomPdf = await request(app)
    .post("/api/decode")
    .attach(
      "file",
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("%PDF-1.5\n%%EOF")]),
      {
        filename: "bom.pdf",
        contentType: "application/octet-stream",
      }
    );
  assert.equal(bomPdf.status, 200);
});

it("POST /api/decode classifies resume, tax notice, certificate, and scam in Demo Mode", async () => {
  const resume = await request(app).post("/api/decode").send({
    text: "SHIBEN BHOWMIK STUDENT JIS College of Engineering Resume Curriculum Vitae",
    lang: "en",
  });
  assert.equal(resume.status, 200);
  assert.equal(resume.body.verdict, "genuine");
  assert.equal(resume.body.urgency, "No Action Required");

  const tax = await request(app).post("/api/decode").send({
    text: "INCOME TAX DEPARTMENT NOTICE UNDER SECTION 143(1)",
    lang: "en",
  });
  assert.equal(tax.status, 200);
  assert.equal(tax.body.verdict, "action");
  assert.equal(tax.body.issuer, "Income Tax Department (India)");

  const cert = await request(app).post("/api/decode").send({
    text: "CERTIFICATE OF INTERNSHIP COMPLETION TechSolutions India Rahul Sharma",
    lang: "en",
  });
  assert.equal(cert.status, 200);
  assert.equal(cert.body.verdict, "genuine");
  assert.equal(cert.body.steps.length, 0);

  const scam = await request(app).post("/api/decode").send({
    text: "CYBER CRIME URGENT ARREST NOTICE nodal.cybercell@okaxis OTP FREEZE",
    lang: "en",
  });
  assert.equal(scam.status, 200);
  assert.equal(scam.body.verdict, "scam");
  assert.match(scam.body.spokenSummary, /Do not pay or share any OTP/i);
});
