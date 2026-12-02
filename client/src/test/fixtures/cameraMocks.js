import { vi } from "vitest";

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

export function createMockStream(label = "Integrated Camera", id = "track-1") {
  const track = createMockTrack(label, id);
  return {
    id: `stream-${id}`,
    active: true,
    getVideoTracks: () => [track],
    getTracks: () => [track],
    _track: track,
  };
}

export function mockMediaDevices(getUserMedia, devices = []) {
  Object.defineProperty(navigator, "mediaDevices", {
    value: {
      getUserMedia,
      enumerateDevices: vi.fn().mockResolvedValue(devices),
    },
    writable: true,
    configurable: true,
  });
}

export function createMockVideoEl(width = 1280, height = 720) {
  const video = document.createElement("video");
  Object.defineProperty(video, "videoWidth", {
    value: width,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(video, "videoHeight", {
    value: height,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(video, "readyState", {
    value: 4,
    configurable: true,
    writable: true,
  });
  return video;
}
