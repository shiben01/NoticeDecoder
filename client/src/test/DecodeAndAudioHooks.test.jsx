import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { useDecode } from "../hooks/useDecode";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { MultilingualTTSPlayer } from "../utils/tts";

const originalFetch = global.fetch;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = originalFetch;
});

function renderDecodeHarness() {
  return renderHook(() => {
    const noticeInput = useNoticeInput({ initialMode: "paste" });
    const decode = useDecode({ lang: "en", targetLang: "auto", noticeInput });
    return { noticeInput, decode };
  });
}

it("useDecode validates empty input and decodes pasted notice successfully", async () => {
  global.fetch = vi.fn().mockResolvedValueOnce({
    ok: true,
    headers: { get: () => "application/json" },
    json: async () => ({
      verdict: "action",
      urgency: "Urgent Action Required",
      noticeTitle: "Income Tax Demand",
      referenceNumber: "REF-99",
      simpleSummary: "Check AIS portal.",
    }),
  });
  const { result } = renderDecodeHarness();

  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/enter notice text/i);

  act(() => {
    result.current.noticeInput.setText("Tax Demand Sec 143");
  });
  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.decode.resultData?.noticeTitle).toBe("Income Tax Demand");
});

it("useDecode maps 504 timeout, Android Drive NotReadableError, and network failures", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      status: 504,
      headers: { get: () => "application/json" },
      json: async () => ({}),
    })
    .mockRejectedValueOnce(
      Object.assign(new Error("NotReadableError: file changed"), {
        name: "NotReadableError",
      })
    )
    .mockRejectedValueOnce(new TypeError("Failed to fetch"));
  global.fetch = fetchMock;

  const { result } = renderDecodeHarness();
  act(() => {
    result.current.noticeInput.setText("Sample notice text");
  });

  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/timed out/i);

  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/Google Drive blocked direct file access/i);

  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/Could not connect to the analysis server/i);
});

it("useDecode aborts older in-flight decode when a second request begins", async () => {
  const signals = [];
  let resolveSecond;
  global.fetch = vi.fn().mockImplementation((_url, init) => {
    signals.push(init.signal);
    if (signals.length === 1) return new Promise(() => {});
    return new Promise((r) => {
      resolveSecond = r;
    });
  });

  const { result } = renderDecodeHarness();
  act(() => {
    result.current.noticeInput.setText("First notice");
  });
  act(() => {
    result.current.decode.handleDecode();
  });
  expect(signals[0].aborted).toBe(false);

  act(() => {
    result.current.noticeInput.setText("Second notice");
  });
  let secondPromise;
  act(() => {
    secondPromise = result.current.decode.handleDecode();
  });
  expect(signals[0].aborted).toBe(true);

  await act(async () => {
    resolveSecond({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ verdict: "genuine", noticeTitle: "Latest Notice" }),
    });
    await secondPromise;
  });
  expect(result.current.decode.resultData?.noticeTitle).toBe("Latest Notice");
});

it("useAudioPlayer starts idle, toggles, cycles speed, and silences cleanly on lang switch", () => {
  vi.spyOn(MultilingualTTSPlayer.prototype, "play").mockImplementation((opts) => opts.onStart?.());
  const stopSpy = vi.spyOn(MultilingualTTSPlayer.prototype, "stop").mockImplementation(() => {});

  const { result, rerender } = renderHook(({ text, lang }) => useAudioPlayer({ text, lang }), {
    initialProps: { text: "Test notice", lang: "en" },
  });
  expect(result.current.isPlaying).toBe(false);
  expect(result.current.speed).toBe(1.0);

  act(() => result.current.toggle());
  expect(result.current.isPlaying).toBe(true);
  act(() => result.current.cycleSpeed());
  expect(result.current.speed).toBe(1.25);

  rerender({ text: "বাংলা নোটিশ", lang: "bn" });
  expect(stopSpy).toHaveBeenCalled();
  expect(result.current.isPlaying).toBe(false);
  expect(result.current.speed).toBe(1.25);
});
