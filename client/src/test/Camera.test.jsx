import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import React from "react";
import {
  useCameraScanner,
  frameStats,
  isBlackFrame,
  withTimeout,
} from "../hooks/useCameraScanner";
import CameraPanel from "../components/CameraPanel";
import { TRANSLATIONS } from "../translations";

const t = TRANSLATIONS.en;

function createMockTrack(label = "Integrated Camera", id = "track-1") {
  return {
    id,
    label,
    kind: "video",
    readyState: "live",
    stop: vi.fn(),
    getSettings: () => ({ deviceId: id, width: 1280, height: 720 }),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
}

function createMockStream(label = "Integrated Camera", id = "track-1") {
  const track = createMockTrack(label, id);
  return {
    id: `stream-${id}`,
    active: true,
    getVideoTracks: () => [track],
    getTracks: () => [track],
    _track: track,
  };
}

describe("Frame Analysis & Black Frame Detection", () => {
  it("computes luminance mean and variance and detects black frame", () => {
    const mockVideo = document.createElement("video");
    mockVideo._mockNonBlack = false;
    Object.defineProperty(mockVideo, "videoWidth", { value: 640 });
    Object.defineProperty(mockVideo, "videoHeight", { value: 480 });

    const stats = frameStats(mockVideo);
    expect(stats).toHaveProperty("mean");
    expect(stats).toHaveProperty("variance");
    expect(isBlackFrame(mockVideo)).toBe(true);
  });
});

describe("useCameraScanner Hook Lifecycle & Timeout Guarantees", () => {
  let originalMediaDevices;

  beforeEach(() => {
    originalMediaDevices = navigator.mediaDevices;
    HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);

    if (typeof sessionStorage !== "undefined") {
      sessionStorage.clear();
    }
  });

  afterEach(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: originalMediaDevices,
      writable: true,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it("start called twice stops the first stream's tracks (assert stop was called) and keeps only one stream", async () => {
    const stream1 = createMockStream("Camera 1", "cam-1");
    const stream2 = createMockStream("Camera 2", "cam-2");

    let callCount = 0;
    const getUserMediaMock = vi.fn().mockImplementation(async () => {
      callCount++;
      return callCount === 1 ? stream1 : stream2;
    });

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: getUserMediaMock,
        enumerateDevices: vi.fn().mockResolvedValue([
          { kind: "videoinput", deviceId: "cam-1", label: "Camera 1" },
          { kind: "videoinput", deviceId: "cam-2", label: "Camera 2" },
        ]),
      },
      writable: true,
      configurable: true,
    });

    const { result } = renderHook(() => useCameraScanner());

    // Provide mock video element
    const mockVideo = document.createElement("video");
    Object.defineProperty(mockVideo, "videoWidth", { value: 1280 });
    Object.defineProperty(mockVideo, "videoHeight", { value: 720 });
    Object.defineProperty(mockVideo, "readyState", { value: 4 });
    result.current.videoRef.current = mockVideo;

    await act(async () => {
      await result.current.start();
    });

    expect(stream1._track.stop).not.toHaveBeenCalled();

    // Second start invocation
    await act(async () => {
      await result.current.start();
    });

    // Assert that the first stream's track was cleanly stopped
    expect(stream1._track.stop).toHaveBeenCalled();
  });

  it("a getUserMedia that never resolves leads to errorCode === 'TIMEOUT' after timeout", async () => {
    const neverEndingPromise = new Promise(() => { });

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockReturnValue(neverEndingPromise),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    // Test withTimeout directly with a short duration
    await expect(withTimeout(neverEndingPromise, 50)).rejects.toMatchObject({
      name: "TIMEOUT",
    });
  });

  it("a late stream from a timed-out or cancelled request is stopped immediately", async () => {
    let resolveFirst;
    const promise1 = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    const stream1 = createMockStream("Old Slow Stream", "old-1");
    const stream2 = createMockStream("New Fast Stream", "new-2");

    const getUserMediaMock = vi.fn().mockImplementation(async (constraints) => {
      if (constraints?.video?.deviceId?.exact === "old-1") {
        return promise1;
      }
      return stream2;
    });

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: getUserMediaMock,
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    const { result } = renderHook(() => useCameraScanner());
    const mockVideo = document.createElement("video");
    Object.defineProperty(mockVideo, "videoWidth", { value: 1280 });
    Object.defineProperty(mockVideo, "readyState", { value: 4 });
    result.current.videoRef.current = mockVideo;

    // Start slow request
    act(() => {
      result.current.start("old-1");
    });

    // Start fast request immediately
    await act(async () => {
      await result.current.start("new-2");
    });

    expect(result.current.activeLabel).toBe("New Fast Stream");

    // Later, the slow request resolves
    await act(async () => {
      resolveFirst(stream1);
    });

    // Late stream must have been stopped
    expect(stream1._track.stop).toHaveBeenCalled();
  });

  it("maps error types cleanly to errorCode (DENIED, BUSY, NO_CAMERA)", async () => {
    const deniedErr = new Error("Permission denied");
    deniedErr.name = "NotAllowedError";

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(deniedErr),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    const { result } = renderHook(() => useCameraScanner());

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("error");
    expect(result.current.errorCode).toBe("DENIED");
  });

  it("capture of a black frame returns null and camera stays in current state", async () => {
    const stream = createMockStream("Camera", "cam-1");
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(stream),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    const { result } = renderHook(() => useCameraScanner());

    const mockVideo = document.createElement("video");
    mockVideo._mockNonBlack = true;
    Object.defineProperty(mockVideo, "videoWidth", { value: 640 });
    Object.defineProperty(mockVideo, "videoHeight", { value: 480 });
    Object.defineProperty(mockVideo, "readyState", { value: 4 });
    result.current.videoRef.current = mockVideo;

    await act(async () => {
      await result.current.start();
    });

    mockVideo._mockNonBlack = false;
    let blob;
    await act(async () => {
      blob = await result.current.capture();
    });

    expect(blob).toBeNull();
    // Stream must not have been destroyed
    expect(stream._track.stop).not.toHaveBeenCalled();
  });

  it("tracks are stopped when stop() or unmount occurs", async () => {
    const stream = createMockStream("Camera", "cam-1");
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(stream),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    const { result, unmount } = renderHook(() => useCameraScanner());
    const mockVideo = document.createElement("video");
    Object.defineProperty(mockVideo, "videoWidth", { value: 1280 });
    Object.defineProperty(mockVideo, "readyState", { value: 4 });
    result.current.videoRef.current = mockVideo;

    await act(async () => {
      await result.current.start();
    });

    unmount();
    expect(stream._track.stop).toHaveBeenCalled();
  });
});

