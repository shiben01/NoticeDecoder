import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import IntroGate from "./IntroGate";

describe("IntroGate", () => {
  let originalPlay;
  let originalPause;

  beforeEach(() => {
    try { sessionStorage?.clear(); } catch {}
    try { localStorage?.clear(); } catch {}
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

  it("shows intro dialog on initial load and app underneath is inert and aria-hidden", () => {
    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    const dialog = screen.getByRole("dialog", { name: "NoticeDecoder intro" });
    expect(dialog).toBeInTheDocument();

    const appWrapper = container.firstChild;
    expect(appWrapper).toHaveAttribute("inert", "");
    expect(appWrapper).toHaveAttribute("aria-hidden", "true");

    const video = container.querySelector("video");
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute("autoplay");

    // No Tap to Play button and NO sound on/off button
    expect(screen.queryByRole("button", { name: /tap to play/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
  });

  it("strictly plays with sound ON (muted = false, volume = 1.0) and NO sound toggle button", () => {
    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    const video = container.querySelector("video");
    expect(HTMLVideoElement.prototype.play).toHaveBeenCalled();
    expect(video.muted).toBe(false);
    expect(video.volume).toBe(1.0);

    // Verify NO sound on/off button is rendered
    expect(screen.queryByRole("button", { name: /sound on/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sound off/i })).not.toBeInTheDocument();
  });

  it("falls back to muted=true if unmuted play() is rejected by strict browser policy, with no tap button", async () => {
    // First call rejects (unmuted), second call succeeds (muted)
    HTMLVideoElement.prototype.play = vi
      .fn()
      .mockRejectedValueOnce(new Error("Autoplay with sound not allowed"))
      .mockResolvedValueOnce();

    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    await act(async () => {
      await Promise.resolve();
    });

    const video = container.querySelector("video");
    expect(video.muted).toBe(true);

    // Still NO sound toggle button and NO Tap to Play overlay
    expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /tap to play/i })).not.toBeInTheDocument();
  });

  it("automatically unmutes sound (muted=false, volume=1.0) when user clicks anywhere after policy fallback", async () => {
    HTMLVideoElement.prototype.play = vi
      .fn()
      .mockRejectedValueOnce(new Error("Autoplay with sound not allowed"))
      .mockResolvedValue();

    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    await act(async () => {
      await Promise.resolve();
    });

    const video = container.querySelector("video");
    expect(video.muted).toBe(true);

    // User clicks anywhere on the page
    fireEvent.pointerDown(window);

    expect(video.muted).toBe(false);
    expect(video.volume).toBe(1.0);
  });

  it("plays on every visit / reload without being suppressed by previous sessions", () => {
    try { sessionStorage.setItem("nd-intro-seen", "1"); } catch {}
    try { localStorage.setItem("nd-intro-seen", "1"); } catch {}

    render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    // Intro dialog STILL renders on reload
    expect(screen.getByRole("dialog", { name: "NoticeDecoder intro" })).toBeInTheDocument();
  });

  it("Skip button reveals the app after the fade", () => {
    vi.useFakeTimers();

    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    const skipBtn = screen.getByRole("button", { name: "Skip intro" });
    fireEvent.click(skipBtn);

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const appWrapper = container.firstChild;
    expect(appWrapper).not.toHaveAttribute("inert");
    expect(appWrapper).not.toHaveAttribute("aria-hidden");
  });

  it("video onEnded transitions cleanly into the main application", () => {
    vi.useFakeTimers();

    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    const video = container.querySelector("video");
    fireEvent.ended(video);

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const appWrapper = container.firstChild;
    expect(appWrapper).not.toHaveAttribute("inert");
  });

  it("Escape key skips the intro", () => {
    vi.useFakeTimers();

    render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    fireEvent.keyDown(window, { key: "Escape" });

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("skips intro if prefers-reduced-motion is true", () => {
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

    render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    window.matchMedia = originalMatchMedia;
  });

  it("constrains video container and video element within responsive viewport bounds", () => {
    const { container } = render(
      <IntroGate>
        <div data-testid="app-content">App Body</div>
      </IntroGate>
    );

    const dialog = screen.getByRole("dialog", { name: "NoticeDecoder intro" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.style.overflowX).toBe("hidden");

    const video = container.querySelector("video");
    expect(video).toBeInTheDocument();
    expect(video.style.objectFit).toBe("contain");
    expect(video.style.maxHeight).toBe("75dvh");

    const videoContainer = video.parentElement;
    expect(videoContainer.style.maxWidth).toBe("56rem");
    expect(videoContainer.style.maxHeight).toBe("75dvh");
    expect(videoContainer.style.aspectRatio).toBe("16 / 9");
  });
});
