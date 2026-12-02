import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { detectDocumentBoundary, checkDocumentStability } from "../utils/documentDetector";
import {
  calculateDeadlineInfo,
  buildDeadlineIcsContent,
  downloadDeadlineCalendar,
} from "../utils/calendarUtils";
import {
  MultilingualTTSPlayer,
  splitSentences,
  getLangCandidates,
  getAvailableVoices,
  findBestVoice,
} from "../utils/tts";

function inBox(x, y, [minX, maxX, minY, maxY]) {
  return x >= minX && x <= maxX && y >= minY && y <= maxY;
}

function paperPixelValue(x, y) {
  if (!inBox(x, y, [40, 200, 28, 152])) return 15;
  if (!inBox(x, y, [42, 198, 30, 150])) return 245;
  const isText = inBox(x, y, [52, 188, 42, 138]) && y % 8 < 2 && x % 4 < 2;
  return isText ? 40 : 225;
}

function createSyntheticFrame(pattern) {
  const width = 240;
  const height = 180;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const val =
        pattern === "empty"
          ? 45
          : pattern === "noise"
            ? (x + y) % 2 === 0
              ? 220
              : 10
            : pattern === "paper"
              ? paperPixelValue(x, y)
              : 20;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  return data;
}

const originalFetch = global.fetch;
const originalAudio = global.Audio;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = originalFetch;
  global.Audio = originalAudio;
});

it("detects rectangular paper document and rejects not-ready, empty, and noisy frames", () => {
  const video = { readyState: 4, videoWidth: 1280, videoHeight: 720 };
  expect(detectDocumentBoundary({}, {}, { readyState: 0, videoWidth: 0 }).reason).toBe(
    "video_not_ready"
  );

  const run = (p) =>
    detectDocumentBoundary(
      { width: 0, height: 0 },
      {
        drawImage: vi.fn(),
        getImageData: () => ({ data: createSyntheticFrame(p) }),
      },
      video
    );
  expect(run("empty")).toMatchObject({
    detected: false,
    reason: "low_texture",
  });
  expect(run("noise").detected).toBe(false);

  const paperRes = run("paper");
  expect(paperRes).toMatchObject({ detected: true, reason: "document_locked" });
  expect(paperRes.confidence).toBeGreaterThan(0.5);

  expect(checkDocumentStability([]).isSteady).toBe(false);
  expect(
    checkDocumentStability([{ detected: true, bounds: { x: 1, y: 1, width: 10, height: 10 } }])
      .isSteady
  ).toBe(false);
});

it("calculates deadline info across future, past, today, immediate, and invalid values", () => {
  const future = new Date(Date.now() + 4 * 86400 * 1000).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  expect(calculateDeadlineInfo({ deadline: future, lang: "en" }).days).toBeGreaterThanOrEqual(3);
  expect(calculateDeadlineInfo({ deadline: "2020-01-10", lang: "hi" }).isPassed).toBe(true);
  expect(calculateDeadlineInfo({ deadline: today, lang: "bn" }).isToday).toBe(true);
  expect(calculateDeadlineInfo({ deadline: "Immediate", lang: "en" }).isUrgent).toBe(true);
  expect(calculateDeadlineInfo({ deadline: "invalid-text", lang: "en" }).days).toBeNull();
  expect(calculateDeadlineInfo({ deadline: future, isNoAction: true })).toBeNull();
});

it("generates RFC 5545 .ics calendar file and triggers anchor download", () => {
  const ics = buildDeadlineIcsContent("2026-12-31", "Income Tax Notice", 12345);
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain("UID:12345@noticedecoder.org");
  expect(ics).toContain("SUMMARY:Deadline: Income Tax Notice");
  expect(ics).toContain("TRIGGER:-P1D");

  const clickSpy = vi.fn();
  const createEl = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag) => {
    const el = createEl(tag);
    if (tag === "a") el.click = clickSpy;
    return el;
  });
  downloadDeadlineCalendar("2026-12-31", "Income Tax Notice");
  expect(clickSpy).toHaveBeenCalledTimes(1);
});

it("MultilingualTTSPlayer speaks chunks via SpeechSynthesis when matching voice exists", async () => {
  expect(splitSentences("Hello. World! কী খবর?")).toHaveLength(3);
  expect(getLangCandidates("bn")).toContain("bn-in");
  expect(getLangCandidates("hi")).toContain("hi-in");
  expect(getLangCandidates("en")).toContain("en-in");

  const speakMock = vi.fn((utt) => setTimeout(() => utt.onend?.(), 5));
  window.speechSynthesis = {
    getVoices: () => [{ name: "English IN", lang: "en-IN" }],
    speak: speakMock,
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const player = new MultilingualTTSPlayer();
  const onStart = vi.fn();
  const onEnd = vi.fn();
  await player.play({
    text: "Sentence one. Sentence two.",
    lang: "en",
    speed: 1.0,
    onStart,
    onEnd,
  });
  expect(onStart).toHaveBeenCalled();
  await waitFor(() => expect(onEnd).toHaveBeenCalled());
  expect(speakMock).toHaveBeenCalledTimes(2);
  expect(findBestVoice([], "bn")).toBeNull();
  expect(Array.isArray(await getAvailableVoices())).toBe(true);
});

it("MultilingualTTSPlayer falls back to /api/tts HTMLAudio, sets speed, and stops", async () => {
  const cancelMock = vi.fn();
  window.speechSynthesis = {
    getVoices: () => [],
    speak: vi.fn(),
    cancel: cancelMock,
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    blob: async () => new Blob(["mp3"], { type: "audio/mpeg" }),
  });
  const playMock = vi.fn().mockImplementation(function () {
    this.onplay?.();
    return Promise.resolve();
  });
  const pauseMock = vi.fn();
  global.Audio = function MockAudio() {
    return { play: playMock, pause: pauseMock, playbackRate: 1, src: "" };
  };

  const player = new MultilingualTTSPlayer();
  await player.play({ text: "বাংলা অডিও", lang: "bn", speed: 1.25 });
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/tts",
    expect.objectContaining({ method: "POST" })
  );
  expect(playMock).toHaveBeenCalledTimes(1);

  player.setSpeed(1.5);
  expect(player.audioElement.playbackRate).toBe(1.5);
  player.stop();
  expect(pauseMock).toHaveBeenCalled();
  expect(cancelMock).toHaveBeenCalled();
});
