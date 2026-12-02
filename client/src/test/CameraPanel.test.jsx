import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import CameraPanel from "../components/CameraPanel";
import { TRANSLATIONS } from "../translations";
import { createMockStream, mockMediaDevices } from "./fixtures/cameraMocks.js";

const t = TRANSLATIONS.en;
const originalMediaDevices = navigator.mediaDevices;

beforeEach(() => {
  HTMLVideoElement.prototype.play = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", {
    value: originalMediaDevices,
    writable: true,
    configurable: true,
  });
  vi.restoreAllMocks();
});

it("keeps <video> element mounted in DOM in idle state", () => {
  const { container } = render(
    <CameraPanel
      t={t}
      onCaptureFile={() => {}}
      onAnalyze={() => {}}
      onSwitchToUpload={() => {}}
      autoStart={false}
    />
  );
  expect(container.querySelector("video")).toBeInTheDocument();
});

it("opens camera on click, shows diagnostics, and allows camera switching", async () => {
  const stream = createMockStream("Facetime HD Camera", "cam-face");
  mockMediaDevices(vi.fn().mockResolvedValue(stream), [
    { kind: "videoinput", deviceId: "cam-face", label: "Facetime HD Camera" },
    { kind: "videoinput", deviceId: "cam-usb", label: "External USB Camera" },
  ]);

  render(
    <CameraPanel
      t={t}
      onCaptureFile={() => {}}
      onAnalyze={() => {}}
      onSwitchToUpload={() => {}}
      autoStart={false}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: /Open Lens Viewfinder/i }));

  expect(await screen.findByText(/Capture Document/i)).toBeInTheDocument();
  expect(await screen.findByText(/Camera: Facetime HD Camera/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Switch camera/i })).toBeInTheDocument();
});

it("shows actionable error screen and photo fallback when camera is busy", async () => {
  mockMediaDevices(
    vi.fn().mockRejectedValue(Object.assign(new Error("Device busy"), { name: "NotReadableError" }))
  );
  render(
    <CameraPanel
      t={t}
      onCaptureFile={() => {}}
      onAnalyze={() => {}}
      onSwitchToUpload={() => {}}
      autoStart={false}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: /Open Lens Viewfinder/i }));

  expect(await screen.findByText(/Camera is in use by another application/i)).toBeInTheDocument();
  expect(screen.getByText(/Another app is using the camera/i)).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /Take a photo with your phone camera/i })
  ).toBeInTheDocument();
});

it("routes native photo fallback input directly to preview step", () => {
  const onCaptureFileMock = vi.fn();
  render(
    <CameraPanel
      t={t}
      onCaptureFile={onCaptureFileMock}
      onAnalyze={() => {}}
      onSwitchToUpload={() => {}}
      autoStart={false}
    />
  );
  const fileInput = document.getElementById("camera-fallback-file-input");
  const mockFile = new File(["dummy content"], "my_photo.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(fileInput, { target: { files: [mockFile] } });

  expect(onCaptureFileMock).toHaveBeenCalledWith(mockFile);
  expect(screen.getByRole("button", { name: /Analyze Document/i })).toBeInTheDocument();
  expect(screen.getByText(/Scan Again \/ Retake/i)).toBeInTheDocument();
});
