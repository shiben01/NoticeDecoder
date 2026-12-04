import React from "react";
import { it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MultilingualTTSPlayer } from "../utils/tts.js";
import { getAvailableVoices, getDefaultBcp47, splitSentences } from "../utils/ttsVoices.js";
import { runCameraStartFlow } from "../hooks/cameraStartFlow.js";
import RequiredDocumentsCard from "../components/RequiredDocumentsCard.jsx";
import UploadFilePreview from "../components/upload/UploadFilePreview.jsx";
import { TRANSLATIONS } from "../translations.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("covers ttsVoices locale helpers and async voiceschanged timeout fallback", async () => {
  expect(splitSentences("")).toEqual([]);
  expect(getDefaultBcp47("bn")).toBe("bn-IN");
  expect(getDefaultBcp47("hi")).toBe("hi-IN");
  expect(getDefaultBcp47("en")).toBe("en-IN");

  vi.useFakeTimers();
  const listeners = {};
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      getVoices: () => [],
      addEventListener: (ev, fn) => {
        listeners[ev] = fn;
      },
      removeEventListener: vi.fn(),
    },
    configurable: true,
  });
  const pending = getAvailableVoices();
  vi.advanceTimersByTime(1600);
  expect(await pending).toEqual([]);
});

it("handles TTS audio mode playback errors, speed updates, and stop cleanup", async () => {
  const onStart = vi.fn();
  const onEnd = vi.fn();
  const onError = vi.fn();
  const fakeAudio = {
    playbackRate: 1,
    currentTime: 5,
    src: "blob:tts",
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
  };
  vi.stubGlobal("Audio", function MockAudio() {
    return fakeAudio;
  });
  URL.createObjectURL = vi.fn(() => "blob:tts");
  URL.revokeObjectURL = vi.fn();
  global.fetch = vi
    .fn()
    .mockResolvedValue({ ok: true, blob: async () => new Blob(["mp3"], { type: "audio/mpeg" }) });

  const player = new MultilingualTTSPlayer();
  player.callbacks = { onStart, onEnd, onError };
  await player.playWithBackendAudio("Test notice summary", "bn");
  fakeAudio.onplay();
  player.setSpeed(1.25);
  expect(fakeAudio.playbackRate).toBe(1.25);
  fakeAudio.onended();
  fakeAudio.onerror(new Error("decode err"));
  expect(onStart).toHaveBeenCalled();
  expect(onEnd).toHaveBeenCalled();
  expect(onError).toHaveBeenCalled();
  player.stop();
  expect(fakeAudio.pause).toHaveBeenCalled();
});

it("handles cameraStartFlow missing video, ended track, and NO_FRAMES retry fallback", async () => {
  const track = {
    label: "Cam 1",
    kind: "videoinput",
    stop: vi.fn(),
    addEventListener: vi.fn((ev, cb) => {
      if (ev === "ended") track.onEnded = cb;
    }),
    getSettings: () => ({ deviceId: "cam-1" }),
  };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  Object.defineProperty(navigator, "mediaDevices", {
    value: {
      getUserMedia: vi.fn().mockResolvedValue(stream),
      enumerateDevices: vi.fn().mockResolvedValue([
        { deviceId: "cam-1", kind: "videoinput", label: "Primary" },
        { deviceId: "cam-2", kind: "videoinput", label: "Rear Wide" },
      ]),
    },
    configurable: true,
  });
  const refs = {
    reqRef: { current: 0 },
    streamRef: { current: null },
    videoRef: { current: null },
    triedNextRef: { current: false },
    startRef: { current: vi.fn() },
  };
  const actions = {
    releaseStream: vi.fn(),
    setStatus: vi.fn(),
    setErrorCode: vi.fn(),
    setDevices: vi.fn(),
    setActiveLabel: vi.fn(),
    setResolution: vi.fn(),
  };

  await runCameraStartFlow("cam-1", refs, actions);
  expect(actions.setErrorCode).toHaveBeenCalledWith("UNKNOWN");
  refs.streamRef.current = stream;
  track.onEnded();
  expect(actions.setErrorCode).toHaveBeenCalledWith("ENDED");
});

