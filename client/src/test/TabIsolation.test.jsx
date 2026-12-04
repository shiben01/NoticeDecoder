import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import App from "../App";

const originalFetch = global.fetch;

beforeEach(() => {
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

async function capturePhotoInCameraTab() {
  fireEvent.click(screen.getByRole("tab", { name: /scan camera/i }));
  expect(await screen.findByText(/Point your webcam or phone camera/i)).toBeInTheDocument();
  const cameraInput = document.getElementById("camera-fallback-file-input");
  const photoFile = new File(["camera-data"], "camera_photo.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(cameraInput, { target: { files: [photoFile] } });
  expect(await screen.findByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();
}

it("disables Decode button when empty and resets state on tab switch", async () => {
  render(<App />);
  const decodeBtn = screen.getByRole("button", { name: /Decode This Now/i });
  expect(decodeBtn).toBeDisabled();

  fireEvent.click(screen.getByRole("tab", { name: /paste/i }));
  expect(decodeBtn).toBeDisabled();
  fireEvent.change(await screen.findByLabelText(/paste/i), {
    target: { value: "Urgent notice" },
  });
  expect(decodeBtn).toBeEnabled();

  fireEvent.click(screen.getByRole("tab", { name: /upload/i }));
  expect(decodeBtn).toBeDisabled();
});

it("sends PDF (not prior camera photo) after switching Camera -> Upload -> PDF", async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      verdict: "action",
      noticeTitle: "Tax PDF",
      simpleSummary: "Done.",
    }),
  });
  global.fetch = fetchMock;
  const { container } = render(<App />);

  await capturePhotoInCameraTab();
  fireEvent.click(screen.getByRole("tab", { name: /upload/i }));
  expect(screen.queryByAltText("Scanned Document Preview")).not.toBeInTheDocument();

  const uploadInput = container.querySelector('#panel-upload input[type="file"]');
  const pdfFile = new File(["pdf content"], "property_tax.pdf", {
    type: "application/pdf",
  });
  fireEvent.change(uploadInput, { target: { files: [pdfFile] } });
  expect(await screen.findByText("property_tax.pdf")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const sentBody = fetchMock.mock.calls.find(([u]) => u === "/api/decode")[1].body;
  expect(sentBody instanceof FormData).toBe(true);
  expect(sentBody.get("file").name).toBe("property_tax.pdf");
});

it("sends pasted JSON text (not camera photo) after switching Camera -> Paste", async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      verdict: "genuine",
      noticeTitle: "Pasted",
      simpleSummary: "Done.",
    }),
  });
  global.fetch = fetchMock;
  render(<App />);

  await capturePhotoInCameraTab();
  fireEvent.click(screen.getByRole("tab", { name: /paste/i }));
  expect(screen.queryByRole("button", { name: /Analyze Document/i })).not.toBeInTheDocument();
  fireEvent.change(await screen.findByLabelText(/paste/i), {
    target: { value: "Pending tax INR 500." },
  });
  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));

  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const decodeCall = fetchMock.mock.calls.find(([u]) => u === "/api/decode");
  expect(decodeCall[1].headers["Content-Type"]).toBe("application/json");
  expect(JSON.parse(decodeCall[1].body).text).toBe("Pending tax INR 500.");
});

it("starts Camera tab fresh after Camera -> Upload -> Camera", async () => {
  render(<App />);
  await capturePhotoInCameraTab();
  fireEvent.click(screen.getByRole("tab", { name: /upload/i }));
  fireEvent.click(screen.getByRole("tab", { name: /scan camera/i }));
  expect(screen.queryByAltText("Scanned Document Preview")).not.toBeInTheDocument();
  expect(await screen.findByRole("button", { name: /Open Lens Viewfinder/i })).toBeInTheDocument();
});

it("aborts in-flight decode request on tab switch and ignores late response", async () => {
  let resolveSlowFetch;
  global.fetch = vi.fn().mockImplementation((url) =>
    url === "/api/decode"
      ? new Promise((r) => {
          resolveSlowFetch = r;
        })
      : Promise.resolve({ ok: true, json: async () => ({}) })
  );
  render(<App />);

  fireEvent.click(screen.getByRole("tab", { name: /paste/i }));
  fireEvent.change(screen.getByLabelText(/paste/i), {
    target: { value: "Slow notice" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /Decoding/i })).toBeInTheDocument()
  );

  fireEvent.click(screen.getByRole("tab", { name: /upload/i }));
  expect(screen.queryByRole("button", { name: /Decoding/i })).not.toBeInTheDocument();

  act(() => {
    resolveSlowFetch({
      ok: true,
      json: async () => ({ verdict: "scam", noticeTitle: "Old Late Scam" }),
    });
  });
  expect(screen.queryByText("Old Late Scam")).not.toBeInTheDocument();
});

it("accepts mobile octet-stream PDFs and rejects invalid extensions cleanly", async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      verdict: "genuine",
      urgency: "No Action Required",
      noticeTitle: "Hospital Bill",
      simpleSummary: "Ok.",
    }),
  });
  render(<App />);
  const uploadInput = screen.getByLabelText(/Upload notice file/i);

  const mobilePdf = new File(["%PDF-1.4 mobile"], "hospital_bill.pdf", {
    type: "application/octet-stream",
  });
  fireEvent.change(uploadInput, { target: { files: [mobilePdf] } });
  expect(await screen.findByText("hospital_bill.pdf")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/decode",
      expect.objectContaining({ method: "POST" })
    )
  );

  const invalid = new File(["doc"], "invoice.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  fireEvent.change(uploadInput, { target: { files: [invalid] } });
  expect(
    await screen.findByText(
      /Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice./i
    )
  ).toBeInTheDocument();
});
