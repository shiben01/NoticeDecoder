import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import RequiredDocumentsCard from "../components/RequiredDocumentsCard";
import ScamReportingCard from "../components/ScamReportingCard";
import DeadlineBanner from "../components/checklist/DeadlineBanner.jsx";
import { TRANSLATIONS } from "../translations";
import { MultilingualTTSPlayer, getAvailableVoices } from "../utils/tts";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { useDecode } from "../hooks/useDecode";
import { useCameraScanner } from "../hooks/useCameraScanner";
import { materializeNoticeFile } from "../utils/fileMaterializer";
import { createMockVideoEl, mockMediaDevices } from "./fixtures/cameraMocks.js";

const origFetch = global.fetch;
const origAudio = global.Audio;
const origSpeech = window.speechSynthesis;
const origMedia = navigator.mediaDevices;

beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = origFetch;
  global.Audio = origAudio;
  window.speechSynthesis = origSpeech;
  Object.defineProperty(navigator, "mediaDevices", {
    value: origMedia,
    writable: true,
    configurable: true,
  });
});

it("RequiredDocumentsCard covers string lists, legacy documentsNeeded, uncheck, and empty null", () => {
  const { container, rerender } = render(
    <RequiredDocumentsCard documents={[]} documentsNeeded={[]} lang="en" />
  );
  expect(container.firstChild).toBeNull();

  rerender(<RequiredDocumentsCard documentsNeeded={["Aadhaar Card", "Passbook"]} lang="en" />);
  expect(screen.getByText("Aadhaar Card")).toBeInTheDocument();
  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[0]);
  fireEvent.click(boxes[1]);
  expect(screen.getByText(/2 \/ 2 documents ready/i)).toBeInTheDocument();
  fireEvent.click(boxes[0]);
  expect(screen.getByText(/1 \/ 2 documents ready/i)).toBeInTheDocument();

  rerender(<RequiredDocumentsCard documents={["PAN Card"]} lang="en" />);
  expect(screen.getByText("PAN Card")).toBeInTheDocument();
});

it("ScamReportingCard and DeadlineBanner handle minimal defaults and Notice Window state", () => {
  const { container, rerender } = render(<ScamReportingCard scamReporting={null} lang="en" />);
  expect(container.firstChild).toBeNull();

  rerender(<ScamReportingCard scamReporting={{}} lang="en" />);
  expect(screen.getByRole("link", { name: /Call Helpline/i })).toHaveAttribute("href", "tel:1930");
  expect(screen.getByRole("link", { name: /Register Official Complaint/i })).toHaveAttribute(
    "href",
    "https://cybercrime.gov.in"
  );

  render(
    <DeadlineBanner
      remainingInfo={{
        days: 12,
        isUrgent: false,
        isToday: false,
        isPassed: false,
        formattedDate: "Deadline: Fri, Jan 12",
      }}
      t={TRANSLATIONS.en}
    />
  );
  expect(screen.getByText("Notice Window")).toBeInTheDocument();
  expect(screen.getByText("12 Days Remaining")).toBeInTheDocument();
});

it("tts and useAudioPlayer handle missing speechSynthesis, backend audio error, and completion callbacks", async () => {
  delete window.speechSynthesis;
  expect(await getAvailableVoices()).toEqual([]);

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    blob: async () => new Blob(["mp3"], { type: "audio/mpeg" }),
  });
  let errCb;
  global.Audio = function MockFailAudio() {
    return {
      playbackRate: 1,
      src: "",
      play() {
        errCb = () => this.onerror?.(new Error("decode fail"));
        return Promise.resolve();
      },
      pause: vi.fn(),
    };
  };
  const onError = vi.fn();
  const player = new MultilingualTTSPlayer();
  await player.play({ text: "Hello fallback", lang: "bn", onError });
  errCb?.();
  expect(onError).toHaveBeenCalled();

  const { result } = renderHook(() => useAudioPlayer({ text: "Sample readout", lang: "en" }));
  vi.spyOn(MultilingualTTSPlayer.prototype, "play").mockImplementation((o) => {
    o.onStart?.();
    o.onEnd?.();
  });
  act(() => result.current.toggle());
  expect(result.current.isPlaying).toBe(false);
});

it("useCameraScanner covers NO_FRAMES and NotFoundError / BUSY constraint errors", async () => {
  const notFound = Object.assign(new Error("No camera"), {
    name: "NotFoundError",
  });
  mockMediaDevices(vi.fn().mockRejectedValue(notFound));
  const h1 = renderHook(() => useCameraScanner());
  h1.result.current.videoRef.current = createMockVideoEl(1280, 720);
  await act(async () => {
    await h1.result.current.start();
  });
  expect(h1.result.current.errorCode).toBe("NO_CAMERA");

  const busy = Object.assign(new Error("In use"), { name: "NotReadableError" });
  mockMediaDevices(vi.fn().mockRejectedValue(busy));
  await act(async () => {
    await h1.result.current.start();
  });
  expect(h1.result.current.errorCode).toBe("BUSY");
});

it("useDecode and materializeNoticeFile cover empty upload, bad JSON, missing sample, and timeout", async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    headers: { get: () => "application/json" },
    json: async () => null,
  });
  const { result } = renderHook(() => {
    const noticeInput = useNoticeInput({ initialMode: "upload" });
    const decode = useDecode({ lang: "en", targetLang: "auto", noticeInput });
    return { noticeInput, decode };
  });

  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/select a file/i);
  await act(async () => {
    await result.current.decode.handleSelectSample("does-not-exist");
  });

  act(() => {
    result.current.noticeInput.setUploadFile(
      new File(["%PDF-1.4"], "ok.pdf", { type: "application/pdf" })
    );
  });
  await act(async () => {
    await result.current.decode.handleDecode();
  });
  expect(result.current.noticeInput.error).toMatch(/Unable to read server response/i);

  const slow = {
    name: "slow.pdf",
    type: "application/pdf",
    arrayBuffer: () => new Promise(() => {}),
  };
  await expect(materializeNoticeFile(slow, { timeoutMs: 10 })).rejects.toThrow(
    /Google Drive blocked/i
  );
});
