import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCameraScanner, frameStats, isBlackFrame, withTimeout } from "../hooks/useCameraScanner";
import { createMockStream, createMockVideoEl, mockMediaDevices } from "./fixtures/cameraMocks.js";

const originalMediaDevices = navigator.mediaDevices;

beforeEach(() => {
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  if (typeof sessionStorage !== "undefined") sessionStorage.clear();
});

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", {
    value: originalMediaDevices,
    writable: true,
    configurable: true,
  });
  vi.restoreAllMocks();
});

it("computes luminance mean/variance and detects black frames", () => {
  const video = createMockVideoEl(640, 480);
  video._mockNonBlack = false;
  const stats = frameStats(video);
  expect(stats).toHaveProperty("mean");
  expect(stats).toHaveProperty("variance");
  expect(isBlackFrame(video)).toBe(true);
});

it("start called twice stops the first stream tracks and keeps only one stream", async () => {
  const stream1 = createMockStream("Camera 1", "cam-1");
  const stream2 = createMockStream("Camera 2", "cam-2");
  let callCount = 0;
  mockMediaDevices(
    vi.fn().mockImplementation(async () => (++callCount === 1 ? stream1 : stream2)),
    [
      { kind: "videoinput", deviceId: "cam-1", label: "Camera 1" },
      { kind: "videoinput", deviceId: "cam-2", label: "Camera 2" },
    ]
  );

  const { result } = renderHook(() => useCameraScanner());
  result.current.videoRef.current = createMockVideoEl(1280, 720);

  await act(async () => {
    await result.current.start();
  });
  expect(stream1._track.stop).not.toHaveBeenCalled();

  await act(async () => {
    await result.current.start();
  });
  expect(stream1._track.stop).toHaveBeenCalled();
});

it("withTimeout rejects with TIMEOUT when promise never settles", async () => {
  const neverEnding = new Promise(() => {});
  mockMediaDevices(vi.fn().mockReturnValue(neverEnding), []);
  await expect(withTimeout(neverEnding, 50)).rejects.toMatchObject({
    name: "TIMEOUT",
  });
});

it("stops late stream arriving from cancelled or slow request", async () => {
  let resolveFirst;
  const promise1 = new Promise((r) => {
    resolveFirst = r;
  });
  const stream1 = createMockStream("Old Slow Stream", "old-1");
  const stream2 = createMockStream("New Fast Stream", "new-2");
  mockMediaDevices(
    vi
      .fn()
      .mockImplementation(async (c) =>
        c?.video?.deviceId?.exact === "old-1" ? promise1 : stream2
      ),
    []
  );

  const { result } = renderHook(() => useCameraScanner());
  result.current.videoRef.current = createMockVideoEl(1280, 720);
  act(() => {
    result.current.start("old-1");
  });
  await act(async () => {
    await result.current.start("new-2");
  });
  expect(result.current.activeLabel).toBe("New Fast Stream");

  await act(async () => {
    resolveFirst(stream1);
  });
  expect(stream1._track.stop).toHaveBeenCalled();
});

it("maps NotAllowedError to DENIED errorCode and keeps stream on black capture", async () => {
  const deniedErr = Object.assign(new Error("Permission denied"), {
    name: "NotAllowedError",
  });
  mockMediaDevices(vi.fn().mockRejectedValue(deniedErr));
  const hook1 = renderHook(() => useCameraScanner());
  await act(async () => {
    await hook1.result.current.start();
  });
  expect(hook1.result.current.status).toBe("error");
  expect(hook1.result.current.errorCode).toBe("DENIED");

  const stream = createMockStream("Camera", "cam-1");
  mockMediaDevices(vi.fn().mockResolvedValue(stream));
  const hook2 = renderHook(() => useCameraScanner());
  const video = createMockVideoEl(640, 480);
  video._mockNonBlack = true;
  hook2.result.current.videoRef.current = video;
  await act(async () => {
    await hook2.result.current.start();
  });
  video._mockNonBlack = false;
  let blob;
  await act(async () => {
    blob = await hook2.result.current.capture();
  });
  expect(blob).toBeNull();
  expect(stream._track.stop).not.toHaveBeenCalled();

  hook2.unmount();
  expect(stream._track.stop).toHaveBeenCalled();
});
