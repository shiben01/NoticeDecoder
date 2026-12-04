import React from "react";
import { it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, renderHook, act } from "@testing-library/react";
import { getCameraErrorDetails } from "../components/camera/cameraErrors.js";
import { VerdictBadge } from "../components/result/ResultHeaderBadges.jsx";
import { ResultTopBar } from "../components/result/ResultChrome.jsx";
import {
  fetchLocalizedSamples,
  requestNoticeDecode,
  requestTtsAudioBlob,
} from "../services/api.js";
import { useNoticeAppController } from "../hooks/useNoticeAppController.js";
import { TRANSLATIONS } from "../translations.js";

afterEach(() => vi.restoreAllMocks());

it("covers getCameraErrorDetails fallback entries and VerdictBadge null path", () => {
  expect(getCameraErrorDetails(null, {}).title).toBe("Camera unavailable.");
  expect(getCameraErrorDetails("ENDED", {}).fix).toContain("disconnected");
  expect(getCameraErrorDetails("NO_FRAMES", TRANSLATIONS.en).title.length).toBeGreaterThan(0);

  const { container } = render(<VerdictBadge t={TRANSLATIONS.en} />);
  expect(container.firstChild).toBeNull();

  const bar = render(
    <ResultTopBar isScam={false} isSampleResult modelName="m" onShare={vi.fn()} t={{}} />
  );
  expect(bar.getByText(/Example notice/)).toBeInTheDocument();
});

it("covers api defaults when optional text or samples fields are absent", async () => {
  global.fetch = vi
    .fn()
    .mockResolvedValueOnce({ ok: true })
    .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    .mockResolvedValueOnce({ ok: true, blob: async () => new Blob(["a"]) });

  await requestNoticeDecode({ lang: "en" });
  expect(JSON.parse(global.fetch.mock.calls[0][1].body).text).toBe("");
  expect(await fetchLocalizedSamples("en")).toEqual([]);
  await requestTtsAudioBlob({ lang: "en" });
  expect(JSON.parse(global.fetch.mock.calls[2][1].body).text).toBe("");
});

it("handles useNoticeAppController sample playback, meta+Enter, and target language", async () => {
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      cancel: vi.fn(),
      getVoices: () => [{ lang: "en-IN", name: "Mock" }],
      speak: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
    configurable: true,
  });
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      samples: [
        {
          id: "tax",
          sampleText: "Tax notice text",
          data: { verdict: "action", simpleSummary: "Pay tax", spokenSummary: "Spoken tax" },
        },
      ],
    }),
  });
  const { result } = renderHook(() => useNoticeAppController());
  await act(async () => {
    await result.current.decode.handleSelectSample("tax");
  });
  act(() => {
    result.current.handleSetLang("bn");
  });
  expect(document.documentElement.lang).toBe("bn");
  act(() => {
    result.current.setTargetLang("hi");
    result.current.setLargeFont(true);
    result.current.handleListenPage();
  });
  fireEvent.keyDown(window, { key: "Enter", metaKey: true });
  expect(result.current.largeFont).toBe(true);
});
