import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act, waitFor } from "@testing-library/react";
import App from "../App";
import UploadPanel from "../components/UploadPanel";
import { useNoticeInput } from "../hooks/useNoticeInput";
import { inferMimeType, materializeNoticeFile } from "../utils/fileUtils";
import { TRANSLATIONS } from "../translations";

const t = TRANSLATIONS.en;

describe("useNoticeInput Hook Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("initializes with upload mode and empty state, and hasInput is false when empty", () => {
    const { result } = renderHook(() => useNoticeInput());
    expect(result.current.mode).toBe("upload");
    expect(result.current.file).toBeNull();
    expect(result.current.text).toBe("");
    expect(result.current.previewUrl).toBeNull();
    expect(result.current.hasInput).toBe(false);
  });

  it("Decode This Now hasInput is disabled when active tab is empty", () => {
    const { result } = renderHook(() => useNoticeInput());
    expect(result.current.hasInput).toBe(false);

    // Switch to paste
    act(() => {
      result.current.setMode("paste");
    });
    expect(result.current.hasInput).toBe(false);

    // Enter whitespace only -> still false
    act(() => {
      result.current.setText("   ");
    });
    expect(result.current.hasInput).toBe(false);

    // Enter real text -> true
    act(() => {
      result.current.setText("Valid text notice");
    });
    expect(result.current.hasInput).toBe(true);

    // Switch to camera -> reset -> false
    act(() => {
      result.current.setMode("camera");
    });
    expect(result.current.hasInput).toBe(false);
  });

  it("clicking the already active tab does not reset anything", () => {
    const onReset = vi.fn();
    const { result } = renderHook(() => useNoticeInput({ onReset }));

    act(() => {
      result.current.setMode("paste");
    });
    expect(onReset).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setText("Sample notice text to keep");
    });
    expect(result.current.text).toBe("Sample notice text to keep");

    // Click 'paste' tab again
    act(() => {
      result.current.setMode("paste");
    });
    // onReset should NOT be called again, text should remain
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(result.current.text).toBe("Sample notice text to keep");
  });

  it("URL.revokeObjectURL is called when a preview is replaced, reset and on unmount", () => {
    const { result, unmount } = renderHook(() => useNoticeInput());

    const file1 = new File(["photo1"], "test1.jpg", { type: "image/jpeg" });
    const file2 = new File(["photo2"], "test2.jpg", { type: "image/jpeg" });

    // 1. Choose file1
    act(() => {
      result.current.setUploadFile(file1);
    });
    expect(result.current.previewUrl).toBeTruthy();

    // 2. Replace with file2 -> revokeObjectURL called for file1
    act(() => {
      result.current.setUploadFile(file2);
    });
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);

    // 3. Reset input -> revokeObjectURL called for file2
    act(() => {
      result.current.resetInput();
    });
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(result.current.previewUrl).toBeNull();
    expect(result.current.file).toBeNull();

    // 4. Set another file and unmount -> revokeObjectURL called on unmount
    act(() => {
      result.current.setUploadFile(file1);
    });
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
  });

  it("choosing the same file twice in a row works (the file input value is reset)", async () => {
    let capturedFile = null;
    function TestUpload() {
      const noticeInput = useNoticeInput();
      capturedFile = noticeInput.file;
      return <UploadPanel noticeInput={noticeInput} t={t} />;
    }

    const { container } = render(<TestUpload />);
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();

    const mockFile = new File(["content"], "notice.pdf", { type: "application/pdf" });

    // Select file first time
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    await waitFor(() => expect(capturedFile?.name).toBe("notice.pdf"));
    // Value must be cleared immediately so same file can fire change again
    expect(fileInput.value).toBe("");

    // Select exact same file second time
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    await waitFor(() => expect(capturedFile?.name).toBe("notice.pdf"));
    expect(fileInput.value).toBe("");
  });
});

