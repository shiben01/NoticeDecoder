import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import CameraViewfinder from "../components/camera/CameraViewfinder.jsx";
import CameraCapturedPreview from "../components/camera/CameraCapturedPreview.jsx";
import CameraFallbackStates from "../components/camera/CameraFallbackStates.jsx";
import UploadFilePreview from "../components/upload/UploadFilePreview.jsx";
import Checklist from "../components/Checklist";
import DeadlineBanner from "../components/checklist/DeadlineBanner.jsx";
import IntroGate from "../components/IntroGate";
import {
  normalizeUploadedFileMime,
  resolveCloudFileErrorMessage,
  revokeUrlSafely,
} from "../hooks/noticeInputHelpers.js";
import { useCameraScanner } from "../hooks/useCameraScanner";
import { createMockStream, createMockVideoEl, mockMediaDevices } from "./fixtures/cameraMocks.js";

const origMedia = navigator.mediaDevices;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", {
    value: origMedia,
    writable: true,
    configurable: true,
  });
});

it("CameraViewfinder, CameraCapturedPreview, and CameraFallbackStates render with empty t={} and detectedBounds", () => {
  const ref = { current: null };
  render(
    <CameraViewfinder
      videoRef={ref}
      status="live"
      isCapturingFlash={true}
      detectedBounds={{ x: 10, y: 12, width: 80, height: 75 }}
      isDocumentReady={true}
      activeLabel=""
      resolution=""
      devices={[{ deviceId: "1" }]}
      enhanceEnabled={false}
      autoCaptureEnabled={false}
      t={{}}
      onCapture={vi.fn()}
      onSwitchCamera={vi.fn()}
      onToggleEnhance={vi.fn()}
      onToggleAutoCapture={vi.fn()}
      onTriggerUpload={vi.fn()}
      onStop={vi.fn()}
    />
  );
  expect(screen.getByText(/Document Boundary Locked/i)).toBeInTheDocument();
  expect(screen.getByText(/Auto-Lock: OFF/i)).toBeInTheDocument();

  render(
    <CameraCapturedPreview previewUrl="blob:x" t={{}} onAnalyze={vi.fn()} onRetake={vi.fn()} />
  );
  expect(screen.getByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();

  const props = {
    devices: [],
    t: {},
    onStart: vi.fn(),
    onStop: vi.fn(),
    onResumeTap: vi.fn(),
    onSwitchCamera: vi.fn(),
    onTriggerFileInput: vi.fn(),
    onSwitchToUpload: vi.fn(),
  };
  render(<CameraFallbackStates status="starting" errorDetails={null} {...props} />);
  render(<CameraFallbackStates status="idle" errorDetails={null} {...props} />);
  render(
    <CameraFallbackStates status="error" errorDetails={{ title: "Err", fix: "Fix" }} {...props} />
  );
});

it("UploadFilePreview, Checklist, and DeadlineBanner handle minimal fallback translation dictionaries", () => {
  render(
    <UploadFilePreview
      file={{ name: "doc.jpg", type: "image/jpeg", size: 500 }}
      previewUrl="blob:img"
      isPdf={false}
      isImage={true}
      t={{}}
      onRemove={vi.fn()}
      onChooseDifferent={vi.fn()}
    />
  );
  expect(screen.getByAltText("doc.jpg")).toBeInTheDocument();

  render(
    <DeadlineBanner
      remainingInfo={{
        days: 0,
        isUrgent: true,
        isToday: true,
        isPassed: false,
        formattedDate: "Today",
      }}
      t={{}}
    />
  );
  expect(screen.getByText("Due Today")).toBeInTheDocument();

  render(<Checklist steps={[]} isNoAction={true} onOpenVerification={vi.fn()} lang="en" />);
  expect(screen.getByText(/Document Cleared/i)).toBeInTheDocument();
});

it("noticeInputHelpers handles MIME normalization, empty URL revocation, and custom Drive errors", () => {
  const genericFile = new File(["pdf"], "scan.pdf", {
    type: "application/octet-stream",
  });
  Object.defineProperty(genericFile, "lastModified", { value: 0 });
  const normalized = normalizeUploadedFileMime(genericFile, "application/pdf");
  expect(normalized.type).toBe("application/pdf");

  const typed = new File(["png"], "a.png", { type: "image/png" });
  expect(normalizeUploadedFileMime(typed, "image/png")).toBe(typed);

  revokeUrlSafely(null);
  expect(resolveCloudFileErrorMessage(new Error("Custom stream fail"))).toBe("Custom stream fail");
  expect(resolveCloudFileErrorMessage({ message: "" })).toMatch(/Google Drive blocked/i);
});

it("useCameraScanner falls back from stalled camera to secondary camera and stops on visibilitychange", async () => {
  vi.useFakeTimers();
  const s1 = createMockStream("IR Camera", "ir-1");
  const s2 = createMockStream("RGB Camera", "rgb-2");
  mockMediaDevices(
    vi.fn().mockImplementation(async (c) => (c?.video?.deviceId?.exact === "rgb-2" ? s2 : s1)),
    [
      { kind: "videoinput", deviceId: "ir-1", label: "IR Sensor" },
      { kind: "videoinput", deviceId: "rgb-2", label: "HD Webcam" },
    ]
  );
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(() => useCameraScanner());
  const video = createMockVideoEl(0, 0);
  result.current.videoRef.current = video;

  try {
    let startPromise;
    await act(async () => {
      startPromise = result.current.start();
      await vi.advanceTimersByTimeAsync(1600);
    });
    video.videoWidth = 1280;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
      await startPromise;
    });
    expect(result.current.status).toBe("live");

    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current.status).toBe("idle");
  } finally {
    vi.useRealTimers();
  }
});

it("IntroGate waits for loadeddata when readyState < 2 and ignores non-Escape keys", () => {
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  const { container } = render(
    <IntroGate>
      <div>App</div>
    </IntroGate>
  );
  const video = container.querySelector("video");
  Object.defineProperty(video, "readyState", { value: 0, configurable: true });
  fireEvent(video, new Event("loadeddata"));
  fireEvent.keyDown(window, { key: "Enter" });
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
