import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import CameraPanel from "../components/CameraPanel";
import CameraFallbackStates from "../components/camera/CameraFallbackStates.jsx";
import { getCameraErrorDetails } from "../components/camera/cameraErrors.js";
import { useCameraScanner } from "../hooks/useCameraScanner";
import { useDocumentDetectionLoop } from "../hooks/useDocumentDetectionLoop.js";
import * as detector from "../utils/documentDetector.js";
import { TRANSLATIONS } from "../translations";
import { createMockStream, createMockVideoEl, mockMediaDevices } from "./fixtures/cameraMocks.js";

const t = TRANSLATIONS.en;
const origMedia = navigator.mediaDevices;

beforeEach(() => {
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLCanvasElement.prototype.toBlob = vi.fn((cb) =>
    cb(new Blob(["jpeg"], { type: "image/jpeg" }))
  );
  if (typeof sessionStorage !== "undefined") sessionStorage.clear();
});

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", {
    value: origMedia,
    writable: true,
    configurable: true,
  });
  vi.restoreAllMocks();
});

it("getCameraErrorDetails covers all error codes cleanly", () => {
  for (const code of [
    "DENIED",
    "NO_CAMERA",
    "BUSY",
    "INSECURE",
    "TIMEOUT",
    "NO_FRAMES",
    "ENDED",
    "UNKNOWN",
  ]) {
    const d = getCameraErrorDetails(code, t);
    expect(d.title.length).toBeGreaterThan(0);
    expect(d.fix.length).toBeGreaterThan(0);
  }
});

it("CameraFallbackStates renders starting and needs-tap states with controls", () => {
  const onStop = vi.fn();
  const onResumeTap = vi.fn();
  const props = {
    devices: [],
    t,
    onStart: vi.fn(),
    onStop,
    onResumeTap,
    onSwitchCamera: vi.fn(),
    onTriggerFileInput: vi.fn(),
    onSwitchToUpload: vi.fn(),
  };
  const { rerender } = render(
    <CameraFallbackStates status="starting" errorDetails={null} {...props} />
  );
  fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
  expect(onStop).toHaveBeenCalledTimes(1);

  rerender(<CameraFallbackStates status="needs-tap" errorDetails={null} {...props} />);
  fireEvent.click(screen.getByRole("button", { name: /Tap to start camera preview/i }));
  expect(onResumeTap).toHaveBeenCalledTimes(1);

  rerender(<CameraFallbackStates status="live" errorDetails={null} {...props} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("useCameraScanner handles live capture with crop, needs-tap, resumeTap, and insecure context", async () => {
  HTMLVideoElement.prototype.play = vi
    .fn()
    .mockRejectedValueOnce(new Error("Autoplay blocked"))
    .mockResolvedValue(undefined);
  mockMediaDevices(vi.fn().mockResolvedValue(createMockStream("Lens", "id-1")), []);
  const { result } = renderHook(() => useCameraScanner());
  const video = createMockVideoEl(1280, 720);
  video._mockNonBlack = true;
  result.current.videoRef.current = video;

  await act(async () => {
    await result.current.start();
  });
  expect(result.current.status).toBe("needs-tap");
  await act(async () => {
    await result.current.resumeTap();
  });
  expect(result.current.status).toBe("live");

  let blob;
  await act(async () => {
    blob = await result.current.capture({ x: 10, y: 10, width: 60, height: 60 }, true);
  });
  expect(blob).toBeInstanceOf(Blob);

  Object.defineProperty(window, "isSecureContext", {
    value: false,
    configurable: true,
  });
  await act(async () => {
    await result.current.start();
  });
  expect(result.current.errorCode).toBe("INSECURE");
  Object.defineProperty(window, "isSecureContext", {
    value: true,
    configurable: true,
  });
});

it("useDocumentDetectionLoop locks steady frames and triggers onAutoCapture", () => {
  vi.useFakeTimers();
  vi.spyOn(detector, "detectDocumentBoundary").mockReturnValue({
    detected: true,
    bounds: { x: 10, y: 10, width: 70, height: 70 },
    confidence: 0.9,
    reason: "document_locked",
  });
  vi.spyOn(detector, "checkDocumentStability").mockReturnValue({
    isSteady: true,
    averageBounds: { x: 10, y: 10, width: 70, height: 70 },
  });

  const onAutoCapture = vi.fn();
  const isCapturingRef = { current: false };
  const videoRef = { current: createMockVideoEl(1280, 720) };
  renderHook(() =>
    useDocumentDetectionLoop({
      active: true,
      videoRef,
      autoCaptureEnabled: true,
      isCapturingRef,
      onAutoCapture,
    })
  );

  act(() => {
    vi.advanceTimersByTime(600);
  });
  expect(onAutoCapture).toHaveBeenCalled();
  vi.useRealTimers();
});

it("CameraPanel supports toggle controls, manual capture, black-frame toast, and retake", async () => {
  const stream = createMockStream("Webcam", "w-1");
  mockMediaDevices(vi.fn().mockResolvedValue(stream), [
    { kind: "videoinput", deviceId: "w-1", label: "Webcam" },
    { kind: "videoinput", deviceId: "w-2", label: "Back" },
  ]);
  const { container } = render(
    <CameraPanel
      t={t}
      onCaptureFile={vi.fn()}
      onAnalyze={vi.fn()}
      onSwitchToUpload={vi.fn()}
      autoStart={true}
    />
  );
  const video = container.querySelector("video");
  Object.defineProperty(video, "videoWidth", {
    value: 1280,
    configurable: true,
  });
  Object.defineProperty(video, "videoHeight", {
    value: 720,
    configurable: true,
  });
  Object.defineProperty(video, "readyState", { value: 4, configurable: true });

  expect(await screen.findByText(/Capture Document/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Enhance: ON/i }));
  expect(screen.getByText(/Enhance: OFF/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Auto-Lock: ON/i }));
  expect(screen.getByText(/Auto-Lock: OFF/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Switch camera/i }));
  expect(await screen.findByText(/Capture Document/i)).toBeInTheDocument();

  video._mockNonBlack = false;
  fireEvent.click(screen.getByRole("button", { name: /Capture Document/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/picture is black/i);

  video._mockNonBlack = true;
  fireEvent.click(screen.getByRole("button", { name: /Capture Document/i }));
  expect(await screen.findByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Scan Again \/ Retake/i }));
  expect(await screen.findByText(/Capture Document/i)).toBeInTheDocument();
});