describe("NoticeDecoder Tab Switching & State Isolation Integration Tests", () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("Decode This Now button is disabled when active tab is empty and enabled when active tab has content", () => {
    render(<App />);

    const decodeButton = screen.getByRole("button", { name: /Decode This Now/i });
    expect(decodeButton).toBeDisabled();

    // Switch to paste tab
    const pasteTab = screen.getByRole("tab", { name: /paste/i });
    fireEvent.click(pasteTab);

    expect(decodeButton).toBeDisabled();

    // Type text in textarea
    const textarea = screen.getByLabelText(/paste/i);
    fireEvent.change(textarea, { target: { value: "Urgent electricity bill notice" } });

    expect(decodeButton).toBeEnabled();

    // Switch to upload tab -> text is reset and decode button is disabled again
    const uploadTab = screen.getByRole("tab", { name: /upload/i });
    fireEvent.click(uploadTab);

    expect(decodeButton).toBeDisabled();
  });

  it("capture a photo in the camera tab, switch to Upload, choose a PDF: the PDF is the file sent, and no camera preview is visible", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        verdict: "action",
        urgency: "Urgent Action Required",
        noticeTitle: "Income Tax Demand PDF",
        simpleSummary: "Analyzed PDF document.",
        qa: [],
        redFlags: [],
        checklist: [],
      }),
    });
    global.fetch = fetchMock;

    const { container } = render(<App />);

    // 1. Go to Camera tab and wait for lazy component to load
    const cameraTab = screen.getByRole("tab", { name: /scan camera/i });
    fireEvent.click(cameraTab);

    expect(await screen.findByText(/Point your webcam or phone camera/i)).toBeInTheDocument();

    // Simulate capturing a photo using the fallback camera file input
    const cameraFileInput = document.getElementById("camera-fallback-file-input");
    expect(cameraFileInput).toBeInTheDocument();

    const photoFile = new File(["camera-image"], "camera_photo.jpg", { type: "image/jpeg" });
    fireEvent.change(cameraFileInput, { target: { files: [photoFile] } });

    // Preview should appear in Camera tab
    expect(await screen.findByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();

    // 2. Switch to Upload tab
    const uploadTab = screen.getByRole("tab", { name: /upload/i });
    fireEvent.click(uploadTab);

    // Camera preview pane must not be visible in upload tab
    expect(screen.queryByRole("button", { name: /Analyze Document/i })).not.toBeInTheDocument();
    expect(screen.queryByAltText("Scanned Document Preview")).not.toBeInTheDocument();

    // 3. Choose a PDF file in Upload tab
    const uploadInput = container.querySelector('#panel-upload input[type="file"]');
    const pdfFile = new File(["pdf content"], "property_tax.pdf", { type: "application/pdf" });
    fireEvent.change(uploadInput, { target: { files: [pdfFile] } });

    // PDF filename and document icon should be shown
    expect(await screen.findByText("property_tax.pdf")).toBeInTheDocument();
    expect(screen.getByText(/PDF Document/i)).toBeInTheDocument();

    // 4. Click Decode This Now
    const decodeButton = screen.getByRole("button", { name: /Decode This Now/i });
    expect(decodeButton).toBeEnabled();
    fireEvent.click(decodeButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    // Inspect the FormData sent
    const lastCall = fetchMock.mock.calls.find(([url]) => url === "/api/decode");
    expect(lastCall).toBeTruthy();
    const sentBody = lastCall[1].body;
    expect(sentBody instanceof FormData).toBe(true);
    expect(sentBody.get("file").name).toBe("property_tax.pdf");
  });

  it("capture a photo, switch to Paste, type text, decode: the request sends the text, not the photo", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        verdict: "genuine",
        urgency: "No Action Required",
        noticeTitle: "Pasted Notice Text Analysis",
        simpleSummary: "Analyzed pasted text.",
        qa: [],
        redFlags: [],
        checklist: [],
      }),
    });
    global.fetch = fetchMock;

    render(<App />);

    // 1. Go to Camera tab and wait for lazy component
    const cameraTab = screen.getByRole("tab", { name: /scan camera/i });
    fireEvent.click(cameraTab);

    expect(await screen.findByText(/Point your webcam or phone camera/i)).toBeInTheDocument();

    const cameraFileInput = document.getElementById("camera-fallback-file-input");
    const photoFile = new File(["photo data"], "scan.jpg", { type: "image/jpeg" });
    fireEvent.change(cameraFileInput, { target: { files: [photoFile] } });

    expect(await screen.findByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();

    // 2. Switch to Paste tab
    const pasteTab = screen.getByRole("tab", { name: /paste/i });
    fireEvent.click(pasteTab);

    // Camera preview is gone
    expect(screen.queryByRole("button", { name: /Analyze Document/i })).not.toBeInTheDocument();

    // 3. Type text
    const textarea = screen.getByLabelText(/paste/i);
    fireEvent.change(textarea, { target: { value: "Dear Citizen, you have pending taxes of INR 500." } });

    // 4. Click Decode
    const decodeButton = screen.getByRole("button", { name: /Decode This Now/i });
    fireEvent.click(decodeButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const decodeCall = fetchMock.mock.calls.find(([url]) => url === "/api/decode");
    expect(decodeCall).toBeTruthy();
    // Headers must be application/json and body must be JSON containing text, NOT multipart with file
    expect(decodeCall[1].headers["Content-Type"]).toBe("application/json");
    const parsedBody = JSON.parse(decodeCall[1].body);
    expect(parsedBody.text).toBe("Dear Citizen, you have pending taxes of INR 500.");
  });

  it("switch Camera -> Upload -> Camera: no old preview, the camera starts fresh", async () => {
    render(<App />);

    // 1. Switch to Camera tab and wait for lazy component
    const cameraTab = screen.getByRole("tab", { name: /scan camera/i });
    fireEvent.click(cameraTab);

    expect(await screen.findByText(/Point your webcam or phone camera/i)).toBeInTheDocument();

    const cameraFileInput = document.getElementById("camera-fallback-file-input");
    const photoFile = new File(["camera-data"], "captured.jpg", { type: "image/jpeg" });
    fireEvent.change(cameraFileInput, { target: { files: [photoFile] } });

    expect(await screen.findByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();

    // 2. Switch to Upload tab
    const uploadTab = screen.getByRole("tab", { name: /upload/i });
    fireEvent.click(uploadTab);
    expect(screen.queryByRole("button", { name: /Analyze Document/i })).not.toBeInTheDocument();

    // 3. Switch back to Camera tab
    fireEvent.click(cameraTab);

    // Old preview MUST NOT be present; it should be fresh in the launcher state
    expect(screen.queryByRole("button", { name: /Analyze Document/i })).not.toBeInTheDocument();
    expect(screen.queryByAltText("Scanned Document Preview")).not.toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Open Lens Viewfinder/i })).toBeInTheDocument();
  });

  it("switching tabs clears the result and aborts an in-flight request, and a late response is ignored", async () => {
    let resolveSlowFetch;
    const slowFetchPromise = new Promise((resolve) => {
      resolveSlowFetch = resolve;
    });

    const fetchMock = vi.fn().mockImplementation((url) => {
      if (url === "/api/decode") {
        return slowFetchPromise;
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });
    global.fetch = fetchMock;

    render(<App />);

    // 1. Go to Paste tab, enter text, and start decode
    const pasteTab = screen.getByRole("tab", { name: /paste/i });
    fireEvent.click(pasteTab);

    const textarea = screen.getByLabelText(/paste/i);
    fireEvent.change(textarea, { target: { value: "Slow decode request test notice" } });

    const decodeButton = screen.getByRole("button", { name: /Decode This Now/i });
    fireEvent.click(decodeButton);

    // Button shows decoding loading state
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Decoding/i })).toBeInTheDocument();
    });

    // 2. While request is in flight, switch to Upload tab
    const uploadTab = screen.getByRole("tab", { name: /upload/i });
    fireEvent.click(uploadTab);

    // Loading should be reset
    expect(screen.queryByRole("button", { name: /Decoding/i })).not.toBeInTheDocument();

    // 3. Late response resolves now
    act(() => {
      resolveSlowFetch({
        ok: true,
        json: async () => ({
          verdict: "scam",
          urgency: "Urgent Action Required",
          noticeTitle: "Old Late Scam Notice",
          simpleSummary: "This late result must be ignored.",
        }),
      });
    });

    // Result section should NOT be displayed
    expect(screen.queryByText("Old Late Scam Notice")).not.toBeInTheDocument();
    expect(screen.queryByText("This late result must be ignored.")).not.toBeInTheDocument();
  });

  it("accepts mobile PDF uploads with application/octet-stream MIME type or empty type", async () => {
    const fetchMock = vi.fn().mockImplementation((url) => {
      if (url === "/api/decode") {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            verdict: "genuine",
            urgency: "No Action Required",
            noticeTitle: "Hospital Discharge Bill",
            simpleSummary: "Mobile PDF notice successfully decoded.",
            qa: [],
            steps: [],
            requiredDocuments: [],
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });
    global.fetch = fetchMock;

    render(<App />);

    // Upload a PDF with application/octet-stream as common from mobile file pickers
    const uploadInput = screen.getByLabelText(/Upload notice file/i);
    const mobilePdfFile = new File(["%PDF-1.4 mobile content"], "hospital_bill.pdf", {
      type: "application/octet-stream",
    });
    fireEvent.change(uploadInput, { target: { files: [mobilePdfFile] } });

    // Filename and "PDF Document" must be visible
    expect(await screen.findByText("hospital_bill.pdf")).toBeInTheDocument();
    expect(screen.getByText(/PDF Document/i)).toBeInTheDocument();

    // Decode button should be ready
    const decodeBtn = screen.getByRole("button", { name: /Decode This Now/i });
    expect(decodeBtn).toBeEnabled();
    fireEvent.click(decodeBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/decode",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("rejects unsupported file formats with friendly error message", async () => {
    render(<App />);

    const uploadInput = screen.getByLabelText(/Upload notice file/i);
    const invalidFile = new File(["some word doc"], "invoice.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    fireEvent.change(uploadInput, { target: { files: [invalidFile] } });

    expect(
      await screen.findByText(/Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice./i)
    ).toBeInTheDocument();
  });

  describe("Android Google Drive / Cloud Document Provider Quirks", () => {
    it("inferMimeType infers canonical MIME types from extension when type is empty or generic octet-stream", () => {
      expect(inferMimeType({ name: "notice.pdf", type: "" })).toBe("application/pdf");
      expect(inferMimeType({ name: "scanned.PDF", type: "application/octet-stream" })).toBe("application/pdf");
      expect(inferMimeType({ name: "evidence.png", type: "" })).toBe("image/png");
      expect(inferMimeType({ name: "photo.jpg", type: "application/octet-stream" })).toBe("image/jpeg");
      expect(inferMimeType({ name: "photo.jpeg", type: "" })).toBe("image/jpeg");
      expect(inferMimeType({ name: "doc.webp", type: "binary/octet-stream" })).toBe("image/webp");
      expect(inferMimeType({ name: "arbitrary.pdf", type: "application/x-pdf" })).toBe("application/pdf");
    });

    it("materializeNoticeFile resolves cloud streams with missing MIME and missing lastModified", async () => {
      const drivePdf = new File(["%PDF-1.5 cloud stream content"], "google_drive_notice.pdf", {
        type: "",
      });
      // simulate missing lastModified
      Object.defineProperty(drivePdf, "lastModified", { value: 0 });

      const materialized = await materializeNoticeFile(drivePdf);
      expect(materialized.name).toBe("google_drive_notice.pdf");
      expect(materialized.type).toBe("application/pdf");
      expect(materialized.size).toBeGreaterThan(0);
      expect(materialized.lastModified).toBeGreaterThan(0);
    });

    it("materializeNoticeFile rejects empty (0-byte) streams with a helpful message", async () => {
      const emptyDriveFile = new File([], "empty_drive.pdf", { type: "" });
      await expect(materializeNoticeFile(emptyDriveFile)).rejects.toThrow(
        /empty \(0 bytes\).*Google Drive/i
      );
    });

    it("UploadPanel and useNoticeInput handle Google Drive file selection with loading state and materialization", async () => {
      const { result } = renderHook(() => useNoticeInput());

      const driveFile = new File(["%PDF-1.4 tax notice bytes"], "drive_tax_record.pdf", {
        type: "application/octet-stream",
      });

      let success;
      await act(async () => {
        success = await result.current.materializeAndSetFile(driveFile);
      });

      expect(success).toBe(true);
      expect(result.current.file).toBeTruthy();
      expect(result.current.file.name).toBe("drive_tax_record.pdf");
      expect(result.current.file.type).toBe("application/pdf");
      expect(result.current.isReadingFile).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });
});
