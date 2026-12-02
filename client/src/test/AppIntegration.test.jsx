import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "../App";
import { MultilingualTTSPlayer } from "../utils/tts";

const TAX_SAMPLES = {
  en: {
    id: "tax",
    title: "Tax Notice (Sec 143/1)",
    sampleText: "INCOME TAX DEPARTMENT NOTICE U/S 143(1)...",
    data: {
      verdict: "action",
      urgency: "Urgent Action Required",
      issuer: "Income Tax Department (India)",
      noticeTitle: "Tax Assessment Mismatch Notice",
      referenceNumber: "DIN-ITD-101",
      noticeType: "Tax Intimation",
      deadline: "2026-12-31",
      amount: "₹3,420",
      redFlags: [],
      simpleSummary: "The Tax Department detected an interest mismatch.",
      qa: [
        {
          question: "1. What triggered this?",
          answer: "Bank interest difference.",
        },
        { question: "2. Do you need to panic?", answer: "No." },
        { question: "3. Financial bottom line?", answer: "₹3,420." },
      ],
      originalClause: "Variance under Sec 143(1).",
      plainMeaning: "Small discrepancy in declared interest.",
      steps: [
        { title: "Verify AIS Statement", detail: "Login to incometax.gov.in" },
        { title: "File Response", detail: "Respond before deadline." },
      ],
      requiredDocuments: [
        {
          documentName: "PAN Card",
          reason: "Verify identity.",
          priority: "Mandatory",
        },
      ],
      scamReporting: null,
      spokenSummary: "Review your tax mismatch notice before the deadline.",
    },
  },
  bn: {
    id: "tax",
    title: "Tax Notice (Sec 143/1)",
    sampleText: "আয়কর দপ্তরের নোটিশ...",
    data: {
      verdict: "action",
      urgency: "Urgent Action Required",
      issuer: "আয়কর দপ্তর (ভারত)",
      noticeTitle: "আয়কর মূল্যায়ন অমিল নোটিশ",
      referenceNumber: "DIN-ITD-101",
      noticeType: "কর নোটিশ",
      deadline: "2026-12-31",
      amount: "₹৩,৪২০",
      redFlags: [],
      simpleSummary: "আয়কর দপ্তর সুদের হিসাবে সামান্য অমিল পেয়েছে।",
      qa: [
        { question: "১. এই নোটিশ কেন এসেছে?", answer: "ব্যাংক সুদের অমিল।" },
        { question: "২. চিন্তার কারণ আছে কি?", answer: "না।" },
        { question: "৩. টাকার অঙ্ক কত?", answer: "₹৩,৪২০।" },
      ],
      originalClause: "Variance under Sec 143(1).",
      plainMeaning: "রিটার্নে সুদের তথ্যে সামান্য পার্থক্য।",
      steps: [{ title: "পোর্টালে যাচাই করুন", detail: "incometax.gov.in দেখুন" }],
      requiredDocuments: [
        {
          documentName: "প্যান কার্ড",
          reason: "পরিচয় যাচাই।",
          priority: "Mandatory",
        },
      ],
      scamReporting: null,
      spokenSummary: "এটি আপনার আয়কর নোটিশ। সময়সীমার আগে যাচাই করুন।",
    },
  },
};

const originalFetch = global.fetch;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = originalFetch;
});

function setupIntegrationMocks() {
  const playSpy = vi
    .spyOn(MultilingualTTSPlayer.prototype, "play")
    .mockImplementation((opts) => opts.onStart?.());
  const stopSpy = vi.spyOn(MultilingualTTSPlayer.prototype, "stop").mockImplementation(() => {});
  global.fetch = vi.fn().mockImplementation((url) => {
    if (url === "/api/samples?lang=en")
      return Promise.resolve({
        ok: true,
        json: async () => ({ samples: [TAX_SAMPLES.en] }),
      });
    if (url === "/api/samples?lang=bn")
      return Promise.resolve({
        ok: true,
        json: async () => ({ samples: [TAX_SAMPLES.bn] }),
      });
    return Promise.resolve({ ok: true, json: async () => ({}) });
  });
  return { playSpy, stopSpy };
}

it("App E2E flow: sample select -> verdict & checklist -> silent language switch -> play on click -> tab reset", async () => {
  const { playSpy, stopSpy } = setupIntegrationMocks();
  render(<App />);

  fireEvent.click(screen.getByRole("button", { name: /Tax Notice \(Sec 143\/1\)/i }));
  expect(await screen.findByText("Tax Assessment Mismatch Notice")).toBeInTheDocument();
  expect(screen.getByText(/0 of 2 Completed/i)).toBeInTheDocument();
  expect(screen.getByText(/Verify AIS Statement/i)).toBeInTheDocument();
  expect(playSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "বাংলা" }));
  expect(await screen.findByText("আয়কর মূল্যায়ন অমিল নোটিশ")).toBeInTheDocument();
  expect(playSpy).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByRole("button", {
      name: /নোটিশের অডিও শুনুন|Listen to notice summary/i,
    })
  );
  expect(playSpy).toHaveBeenCalledTimes(1);
  expect(playSpy.mock.calls[0][0]).toMatchObject({
    lang: "bn",
    text: "এটি আপনার আয়কর নোটিশ। সময়সীমার আগে যাচাই করুন।",
  });

  fireEvent.click(screen.getByRole("tab", { name: /আপলোড/i }));
  await waitFor(() => expect(screen.queryByText("আয়কর মূল্যায়ন অমিল নোটিশ")).not.toBeInTheDocument());
  expect(screen.queryByText(/Verify AIS Statement/i)).not.toBeInTheDocument();
  expect(stopSpy).toHaveBeenCalled();
});
