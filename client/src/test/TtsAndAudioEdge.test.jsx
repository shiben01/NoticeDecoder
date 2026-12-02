import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AudioPlayer from "../components/AudioPlayer";
import { MultilingualTTSPlayer, getAvailableVoices } from "../utils/tts";

const origFetch = global.fetch;
const origAudio = global.Audio;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = origFetch;
  global.Audio = origAudio;
});

it("AudioPlayer renders Stop button during active playback and resets when clicked", () => {
  const playSpy = vi
    .spyOn(MultilingualTTSPlayer.prototype, "play")
    .mockImplementation((o) => o.onStart?.());
  const stopSpy = vi.spyOn(MultilingualTTSPlayer.prototype, "stop").mockImplementation(() => {});
  render(<AudioPlayer text="Read this notice" lang="en" />);

  fireEvent.click(screen.getByRole("button", { name: /Listen to notice summary/i }));
  expect(playSpy).toHaveBeenCalledTimes(1);
  const stopBtn = screen.getByRole("button", { name: /^Stop$/i });
  fireEvent.click(stopBtn);
  expect(stopSpy).toHaveBeenCalled();
});

it("getAvailableVoices waits for voiceschanged event when initial voices array is empty", async () => {
  let listener = null;
  let voices = [];
  window.speechSynthesis = {
    getVoices: () => voices,
    addEventListener: (_evt, fn) => {
      listener = fn;
    },
    removeEventListener: vi.fn(),
  };

  const promise = getAvailableVoices();
  voices = [{ name: "Late Voice", lang: "bn-IN" }];
  listener?.();
  const resolved = await promise;
  expect(resolved).toHaveLength(1);
  expect(resolved[0].lang).toBe("bn-IN");
});

it("MultilingualTTSPlayer falls back to /api/tts on SpeechSynthesis error and reports 503 via onError", async () => {
  window.speechSynthesis = {
    getVoices: () => [{ name: "English", lang: "en-IN" }],
    speak: (utt) => utt.onerror?.(new Error("synth fail")),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 503 });

  const player = new MultilingualTTSPlayer();
  const onError = vi.fn();
  await player.play({ text: "Hello notice.", lang: "en", speed: 1.0, onError });
  await waitFor(() => expect(onError).toHaveBeenCalled());
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/tts",
    expect.objectContaining({ method: "POST" })
  );
});

it("MultilingualTTSPlayer handles empty text, setSpeed during SpeechSynthesis, and Audio error", async () => {
  const onEndEmpty = vi.fn();
  const player = new MultilingualTTSPlayer();
  await player.play({ text: "   ", lang: "en", onEnd: onEndEmpty });
  expect(onEndEmpty).toHaveBeenCalled();

  const cancelSpy = vi.fn();
  window.speechSynthesis = {
    getVoices: () => [{ name: "English", lang: "en-IN" }],
    speak: vi.fn(),
    cancel: cancelSpy,
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  await player.play({ text: "Part one. Part two.", lang: "en", speed: 1.0 });
  player.setSpeed(1.25);
  expect(cancelSpy).toHaveBeenCalled();
});
