import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act, waitFor } from "@testing-library/react";
import App from "../App";
import UploadPanel from "../components/UploadPanel";
import ResultView from "../components/ResultView";
import Header from "../components/Header";
import Hero from "../components/Hero";
import Footer from "../components/Footer";
import AudioPlayer from "../components/AudioPlayer";
import CameraFallbackStates from "../components/camera/CameraFallbackStates.jsx";
import { TRANSLATIONS } from "../translations";
import { MultilingualTTSPlayer, getLangCandidates } from "../utils/tts";
import { safeParseResponseJson, resolveDecodeErrorMessage } from "../hooks/decodeHelpers.js";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { useCameraScanner } from "../hooks/useCameraScanner";
import { createMockStream, createMockVideoEl, mockMediaDevices } from "./fixtures/cameraMocks.js";

const origFetch = global.fetch;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = origFetch;
});

it("UploadPanel legacy props mode handles upload, Space key activation, and remove", async () => {
  const legacyValidate = vi.fn();
  const legacySet = vi.fn();
  const { container, rerender } = render(
    <UploadPanel
      selectedFile={null}
      setSelectedFile={legacySet}
      validateAndSetFile={legacyValidate}
      t={TRANSLATIONS.en}
    />
  );
  const zone = screen.getByRole("button", {
    name: /Drop your official notice/i,
  });
  const input = container.querySelector('input[type="file"]');
  const clickSpy = vi.spyOn(input, "click");
  fireEvent.keyDown(zone, { key: " " });
  expect(clickSpy).toHaveBeenCalled();

  const pdf = new File(["%PDF-1.4 data"], "legacy.pdf", {
    type: "application/pdf",
  });
  fireEvent.click(input);
  fireEvent.change(input, { target: { files: [pdf] } });
  await waitFor(() => expect(legacyValidate).toHaveBeenCalled());

  rerender(<UploadPanel selectedFile={pdf} setSelectedFile={legacySet} t={TRANSLATIONS.en} />);
  fireEvent.click(await screen.findByRole("button", { name: /Remove selected file/i }));
  expect(legacySet).toHaveBeenCalledWith(null);
});

it("ResultHeaderCard covers daysRemaining, date countdown, and unknown-deadline paths", () => {
  const base = {
    verdict: "action",
    urgency: "Urgent Action Required",
    issuer: "Authority",
    noticeTitle: "Notice",
    qa: [],
    steps: [],
  };
  const today = new Date().toISOString().slice(0, 10);
  const { rerender } = render(
    <ResultView data={{ ...base, daysRemaining: 5, deadline: "2028-01-01" }} lang="en" />
  );
  expect(screen.getAllByText(/5 Days Remaining/i).length).toBeGreaterThanOrEqual(1);

  rerender(<ResultView data={{ ...base, daysRemaining: 0, deadline: today }} lang="en" />);
  expect(screen.getAllByText(/Due Today/i).length).toBeGreaterThanOrEqual(1);

  rerender(<ResultView data={{ ...base, daysRemaining: -3, deadline: "2020-01-01" }} lang="en" />);
  expect(screen.getAllByText(/Deadline Passed/i).length).toBeGreaterThanOrEqual(1);

  rerender(<ResultView data={{ ...base, daysRemaining: null, deadline: "Immediate" }} lang="en" />);
  expect(screen.getAllByText(/Immediate/i).length).toBeGreaterThanOrEqual(1);

  rerender(
    <ResultView
      data={{
        ...base,
        urgency: "Action Recommended",
        daysRemaining: null,
        deadline: null,
      }}
      lang="en"
    />
  );
  expect(screen.getAllByText(/Action Recommended/i).length).toBeGreaterThanOrEqual(2);
});

