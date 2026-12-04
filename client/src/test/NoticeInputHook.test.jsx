import React from "react";
import { it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, renderHook, act, waitFor } from "@testing-library/react";
import UploadPanel from "../components/UploadPanel";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { inferMimeType } from "../utils/fileUtils";
import { materializeNoticeFile } from "../utils/fileMaterializer";
import { TRANSLATIONS } from "../translations";

const t = TRANSLATIONS.en;
beforeEach(() => {
  vi.clearAllMocks();
});

it("useNoticeInput tracks hasInput across upload, paste, and camera modes", () => {
  const { result } = renderHook(() => useNoticeInput());
  expect(result.current.mode).toBe("upload");
  expect(result.current.file).toBeNull();
  expect(result.current.hasInput).toBe(false);

  act(() => {
    result.current.setMode("paste");
  });
  expect(result.current.hasInput).toBe(false);
  act(() => {
    result.current.setText("   ");
  });
  expect(result.current.hasInput).toBe(false);
  act(() => {
    result.current.setText("Valid text notice");
  });
  expect(result.current.hasInput).toBe(true);
  act(() => {
    result.current.setMode("camera");
  });
  expect(result.current.hasInput).toBe(false);
});

it("useNoticeInput clicking already-active tab preserves state and does not trigger reset", () => {
  const onReset = vi.fn();
  const { result } = renderHook(() => useNoticeInput({ onReset }));
  act(() => {
    result.current.setMode("paste");
  });
  expect(onReset).toHaveBeenCalledTimes(1);
  act(() => {
    result.current.setText("Sample notice text to keep");
  });
  act(() => {
    result.current.setMode("paste");
  });
  expect(onReset).toHaveBeenCalledTimes(1);
  expect(result.current.text).toBe("Sample notice text to keep");
});

it("useNoticeInput revokes preview object URL on replace, reset, and unmount", () => {
  const { result, unmount } = renderHook(() => useNoticeInput());
  const file1 = new File(["photo1"], "test1.jpg", { type: "image/jpeg" });
  const file2 = new File(["photo2"], "test2.jpg", { type: "image/jpeg" });

  act(() => {
    result.current.setUploadFile(file1);
  });
  expect(result.current.previewUrl).toBeTruthy();
  act(() => {
    result.current.setUploadFile(file2);
  });
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  act(() => {
    result.current.resetInput();
  });
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  expect(result.current.previewUrl).toBeNull();

  act(() => {
    result.current.setUploadFile(file1);
  });
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
});

it("UploadPanel clears input value so re-selecting the same file works cleanly", async () => {
  let capturedFile = null;
  function TestUpload() {
    const noticeInput = useNoticeInput();
    capturedFile = noticeInput.file;
    return <UploadPanel noticeInput={noticeInput} t={t} />;
  }
  const { container } = render(<TestUpload />);
  const fileInput = container.querySelector('input[type="file"]');
  const mockFile = new File(["content"], "notice.pdf", {
    type: "application/pdf",
  });

  fireEvent.change(fileInput, { target: { files: [mockFile] } });
  await waitFor(() => expect(capturedFile?.name).toBe("notice.pdf"));
  expect(fileInput.value).toBe("");

  fireEvent.change(fileInput, { target: { files: [mockFile] } });
  await waitFor(() => expect(capturedFile?.name).toBe("notice.pdf"));
});

it("inferMimeType handles empty, octet-stream, and legacy MIME aliases accurately", () => {
  expect(inferMimeType({ name: "notice.pdf", type: "" })).toBe("application/pdf");
  expect(inferMimeType({ name: "scanned.PDF", type: "application/octet-stream" })).toBe(
    "application/pdf"
  );
  expect(inferMimeType({ name: "evidence.png", type: "" })).toBe("image/png");
  expect(inferMimeType({ name: "photo.jpg", type: "application/octet-stream" })).toBe("image/jpeg");
  expect(inferMimeType({ name: "photo.jpeg", type: "" })).toBe("image/jpeg");
  expect(inferMimeType({ name: "doc.webp", type: "binary/octet-stream" })).toBe("image/webp");
  expect(inferMimeType({ name: "arbitrary.pdf", type: "application/x-pdf" })).toBe(
    "application/pdf"
  );
});

it("materializeNoticeFile handles Google Drive streams, 0-byte errors, and useNoticeInput", async () => {
  const drivePdf = new File(["%PDF-1.5 cloud"], "google_drive_notice.pdf", {
    type: "",
  });
  Object.defineProperty(drivePdf, "lastModified", { value: 0 });
  const materialized = await materializeNoticeFile(drivePdf);
  expect(materialized.type).toBe("application/pdf");
  expect(materialized.lastModified).toBeGreaterThan(0);

  const emptyDrive = new File([], "empty_drive.pdf", { type: "" });
  await expect(materializeNoticeFile(emptyDrive)).rejects.toThrow(
    /empty \(0 bytes\).*Google Drive/i
  );

  const { result } = renderHook(() => useNoticeInput());
  const stream = new File(["%PDF-1.4 bytes"], "drive_tax_record.pdf", {
    type: "application/octet-stream",
  });
  let ok;
  await act(async () => {
    ok = await result.current.materializeAndSetFile(stream);
  });
  expect(ok).toBe(true);
  expect(result.current.file.type).toBe("application/pdf");
  expect(result.current.isReadingFile).toBe(false);
});