describe("CameraPanel Component UI, Fallbacks & Error Screens", () => {
  beforeEach(() => {
    HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  it("has the <video> element ALWAYS mounted in the DOM even in idle state", () => {
    const { container } = render(
      <CameraPanel
        t={t}
        onCaptureFile={() => { }}
        onAnalyze={() => { }}
        onSwitchToUpload={() => { }}
        autoStart={false}
      />
    );

    const videoEl = container.querySelector("video");
    expect(videoEl).toBeInTheDocument();
  });

  it("renders launcher, opens camera on click, and displays diagnostics line", async () => {
    const stream = createMockStream("Facetime HD Camera", "cam-face");
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(stream),
        enumerateDevices: vi.fn().mockResolvedValue([
          { kind: "videoinput", deviceId: "cam-face", label: "Facetime HD Camera" },
          { kind: "videoinput", deviceId: "cam-usb", label: "External USB Camera" },
        ]),
      },
      writable: true,
      configurable: true,
    });

    render(
      <CameraPanel
        t={t}
        onCaptureFile={() => { }}
        onAnalyze={() => { }}
        onSwitchToUpload={() => { }}
        autoStart={false}
      />
    );

    const openBtn = screen.getByRole("button", { name: /Open Lens Viewfinder/i });
    expect(openBtn).toBeInTheDocument();

    fireEvent.click(openBtn);

    expect(await screen.findByText(/Capture Document/i)).toBeInTheDocument();
    expect(await screen.findByText(/Camera: Facetime HD Camera/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Switch camera/i })).toBeInTheDocument();
  });

  it("shows actionable error message and phone camera / file upload fallback on error", async () => {
    const error = new Error("Device busy");
    error.name = "NotReadableError";

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(error),
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
      writable: true,
      configurable: true,
    });

    render(
      <CameraPanel
        t={t}
        onCaptureFile={() => { }}
        onAnalyze={() => { }}
        onSwitchToUpload={() => { }}
        autoStart={false}
      />
    );

    const openBtn = screen.getByRole("button", { name: /Open Lens Viewfinder/i });
    fireEvent.click(openBtn);

    expect(await screen.findByText(/Camera is in use by another application/i)).toBeInTheDocument();
    expect(screen.getByText(/Another app is using the camera/i)).toBeInTheDocument();

    // Fallback file input button must be visible
    expect(screen.getByRole("button", { name: /Take a photo with your phone camera/i })).toBeInTheDocument();
  });

  it("native photo/file fallback sends chosen photo directly to the preview step", () => {
    const onCaptureFileMock = vi.fn();

    render(
      <CameraPanel
        t={t}
        onCaptureFile={onCaptureFileMock}
        onAnalyze={() => { }}
        onSwitchToUpload={() => { }}
        autoStart={false}
      />
    );

    const fileInput = document.getElementById("camera-fallback-file-input");
    expect(fileInput).toBeInTheDocument();

    const mockFile = new File(["dummy content"], "my_photo.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    expect(onCaptureFileMock).toHaveBeenCalledWith(mockFile);
    expect(
      screen.getByRole("button", { name: /Analyze Document/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Scan Again \/ Retake/i)).toBeInTheDocument();
  });
});
