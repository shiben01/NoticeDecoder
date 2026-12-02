import "@testing-library/jest-dom";
import * as axeMatchers from "vitest-axe/matchers";
import { expect, vi } from "vitest";

expect.extend(axeMatchers);

// Mock scrollTo
window.scrollTo = () => {};

// Mock Element scrollIntoView
Element.prototype.scrollIntoView = () => {};

// Mock SpeechSynthesis
window.speechSynthesis = {
  speak: () => {},
  cancel: () => {},
  getVoices: () => [],
};

window.SpeechSynthesisUtterance = function (text) {
  this.text = text;
};

// Secure Context for camera API
Object.defineProperty(window, "isSecureContext", {
  value: true,
  writable: true,
  configurable: true,
});

// Mock HTMLVideoElement methods & dimensions
HTMLVideoElement.prototype.play = function () {
  return Promise.resolve();
};
HTMLVideoElement.prototype.pause = function () {};
HTMLVideoElement.prototype._mockNonBlack = true;
Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
  value: 1280,
  writable: true,
  configurable: true,
});
Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
  value: 720,
  writable: true,
  configurable: true,
});
Object.defineProperty(HTMLVideoElement.prototype, "readyState", {
  value: 4,
  writable: true,
  configurable: true,
});

// Mock Canvas 2D Context for tests
HTMLCanvasElement.prototype.getContext = function () {
  return {
    drawImage: () => {},
    getImageData: (sx, sy, sw, sh) => ({
      data: new Uint8ClampedArray((sw || 64) * (sh || 48) * 4),
    }),
  };
};

// Mock toBlob
HTMLCanvasElement.prototype.toBlob = function (callback, type) {
  callback(new Blob(["mock-image-data"], { type: type || "image/jpeg" }));
};

// Mock URL object methods for jsdom
URL.createObjectURL = vi.fn(() => "blob:mock-preview-url");
URL.revokeObjectURL = vi.fn();