it("renders RequiredDocumentsCard localized mandatory and optional priorities cleanly", () => {
  const { rerender } = render(
    <RequiredDocumentsCard
      lang="bn"
      documents={[
        { documentName: "প্যান কার্ড", reason: "পরিচয়", priority: "বাধ্যতামূলক" },
        { documentName: "आधार", reason: "", priority: "अनिवार्य" },
        { documentName: "Voter ID", reason: "", priority: "If Applicable" },
      ]}
    />
  );
  expect(screen.getByText("প্যান কার্ড")).toBeInTheDocument();
  expect(screen.getByText("Voter ID")).toBeInTheDocument();
  rerender(<RequiredDocumentsCard lang="xx" documents={[{}]} />);
  expect(screen.getByText("Required Document")).toBeInTheDocument();
});

it("handles TTS empty speech, multi-chunk speech errors, watchdog, and file preview variants", () => {
  vi.useFakeTimers();
  const onEnd = vi.fn();
  const onError = vi.fn();
  const pause = vi.fn();
  const resume = vi.fn();
  Object.defineProperty(window, "speechSynthesis", {
    value: { speaking: true, speak: vi.fn(), cancel: vi.fn(), pause, resume },
    configurable: true,
  });
  vi.stubGlobal("SpeechSynthesisUtterance", function MockU(txt) {
    this.text = txt;
  });

  const player = new MultilingualTTSPlayer();
  player.callbacks = { onStart: vi.fn(), onEnd, onError };
  player.playWithSpeechSynthesis("", "en", null);
  expect(onEnd).toHaveBeenCalled();

  player.chunks = ["First sentence.", "Second sentence."];
  player.chunkIndex = 1;
  player.isCancelled = false;
  player.speakNextChunk(null, "en");
  player.activeUtterance.onerror(new Error("chunk fail"));
  expect(onError).toHaveBeenCalled();

  player.startChromeWatchdog();
  vi.advanceTimersByTime(15000);
  expect(pause).toHaveBeenCalled();
  expect(resume).toHaveBeenCalled();
  player.stop();

  const imgFile = new File(["img"], "photo.png", { type: "image/png" });
  render(
    <UploadFilePreview
      file={imgFile}
      previewUrl="blob:preview"
      isPdf={false}
      isImage
      t={TRANSLATIONS.en}
      onRemove={vi.fn()}
      onChooseDifferent={vi.fn()}
    />
  );
  expect(screen.getByAltText("photo.png")).toBeInTheDocument();
});

function setupNoFramesFlow() {
  const track = {
    label: "Primary",
    kind: "videoinput",
    stop: vi.fn(),
    addEventListener: vi.fn(),
    getSettings: () => ({ deviceId: "cam-1" }),
  };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  Object.defineProperty(navigator, "mediaDevices", {
    value: {
      getUserMedia: vi.fn().mockResolvedValue(stream),
      enumerateDevices: vi.fn().mockResolvedValue([
        { deviceId: "cam-1", kind: "videoinput", label: "Primary" },
        { deviceId: "cam-2", kind: "videoinput", label: "Rear Secondary" },
      ]),
    },
    configurable: true,
  });
  const video = {
    readyState: 0,
    videoWidth: 0,
    videoHeight: 0,
    play: vi.fn().mockResolvedValue(undefined),
    setAttribute: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const startRef = vi.fn();
  const refs = {
    reqRef: { current: 0 },
    streamRef: { current: null },
    videoRef: { current: video },
    triedNextRef: { current: false },
    startRef: { current: startRef },
  };
  const actions = {
    releaseStream: vi.fn(),
    setStatus: vi.fn(),
    setErrorCode: vi.fn(),
    setDevices: vi.fn(),
    setActiveLabel: vi.fn(),
    setResolution: vi.fn(),
  };
  return { startRef, refs, actions };
}

it("handles cameraStartFlow switching to secondary camera and failing with NO_FRAMES", async () => {
  const { startRef, refs, actions } = setupNoFramesFlow();
  vi.useFakeTimers();
  const p = runCameraStartFlow("cam-1", refs, actions);
  await vi.runAllTimersAsync();
  await p;
  expect(startRef).toHaveBeenCalledWith("cam-2");

  refs.triedNextRef.current = true;
  const p2 = runCameraStartFlow("cam-2", refs, actions);
  await vi.runAllTimersAsync();
  await p2;
  expect(actions.setErrorCode).toHaveBeenCalledWith("NO_FRAMES");
});
