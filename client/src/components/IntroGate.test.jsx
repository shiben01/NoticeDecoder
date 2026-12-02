import { it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import IntroGate from "./IntroGate";

let originalPlay;
let originalPause;

beforeEach(() => {
  try {
    sessionStorage?.clear();
  } catch {
    /* ignore */
  }
  try {
    localStorage?.clear();
  } catch {
    /* ignore */
  }
  window.history.replaceState({}, "", "/");
  originalPlay = HTMLVideoElement.prototype.play;
  originalPause = HTMLVideoElement.prototype.pause;
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue();
  HTMLVideoElement.prototype.pause = vi.fn();
});

afterEach(() => {
  HTMLVideoElement.prototype.play = originalPlay;
  HTMLVideoElement.prototype.pause = originalPause;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function renderGate() {
  return render(
    <IntroGate>
      <div data-testid="app-content">App Body</div>
    </IntroGate>
  );
}

it("IntroGate shows intro dialog on initial load with inert/aria-hidden app and no extra toggles", () => {
  const { container } = renderGate();
  expect(screen.getByRole("dialog", { name: "NoticeDecoder intro" })).toBeInTheDocument();
  expect(container.firstChild).toHaveAttribute("inert", "");
  expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  expect(container.querySelector("video")).toHaveAttribute("autoplay");
  expect(screen.queryByRole("button", { name: /tap to play/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
});

it("IntroGate plays with sound ON (muted=false, volume=1.0) and no sound toggle button", () => {
  const { container } = renderGate();
  const video = container.querySelector("video");
  expect(HTMLVideoElement.prototype.play).toHaveBeenCalled();
  expect(video.muted).toBe(false);
  expect(video.volume).toBe(1.0);
  expect(screen.queryByRole("button", { name: /sound on/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /sound off/i })).not.toBeInTheDocument();
});

it("IntroGate falls back to muted=true if unmuted play() rejects, then unmutes on interaction", async () => {
  HTMLVideoElement.prototype.play = vi
    .fn()
    .mockRejectedValueOnce(new Error("Autoplay with sound not allowed"))
    .mockResolvedValue();

  const { container } = renderGate();
  await act(async () => {
    await Promise.resolve();
  });

  const video = container.querySelector("video");
  expect(video.muted).toBe(true);
  expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /tap to play/i })).not.toBeInTheDocument();

  fireEvent.pointerDown(window);
  expect(video.muted).toBe(false);
  expect(video.volume).toBe(1.0);
});

it("IntroGate plays on every visit without suppression by previous storage flags", () => {
  try {
    sessionStorage.setItem("nd-intro-seen", "1");
  } catch {
    /* ignore */
  }
  try {
    localStorage.setItem("nd-intro-seen", "1");
  } catch {
    /* ignore */
  }
  renderGate();
  expect(screen.getByRole("dialog", { name: "NoticeDecoder intro" })).toBeInTheDocument();
});

it("IntroGate Skip button reveals app after fade", () => {
  vi.useFakeTimers();
  const { container } = renderGate();
  fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
  act(() => {
    vi.advanceTimersByTime(600);
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(container.firstChild).not.toHaveAttribute("inert");
  expect(container.firstChild).not.toHaveAttribute("aria-hidden");
});

it("IntroGate transitions cleanly on video ended and Escape key", () => {
  vi.useFakeTimers();
  const first = renderGate();
  fireEvent.ended(first.container.querySelector("video"));
  act(() => {
    vi.advanceTimersByTime(600);
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  first.unmount();

  renderGate();
  fireEvent.keyDown(window, { key: "Escape" });
  act(() => {
    vi.advanceTimersByTime(600);
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("IntroGate skips when prefers-reduced-motion matches or ?intro=0 is present", () => {
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  const { unmount } = renderGate();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  window.matchMedia = originalMatchMedia;
  unmount();

  window.history.replaceState({}, "", "/?intro=0");
  renderGate();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByTestId("app-content")).toBeInTheDocument();
});
