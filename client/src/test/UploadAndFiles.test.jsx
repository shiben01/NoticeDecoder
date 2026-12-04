import React from "react";
import { it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import UploadPanel from "../components/UploadPanel";
import UploadFilePreview from "../components/upload/UploadFilePreview.jsx";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { inferMimeType, isImageFile, isPdfFile, isValidNoticeFile } from "../utils/fileUtils";
import { materializeNoticeFile } from "../utils/fileMaterializer";
import { stopGlobalAudioElements } from "../hooks/noticeInputHelpers.js";
import { TRANSLATIONS } from "../translations";

const t = TRANSLATIONS.en;
beforeEach(() => {
  vi.restoreAllMocks();
});

it("fileUtils handles null inputs, FileReader fallback, >8MB errors, and stream read failures", async () => {
  expect(inferMimeType(null)).toBe("");
  expect(isValidNoticeFile(null)).toBe(false);
  expect(isPdfFile(null)).toBe(false);
  expect(isImageFile(null)).toBe(false);

  const huge = {
    name: "big.pdf",
    type: "application/pdf",
    arrayBuffer: async () => new ArrayBuffer(9 * 1024 * 1024),
  };
  await expect(materializeNoticeFile(huge)).rejects.toThrow(/under 8 MB/i);

  const broken = {
    name: "broken.pdf",
    type: "application/pdf",
    arrayBuffer: async () => {
      throw new Error("NotReadableError");
    },
  };
  await expect(materializeNoticeFile(broken)).rejects.toThrow(/Google Drive blocked/i);

  const fallbackFile = {
    name: "reader.jpg",
    type: "",
    slice: () => new Blob(["abc"]),
    size: 3,
    lastModified: 1,
    arrayBuffer: undefined,
  };
  const origFR = global.FileReader;
  global.FileReader = function MockFR() {
    return {
      readAsArrayBuffer() {
        this.result = new Uint8Array([1, 2, 3]).buffer;
        this.onload?.();
      },
    };
  };
  const cloned = await materializeNoticeFile(fallbackFile);
  expect(cloned.type).toBe("image/jpeg");
  global.FileReader = origFR;
});

it("UploadPanel handles drag-and-drop, keyboard activation, Remove, and Replace", async () => {
  function Harness() {
    const noticeInput = useNoticeInput();
    return <UploadPanel noticeInput={noticeInput} t={t} />;
  }
  const { container } = render(<Harness />);
  const zone = screen.getByRole("button", {
    name: /Drop your official notice/i,
  });
  const input = container.querySelector('input[type="file"]');
  const clickSpy = vi.spyOn(input, "click");

  fireEvent.keyDown(zone, { key: "Enter" });
  expect(clickSpy).toHaveBeenCalledTimes(1);
  fireEvent.dragOver(zone);
  fireEvent.dragLeave(zone);

  const img = new File(["pngbytes"], "photo.png", { type: "image/png" });
  fireEvent.drop(zone, { dataTransfer: { files: [img] } });
  expect(await screen.findByText("photo.png")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /browse files/i }));
  expect(clickSpy.mock.calls.length).toBeGreaterThanOrEqual(2);

  fireEvent.click(screen.getByRole("button", { name: /Remove selected file/i }));
  expect(screen.queryByText("photo.png")).not.toBeInTheDocument();
});

it("UploadFilePreview renders generic document icon when neither PDF nor image", () => {
  render(
    <UploadFilePreview
      file={{ name: "doc.bin", type: "", size: 2048 }}
      previewUrl={null}
      isPdf={false}
      isImage={false}
      t={t}
      onRemove={vi.fn()}
      onChooseDifferent={vi.fn()}
    />
  );
  expect(screen.getByText("doc.bin")).toBeInTheDocument();
  expect(screen.getByText(/Document •/i)).toBeInTheDocument();
});

it("stopGlobalAudioElements pauses audio tags safely in DOM", () => {
  const audio = document.createElement("audio");
  const pauseSpy = vi.fn();
  audio.pause = pauseSpy;
  document.body.appendChild(audio);
  stopGlobalAudioElements();
  expect(pauseSpy).toHaveBeenCalled();
  audio.remove();
});

it("UploadPanel surfaces Drive error on rejected stream during drop", async () => {
  let errText = "";
  const badFile = {
    name: "bad.pdf",
    type: "application/pdf",
    arrayBuffer: async () => {
      throw new Error("NotReadableError");
    },
  };
  function Harness() {
    const noticeInput = useNoticeInput();
    errText = noticeInput.error || "";
    return <UploadPanel noticeInput={noticeInput} t={t} />;
  }
  render(<Harness />);
  const zone = screen.getByRole("button", {
    name: /Drop your official notice/i,
  });
  fireEvent.drop(zone, { dataTransfer: { files: [badFile] } });
  await waitFor(() => expect(errText).toMatch(/Google Drive/i));
});
