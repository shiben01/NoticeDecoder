import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  fetchLocalizedSamples,
  requestNoticeDecode,
  requestNoticeTranslation,
  requestTtsAudioBlob,
} from "../services/api.js";
import RequiredDocumentsCard from "../components/RequiredDocumentsCard.jsx";
import ScamReportingCard from "../components/ScamReportingCard.jsx";
import ResultView from "../components/ResultView.jsx";
import { TRANSLATIONS } from "../translations.js";
import { VERDICT_SAMPLES } from "./fixtures/verdictSamples.js";

describe("api service client", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("submits multipart FormData for files and JSON for text decode", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;
    const f = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "doc.pdf", {
      type: "application/pdf",
    });
    await requestNoticeDecode({ file: f, lang: "bn" });
    expect(mockFetch.mock.calls[0][1].body).toBeInstanceOf(FormData);

    await requestNoticeDecode({ text: "Sample text", lang: "hi" });
    expect(mockFetch.mock.calls[1][1].headers["Content-Type"]).toBe("application/json");
  });

  it("handles translation, samples, and TTS HTTP failures cleanly", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({ ok: false });
    expect(await requestNoticeTranslation({ noticeData: {}, targetLang: "hi" })).toBeNull();

    global.fetch = vi.fn().mockResolvedValueOnce({ ok: false });
    expect(await fetchLocalizedSamples("bn")).toEqual([]);

    global.fetch = vi.fn().mockRejectedValueOnce(new Error("offline"));
    expect(await fetchLocalizedSamples("en")).toEqual([]);

    global.fetch = vi.fn().mockResolvedValueOnce({ ok: false, status: 429 });
    await expect(requestTtsAudioBlob({ text: "hi", lang: "en" })).rejects.toThrow();

    global.fetch = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(requestTtsAudioBlob({ text: "hi", lang: "en" })).rejects.toThrow("status 500");

    const blob = new Blob(["audio"], { type: "audio/mpeg" });
    global.fetch = vi.fn().mockResolvedValueOnce({ ok: true, blob: async () => blob });
    expect(await requestTtsAudioBlob({ text: "hello", lang: "en" })).toBe(blob);
  });
});

describe("RequiredDocumentsCard & ScamReportingCard branches", () => {
  it("handles legacy strings, documentsNeeded fallback, empty lists, and checkbox toggles", () => {
    const empty = render(<RequiredDocumentsCard t={TRANSLATIONS.en} />);
    expect(empty.container.firstChild).toBeNull();

    const { rerender } = render(
      <RequiredDocumentsCard
        t={TRANSLATIONS.en}
        documents={["Aadhaar Card", { name: "PAN Card", detail: "ID verification" }]}
      />
    );
    expect(screen.getByText(/0 \/ 2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Aadhaar Card/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /PAN Card/i }));
    expect(screen.getByText(/2 \/ 2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Aadhaar Card/i }));

    rerender(
      <RequiredDocumentsCard t={TRANSLATIONS.bn} documentsNeeded={["Tax Receipt", "Voter ID"]} />
    );
    expect(screen.getByText("Tax Receipt")).toBeInTheDocument();
  });

  it("renders ScamReportingCard without optional fields using safe defaults", () => {
    const { container } = render(
      <ScamReportingCard
        scamReporting={{
          isScam: true,
          helplineName: "Cyber Helpline",
          helplineNumber: "1930",
          portalName: "Cyber Portal",
          portalUrl: "https://cybercrime.gov.in",
          reportingSteps: [],
        }}
        lang="hi"
        t={TRANSLATIONS.hi}
      />
    );
    expect(container.querySelector('a[href="tel:1930"]')).toBeInTheDocument();
    expect(container.querySelector('a[href="https://cybercrime.gov.in"]')).toBeInTheDocument();
  });
});

it("uses fallback scamReporting and copies summary when navigator.share rejects", async () => {
  const scam = {
    ...VERDICT_SAMPLES.scam,
    scamReporting: null,
    deadline: "2026-12-31",
    daysRemaining: 5,
  };
  Object.defineProperty(navigator, "share", {
    value: vi.fn().mockRejectedValue(new Error("cancelled")),
    configurable: true,
  });
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

  render(
    <ResultView
      data={scam}
      lang="en"
      isSample={false}
      onDecodeAnother={vi.fn()}
      onVerifyCheck={vi.fn()}
      t={TRANSLATIONS.en}
    />
  );
  expect(screen.getAllByText(/1930/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: /Share Summary/i }));
  await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
});

it("renders informational and action_recommended variants properly", () => {
  const genuine = { ...VERDICT_SAMPLES.genuine, deadline: null, urgency: "Action Recommended" };
  const { rerender } = render(
    <ResultView
      data={genuine}
      lang="en"
      isSample
      onDecodeAnother={vi.fn()}
      onVerifyCheck={vi.fn()}
      t={TRANSLATIONS.en}
    />
  );
  expect(screen.getByText(/No Action Needed/i)).toBeInTheDocument();
  rerender(
    <ResultView
      data={{
        ...genuine,
        verdict: "action",
        urgency: "Action Recommended",
        deadline: "2026-12-20",
      }}
      lang="en"
      isSample={false}
      onDecodeAnother={vi.fn()}
      onVerifyCheck={vi.fn()}
      t={TRANSLATIONS.en}
    />
  );
  expect(screen.getByText(/Action Recommended/i)).toBeInTheDocument();
});
