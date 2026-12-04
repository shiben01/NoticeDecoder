import React from "react";
import { it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, renderHook, act } from "@testing-library/react";
import UploadPanel from "../components/UploadPanel.jsx";
import { TRANSLATIONS } from "../translations.js";
import { inferMimeType, isImageFile, isPdfFile, isValidNoticeFile } from "../utils/fileUtils.js";
import { materializeNoticeFile } from "../utils/fileMaterializer.js";
import { useNoticeInput } from "../hooks/useNoticeInput.js";
import { runCameraStartFlow } from "../hooks/cameraStartFlow.js";

afterEach(() => vi.restoreAllMocks());

it("covers fileUtils null, alias, unknown MIME, and empty/oversize materialization branches", async () => {
  expect(inferMimeType(null)).toBe("");
  expect(inferMimeType({ name: "a.jpg", type: "image/jpg" })).toBe("image/jpeg");
  expect(inferMimeType({ name: "blob.unknown", type: "" })).toBe("application/octet-stream");
  expect(isValidNoticeFile(null)).toBe(false);
  expect(isPdfFile(null)).toBe(false);
  expect(isImageFile(null)).toBe(false);
  await expect(materializeNoticeFile(null)).rejects.toThrow();

  const emptyPdf = new File([], "empty.pdf", { type: "application/pdf" });
  await expect(materializeNoticeFile(emptyPdf)).rejects.toMatchObject({ code: "EMPTY_FILE" });

  const huge = new File([new Uint8Array(8 * 1024 * 1024 + 10)], "big.pdf", {
    type: "application/pdf",
  });
  await expect(materializeNoticeFile(huge)).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });
});

it("falls back to FileReader when file.arrayBuffer fails and rejects cleanly on read timeout", async () => {
  const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer;
  class MockFileReader {
    readAsArrayBuffer() {
      this.result = bytes;
      this.onload?.();
    }
  }
  vi.stubGlobal("FileReader", MockFileReader);
  const flaky = new File([bytes], "drive.pdf", { type: "" });
  flaky.arrayBuffer = () => Promise.reject(new Error("stream broke"));
  const cloned = await materializeNoticeFile(flaky);
  expect(cloned.type).toBe("application/pdf");

  const stalled = new File([bytes], "slow.pdf", { type: "application/pdf" });
  stalled.arrayBuffer = () => new Promise(() => {});
  await expect(materializeNoticeFile(stalled, { timeoutMs: 5 })).rejects.toMatchObject({
    code: "DRIVE_ACCESS_BLOCKED",
  });
});

it("handles legacy UploadPanel callbacks and useNoticeInput invalid/oversize file guards", async () => {
  const legacyValidateAndSetFile = vi.fn();
  const f = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "ok.pdf", {
    type: "application/pdf",
  });
  const { container, rerender } = render(
    <UploadPanel
      validateAndSetFile={legacyValidateAndSetFile}
      selectedFile={null}
      t={TRANSLATIONS.en}
    />
  );
  fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [f] } });
  await vi.waitFor(() => expect(legacyValidateAndSetFile).toHaveBeenCalled());

  const legacySetSelectedFile = vi.fn();
  rerender(
    <UploadPanel setSelectedFile={legacySetSelectedFile} selectedFile={f} t={TRANSLATIONS.en} />
  );
  fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [f] } });
  await vi.waitFor(() => expect(legacySetSelectedFile).toHaveBeenCalled());

  const { result } = renderHook(() => useNoticeInput({}));
  expect(result.current.setUploadFile(null)).toBe(false);
  expect(
    result.current.setUploadFile(new File(["x"], "bad.exe", { type: "application/x-msdownload" }))
  ).toBe(false);
  const oversize = new File(["x"], "huge.pdf", { type: "application/pdf" });
  Object.defineProperty(oversize, "size", { value: 9 * 1024 * 1024 });
  expect(result.current.setUploadFile(oversize)).toBe(false);
  expect(await result.current.materializeAndSetFile(null)).toBe(false);
  act(() => result.current.setCameraPhoto(null));
});

it("handles cameraStartFlow needs-tap and stale-request cleanup", async () => {
  const stop = vi.fn();
  const track = {
    label: "Back",
    kind: "videoinput",
    stop,
    addEventListener: vi.fn(),
    getSettings: () => ({ deviceId: "d1" }),
  };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  Object.defineProperty(navigator, "mediaDevices", {
    value: {
      getUserMedia: vi.fn().mockResolvedValue(stream),
      enumerateDevices: vi.fn().mockResolvedValue([track]),
    },
    configurable: true,
  });
  const video = {
    play: vi.fn().mockRejectedValue(new Error("Autoplay blocked")),
    setAttribute: vi.fn(),
  };
  const refs = {
    reqRef: { current: 0 },
    streamRef: { current: null },
    videoRef: { current: video },
    triedNextRef: { current: false },
    startRef: { current: null },
  };
  const actions = {
    releaseStream: vi.fn(),
    setStatus: vi.fn(),
    setErrorCode: vi.fn(),
    setDevices: vi.fn(),
    setActiveLabel: vi.fn(),
    setResolution: vi.fn(),
  };
  await runCameraStartFlow("d1", refs, actions);
  expect(actions.setStatus).toHaveBeenCalledWith("needs-tap");

  navigator.mediaDevices.getUserMedia = vi.fn().mockImplementation(async () => {
    refs.reqRef.current += 1;
    return stream;
  });
  await runCameraStartFlow("d1", refs, actions);
  expect(stop).toHaveBeenCalled();
});