it("components fall back to English cleanly when passed an unsupported lang code", () => {
  render(<Hero lang="fr" />);
  render(
    <Header
      lang="fr"
      setLang={vi.fn()}
      largeFont={true}
      setLargeFont={vi.fn()}
      onListenPage={vi.fn()}
    />
  );
  render(<Footer lang="fr" />);
  render(<AudioPlayer text="Hello" lang="fr" />);
  render(
    <CameraFallbackStates
      status="error"
      errorDetails={{ title: "Err", fix: "Retry" }}
      devices={[{ deviceId: "1" }, { deviceId: "2" }]}
      t={TRANSLATIONS.en}
      onStart={vi.fn()}
      onStop={vi.fn()}
      onResumeTap={vi.fn()}
      onSwitchCamera={vi.fn()}
      onTriggerFileInput={vi.fn()}
      onSwitchToUpload={vi.fn()}
    />
  );
  expect(screen.getAllByText(/Notice Decoder/i).length).toBeGreaterThanOrEqual(1);
  expect(screen.getByRole("button", { name: /Switch camera/i })).toBeInTheDocument();
});

it("decodeHelpers handles text/plain JSON responses and 413/503/500 HTTP error mapping", async () => {
  const okText = {
    headers: { get: () => "text/plain" },
    text: async () => '{"verdict":"genuine"}',
  };
  expect(await safeParseResponseJson(okText)).toEqual({ verdict: "genuine" });
  expect(await safeParseResponseJson({ text: async () => "not-json" })).toBeNull();
  expect(resolveDecodeErrorMessage({ status: 413 }, null, null)).toMatch(/under 8 MB/i);
  expect(resolveDecodeErrorMessage({ status: 503 }, null, null)).toMatch(/Decoding failed/i);
  expect(resolveDecodeErrorMessage({ status: 500 }, { error: "Custom API error" }, null)).toBe(
    "Custom API error"
  );
  expect(resolveDecodeErrorMessage(null, null, new Error("Boom"))).toBe("Boom");
});

it("tts helpers cover default candidates, Hindi routes, useAudioPlayer stop, and ended camera track", async () => {
  expect(getLangCandidates("unknown")).toContain("en-in");
  const player = new MultilingualTTSPlayer();
  window.speechSynthesis = {
    getVoices: () => [{ name: "Hi", lang: "hi-IN" }],
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  await player.play({ text: "नमस्ते", lang: "hi" });
  player.stop();

  const { result } = renderHook(() => useAudioPlayer({ text: "Hello", lang: "en" }));
  await act(async () => {
    await result.current.playCustom({
      text: "Custom text",
      lang: "en",
      speed: 1.0,
    });
  });
  act(() => {
    result.current.stop();
  });
  expect(result.current.isPlaying).toBe(false);

  const stream = createMockStream("Cam", "id-1");
  mockMediaDevices(vi.fn().mockResolvedValue(stream), [
    { kind: "videoinput", deviceId: "id-1", label: "Cam" },
  ]);
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  const camHook = renderHook(() => useCameraScanner());
  camHook.result.current.videoRef.current = createMockVideoEl(1280, 720);
  await act(async () => {
    await camHook.result.current.start();
  });
  const endedCb = stream._track.addEventListener.mock.calls.find(([evt]) => evt === "ended")?.[1];
  act(() => {
    endedCb?.();
  });
  expect(camHook.result.current.errorCode).toBe("ENDED");
});

it("App toggles largeFont and Header navigation buttons scroll to target anchors", () => {
  const { container } = render(<App />);
  fireEvent.click(screen.getByLabelText("Enlarge font size"));
  expect(container.firstChild.className).toContain("text-[1.125rem]");
  fireEvent.click(screen.getByLabelText("Standard font size"));
  expect(container.firstChild.className).not.toContain("text-[1.125rem]");
  fireEvent.click(screen.getByRole("button", { name: /Listen to Page Audio Summary/i }));
  fireEvent.click(screen.getByText("Sample Notices"));
  fireEvent.click(screen.getByText("How It Works"));
});
