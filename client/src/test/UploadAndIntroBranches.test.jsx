import React from "react";
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, renderHook } from "@testing-library/react";
import UploadPanel from "../components/UploadPanel.jsx";
import IntroGate from "../components/IntroGate.jsx";
import ScamReportingCard from "../components/ScamReportingCard.jsx";
import { TRANSLATIONS } from "../translations.js";
import { listVideoDevices, persistDeviceId, readSavedDeviceId } from "../hooks/cameraHelpers.js";
import { useNoticeAppController } from "../hooks/useNoticeAppController.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("handles UploadPanel drag over/leave/drop, Enter/Space keys, and reading spinner", async () => {
  const setUploadFile = vi.fn();
  const setError = vi.fn();
  const registerFileInput = vi.fn();
  const unregisterFileInput = vi.fn();
  const noticeInput = {
    isReadingFile: false,
    file: null,
    previewUrl: null,
    registerFileInput,
    unregisterFileInput,
    setUploadFile,
    setError,
    removeFile: vi.fn(),
  };

  const { rerender, unmount } = render(
    <UploadPanel noticeInput={noticeInput} t={TRANSLATIONS.en} />
  );
  const zone = screen.getByRole("button", { name: /Drop your official notice file here/i });
  fireEvent.dragOver(zone);
  fireEvent.dragLeave(zone);
  fireEvent.keyDown(zone, { key: "Enter" });
  fireEvent.keyDown(zone, { key: " " });

  const validPdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "scan.pdf", { type: "" });
  fireEvent.drop(zone, { dataTransfer: { files: [validPdf] } });
  await waitFor(() => expect(setUploadFile).toHaveBeenCalled());

  fireEvent.drop(zone, {
    dataTransfer: { files: [new File(["hi"], "a.txt", { type: "text/plain" })] },
  });
  expect(setError).toHaveBeenCalled();

  rerender(
    <UploadPanel noticeInput={{ ...noticeInput, isReadingFile: true }} t={TRANSLATIONS.en} />
  );
  expect(screen.getByText(/Preparing file/i)).toBeInTheDocument();
  unmount();
  expect(unregisterFileInput).toHaveBeenCalled();
});

it("surfaces Google Drive blocked error when materialization fails and handles remove", async () => {
  const driveErr = Object.assign(new Error("blocked"), { name: "NotReadableError" });
  const noticeInput = {
    file: new File(["x"], "letter.pdf", { type: "application/pdf" }),
    previewUrl: null,
    materializeAndSetFile: vi.fn().mockRejectedValue(driveErr),
    removeFile: vi.fn(),
    setError: vi.fn(),
  };
  const { container } = render(<UploadPanel noticeInput={noticeInput} t={TRANSLATIONS.en} />);
  const fileInput = container.querySelector('input[type="file"]');
  const picked = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "drive.pdf", { type: "" });
  fireEvent.change(fileInput, { target: { files: [picked] } });
  await waitFor(() => expect(noticeInput.setError).toHaveBeenCalled());

  fireEvent.click(screen.getByRole("button", { name: /Remove|Clear/i }));
  expect(noticeInput.removeFile).toHaveBeenCalled();
});

it("retries IntroGate muted when unmuted autoplay blocks and unmutes on interaction", async () => {
  vi.useFakeTimers();
  window.history.replaceState({}, "", "/");
  Object.defineProperty(window, "matchMedia", {
    value: () => ({ matches: false }),
    configurable: true,
  });
  const playMock = vi
    .fn()
    .mockRejectedValueOnce(new Error("NotAllowedError"))
    .mockResolvedValue(undefined);
  HTMLVideoElement.prototype.play = playMock;
  HTMLVideoElement.prototype.pause = vi.fn();

  render(
    <IntroGate>
      <div>App Ready</div>
    </IntroGate>
  );
  const video = screen.getByRole("dialog", { name: "NoticeDecoder intro" }).querySelector("video");
  fireEvent(video, new Event("loadeddata"));
  await Promise.resolve();
  window.dispatchEvent(new Event("pointerdown"));
  expect(playMock).toHaveBeenCalled();

  fireEvent.keyDown(document, { key: "Escape" });
  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("handles cameraHelpers storage errors gracefully", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("denied");
  });
  expect(readSavedDeviceId()).toBeNull();
  persistDeviceId("cam-1");
  Object.defineProperty(navigator, "mediaDevices", {
    value: { enumerateDevices: vi.fn().mockRejectedValue(new Error("fail")) },
    configurable: true,
  });
  expect(await listVideoDevices()).toEqual([]);
});

it("handles useNoticeAppController language fallback, listen, shortcut, and ScamReportingCard defaults", () => {
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      cancel: () => {
        throw new Error("cancel blocked");
      },
      getVoices: () => [{ lang: "en-IN", name: "Mock" }],
      speak: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
    configurable: true,
  });
  const { result } = renderHook(() => useNoticeAppController());
  const badEl = {
    set value(_v) {
      throw new Error("readonly");
    },
  };
  act(() => {
    result.current.noticeInput.registerFileInput(badEl);
    result.current.noticeInput.setText("   ");
    result.current.handleSetLang("xx");
    result.current.handleListenPage();
    result.current.noticeInput.resetInput();
  });
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });

  render(<ScamReportingCard scamReporting={{ isScam: true }} lang="xx" />);
  expect(screen.getAllByText(/1930/).length).toBeGreaterThan(0);
});
