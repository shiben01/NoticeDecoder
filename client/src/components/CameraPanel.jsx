import React, { useState, useRef, useEffect, useCallback } from "react";
import { useCameraScanner } from "../hooks/useCameraScanner";
import {
  detectDocumentBoundary,
  checkDocumentStability,
} from "../utils/documentDetector";

function getErrorDetails(code, t) {
  switch (code) {
    case "DENIED":
      return {
        title: t.cameraDenied || "Camera permission was denied.",
        fix:
          t.errDenied ||
          "Camera is blocked. Click the camera or lock icon in your address bar, set Camera to Allow, and reload. Also check Windows Settings > Privacy & security > Camera.",
      };
    case "BUSY":
      return {
        title: t.cameraInUse || "Camera is in use by another application.",
        fix:
          t.errBusy ||
          "Another app is using the camera (Zoom, Teams, Camera app, or another browser tab). Close it and retry.",
      };
    case "NO_CAMERA":
      return {
        title: t.cameraNotFound || "No camera found on this device.",
        fix:
          t.errNoCamera ||
          "No camera found on this device. Please connect a webcam or use the photo upload option.",
      };
    case "INSECURE":
      return {
        title: t.cameraInsecure || "Secure connection required.",
        fix:
          t.errInsecure ||
          "Camera only works over a secure connection (HTTPS or http://localhost).",
      };
    case "TIMEOUT":
      return {
        title: "Camera request timed out.",
        fix:
          t.errTimeout ||
          "Camera request timed out. Try 'Switch camera', close other apps, or reload the page.",
      };
    case "NO_FRAMES":
      return {
        title: t.blackFrameDetected || "No camera picture received.",
        fix:
          t.errNoFrames ||
          "The camera started, but no picture came through. Try 'Switch camera', close other apps, or reload the page.",
      };
    case "ENDED":
      return {
        title: "Camera disconnected.",
        fix:
          t.errEnded ||
          "Camera stream was disconnected. Please check your camera and retry.",
      };
    default:
      return {
        title: t.cameraDenied || "Camera unavailable.",
        fix:
          t.cameraTroubleshoot ||
          "Likely fixes: Close other apps using the camera, check browser and Windows camera permissions, or try another camera.",
      };
  }
}

export default function CameraPanel({
  noticeInput,
  t,
  onCaptureFile,
  onAnalyze,
  onSwitchToUpload,
  autoStart = false,
}) {
  const {
    videoRef,
    status,
    errorCode,
    devices,
    activeLabel,
    resolution,
    start,
    stop,
    capture,
    resumeTap,
  } = useCameraScanner();

  // Document detection & boundary states
  const [detectedBounds, setDetectedBounds] = useState(null);
  const [isDocumentReady, setIsDocumentReady] = useState(false);
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true);
  const autoCaptureEnabledRef = useRef(autoCaptureEnabled);
  const [enhanceEnabled, setEnhanceEnabled] = useState(true);

  // Capture preview & notification states
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);
  const capturedPreviewUrl = noticeInput ? noticeInput.previewUrl : localPreviewUrl;
  const [captureToast, setCaptureToast] = useState(null);
  const [isCapturingFlash, setIsCapturingFlash] = useState(false);

  const fileInputRef = useRef(null);
  const isCapturingRef = useRef(false);
  const detectionLoopRef = useRef(null);
  const offscreenCanvasRef = useRef(null);
  const historyWindowRef = useRef([]);

  // Register file input with noticeInput
  useEffect(() => {
    if (noticeInput?.registerFileInput && fileInputRef.current) {
      noticeInput.registerFileInput(fileInputRef.current);
    }
    return () => {
      if (noticeInput?.unregisterFileInput && fileInputRef.current) {
        noticeInput.unregisterFileInput(fileInputRef.current);
      }
    };
  }, [noticeInput]);

  // Register camera stop with noticeInput
  useEffect(() => {
    if (noticeInput?.registerCameraStop) {
      noticeInput.registerCameraStop(stop);
      return () => {
        noticeInput.registerCameraStop(null);
      };
    }
  }, [noticeInput, stop]);

  // Keep autoCaptureEnabledRef in sync
  useEffect(() => {
    autoCaptureEnabledRef.current = autoCaptureEnabled;
  }, [autoCaptureEnabled]);

  // Auto-start camera on mount if requested
  useEffect(() => {
    if (autoStart && status === "idle") {
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  // Clean up object URLs on unmount when noticeInput is not used
  const previewUrlRef = useRef(capturedPreviewUrl);
  useEffect(() => {
    previewUrlRef.current = capturedPreviewUrl;
  }, [capturedPreviewUrl]);

  useEffect(() => {
    return () => {
      if (!noticeInput && previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [noticeInput]);

  // Capture Document execution
  const executeCapture = useCallback(
    async (boundsToCrop = null) => {
      if (isCapturingRef.current) return;
      isCapturingRef.current = true;
      setIsCapturingFlash(true);
      setTimeout(() => setIsCapturingFlash(false), 200);

      const blob = await capture(boundsToCrop, enhanceEnabled);
      if (!blob) {
        isCapturingRef.current = false;
        setCaptureToast(
          t.blackFrameToast ||
            "The camera picture is black, please check your camera."
        );
        setTimeout(() => setCaptureToast(null), 3500);
        return;
      }

      const capturedFile = new File(
        [blob],
        `scanned_notice_${Date.now()}.jpg`,
        {
          type: "image/jpeg",
        }
      );

      if (noticeInput) {
        noticeInput.setCameraPhoto(capturedFile);
      } else {
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const previewUrl = URL.createObjectURL(blob);
        setLocalPreviewUrl(previewUrl);
      }

      if (onCaptureFile) {
        onCaptureFile(capturedFile);
      }

      stop();
      isCapturingRef.current = false;
    },
    [capture, enhanceEnabled, noticeInput, onCaptureFile, stop, t]
  );

  // Live document boundary detection loop
  useEffect(() => {
    if (status !== "live" || capturedPreviewUrl) {
      if (detectionLoopRef.current) {
        clearInterval(detectionLoopRef.current);
        detectionLoopRef.current = null;
      }
      return;
    }

    const offCanvas =
      offscreenCanvasRef.current || document.createElement("canvas");
    offscreenCanvasRef.current = offCanvas;
    const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });

    detectionLoopRef.current = setInterval(() => {
      if (!videoRef.current || isCapturingRef.current) return;
      const v = videoRef.current;
      if (v.readyState < 2 || !v.videoWidth) return;

      try {
        const result = detectDocumentBoundary(offCanvas, offCtx, v);
        if (result.detected && result.bounds) {
          setDetectedBounds(result.bounds);
          historyWindowRef.current.push(result);
          if (historyWindowRef.current.length > 5) {
            historyWindowRef.current.shift();
          }

          const stability = checkDocumentStability(historyWindowRef.current, 5);
          if (stability.isSteady) {
            setIsDocumentReady(true);
            if (autoCaptureEnabledRef.current && !isCapturingRef.current) {
              executeCapture(result.bounds);
            }
          } else {
            setIsDocumentReady(false);
          }
        } else {
          historyWindowRef.current = [];
          setDetectedBounds(null);
          setIsDocumentReady(false);
        }
      } catch (err) {
        console.warn("Boundary detection tick error:", err);
      }
    }, 180);

    return () => {
      if (detectionLoopRef.current) {
        clearInterval(detectionLoopRef.current);
        detectionLoopRef.current = null;
      }
    };
  }, [capturedPreviewUrl, executeCapture, status, videoRef]);

  // Handle retake scan
  const handleRetakeScan = () => {
    if (noticeInput) {
      noticeInput.clearCapture();
    } else if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setDetectedBounds(null);
    setIsDocumentReady(false);
    historyWindowRef.current = [];
    start();
  };

  // Switch camera when multiple devices exist
  const handleSwitchCamera = () => {
    if (devices.length <= 1) return;
    const currentIdx = devices.findIndex((d) => d.label === activeLabel);
    const nextIdx = (currentIdx + 1) % devices.length;
    const nextDevice = devices[nextIdx];
    if (nextDevice?.deviceId) {
      start(nextDevice.deviceId);
    }
  };

  // Native phone camera / file fallback input handler
  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (noticeInput) {
      noticeInput.setCameraPhoto(file);
    } else {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const previewUrl = URL.createObjectURL(file);
      setLocalPreviewUrl(previewUrl);
    }

    if (onCaptureFile) {
      onCaptureFile(file);
    }
    stop();
    e.target.value = "";
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const errorDetails = errorCode ? getErrorDetails(errorCode, t) : null;

  return (
    <div
      className="p-4 md:p-6 rounded-2xl bg-[#080d21] border border-sky-400/20 text-center space-y-4"
      id="panel-camera"
    >
      {/* Hidden native camera / file picker fallback input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInputChange}
        className="hidden"
        id="camera-fallback-file-input"
      />

      {/* State A: Captured Document Preview */}
      {capturedPreviewUrl ? (
        <div
          className="space-y-4 max-w-xl mx-auto text-center"
          id="captured-preview-pane"
        >
          <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400/70 bg-black aspect-video flex items-center justify-center shadow-[0_0_35px_rgba(16,185,129,0.3)]">
            <img
              src={capturedPreviewUrl}
              alt="Scanned Document Preview"
              className="w-full h-full object-contain"
            />
            {/* Google Scanner Framing Reticle Overlay */}
            <div className="absolute inset-3 border-2 border-dashed border-emerald-400/60 rounded-xl pointer-events-none"></div>

            <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-400 text-emerald-300 font-label-sm text-label-sm font-semibold flex items-center gap-1.5 shadow-md">
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                verified
              </span>
              <span>{t.documentDetected || "Document Locked"}</span>
            </div>
          </div>

          <p className="text-sm font-body-md text-slate-300">
            {t.capturedDocReady ||
              "Document captured cleanly. Click Analyze Document to proceed."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              id="analyze-doc-btn"
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 text-white font-label-md text-label-md font-bold shadow-[0_0_25px_rgba(14,165,233,0.4)] transition-all cursor-pointer scale-105"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span>{t.analyzeDocumentBtn || "Analyze Document"}</span>
            </button>

            <button
              type="button"
              id="retake-doc-btn"
              onClick={handleRetakeScan}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/15 text-slate-300 font-label-md text-label-md transition-all border border-white/10 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                replay
              </span>
              <span>{t.retakeScanBtn || "Scan Again / Retake"}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Viewport Frame with ALWAYS mounted <video> element */}
          <div
            className={`relative rounded-2xl overflow-hidden border-2 border-sky-400/50 bg-black aspect-video flex items-center justify-center shadow-[0_0_30px_rgba(14,165,233,0.3)] group max-w-xl mx-auto ${
              status === "live" ? "block" : "hidden"
            }`}
          >
            {/* The persistent <video> element */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            ></video>

            {/* Shutter flash animation on capture */}
            {isCapturingFlash && (
              <div className="absolute inset-0 bg-white/95 z-40 animate-ping pointer-events-none"></div>
            )}

            {/* Real Detected Document Bounding Box (Google Scanner style) */}
            {detectedBounds ? (
              <div
                style={{
                  top: `${detectedBounds.y}%`,
                  left: `${detectedBounds.x}%`,
                  width: `${detectedBounds.width}%`,
                  height: `${detectedBounds.height}%`,
                }}
                className="absolute border-2 border-emerald-400 rounded-lg pointer-events-none z-20 shadow-[0_0_25px_rgba(16,185,129,0.6)] bg-emerald-400/[0.08] transition-all duration-150"
              >
                <div className="absolute -top-1.5 -left-1.5 w-4 h-4 border-t-3 border-l-3 border-emerald-300 rounded-tl"></div>
                <div className="absolute -top-1.5 -right-1.5 w-4 h-4 border-t-3 border-r-3 border-emerald-300 rounded-tr"></div>
                <div className="absolute -bottom-1.5 -left-1.5 w-4 h-4 border-b-3 border-l-3 border-emerald-300 rounded-bl"></div>
                <div className="absolute -bottom-1.5 -right-1.5 w-4 h-4 border-b-3 border-r-3 border-emerald-300 rounded-br"></div>
              </div>
            ) : (
              /* Centering guide when looking for document */
              <div className="absolute inset-8 border-2 border-dashed border-cyan-400/35 rounded-xl pointer-events-none z-10 flex items-center justify-center">
                <span
                  className="material-symbols-outlined text-cyan-400/30 text-[48px]"
                  aria-hidden="true"
                >
                  crop_free
                </span>
              </div>
            )}

            {/* Status Pill */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-max max-w-[90%]">
              {detectedBounds ? (
                <div className="px-4 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-400 text-emerald-200 font-label-sm text-label-sm flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.5)] backdrop-blur-md">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="font-semibold">
                    {t.documentDetected || "Document Boundary Locked"}
                  </span>
                  <span className="text-xs text-emerald-300 opacity-90 hidden sm:inline">
                    {isDocumentReady
                      ? t.autoCaptureNotice || "Holding steady..."
                      : "Hold steady"}
                  </span>
                </div>
              ) : (
                <div className="px-3.5 py-1.5 rounded-full bg-black/80 border border-sky-400/40 text-cyan-200 font-label-sm text-label-sm flex items-center gap-2 backdrop-blur-md">
                  <span
                    className="material-symbols-outlined text-[16px] text-cyan-400 animate-spin"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <span>
                    {t.alignDocument ||
                      "Position certificate or letter inside frame"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Toast Alert */}
          {captureToast && (
            <div
              role="alert"
              className="px-4 py-2.5 rounded-xl bg-rose-500 text-white font-label-md text-sm font-semibold shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-fade-in flex items-center justify-center gap-2 max-w-md mx-auto"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                warning
              </span>
              <span>{captureToast}</span>
            </div>
          )}

          {/* State B: Live Controls & Diagnostics */}
          {status === "live" && (
            <div className="space-y-4 max-w-xl mx-auto">
              <div
                id="camera-diagnostics-info"
                className="text-xs font-mono text-slate-400 text-center tracking-tight"
              >
                Camera: {activeLabel || "Integrated Camera"}
                {resolution ? `, ${resolution}` : ""}
              </div>

              {/* Tip under viewfinder */}
              <p className="text-xs text-slate-400 text-center">
                {t.cameraTip ||
                  "Place the paper flat, in good light, and hold steady."}
              </p>

              {/* Actions Bar */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => executeCapture(detectedBounds)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-label-md text-label-md font-bold shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    photo_camera
                  </span>
                  <span>{t.manualCaptureBtn || "Capture Document"}</span>
                </button>

                {devices.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    aria-label={t.switchCamera || "Switch camera"}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      cameraswitch
                    </span>
                    <span>{t.switchCamera || "Switch camera"}</span>
                  </button>
                )}

                {/* Enhance toggle */}
                <button
                  type="button"
                  onClick={() => setEnhanceEnabled(!enhanceEnabled)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-label-sm font-label-sm transition-all border cursor-pointer ${
                    enhanceEnabled
                      ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
                      : "bg-white/[0.06] border-white/10 text-slate-400"
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    auto_fix_high
                  </span>
                  <span>
                    {enhanceEnabled
                      ? t.enhanceToggleOn || "Enhance: ON"
                      : t.enhanceToggleOff || "Enhance: OFF"}
                  </span>
                </button>

                {/* Auto-Lock toggle */}
                <button
                  type="button"
                  onClick={() => setAutoCaptureEnabled(!autoCaptureEnabled)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-label-sm font-label-sm transition-all border cursor-pointer ${
                    autoCaptureEnabled
                      ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-300"
                      : "bg-white/[0.06] border-white/10 text-slate-400"
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    {autoCaptureEnabled ? "lock" : "lock_open"}
                  </span>
                  <span>
                    {autoCaptureEnabled ? "Auto-Lock: ON" : "Auto-Lock: OFF"}
                  </span>
                </button>

                {/* Native photo upload fallback button */}
                <button
                  type="button"
                  onClick={triggerFileInput}
                  title={t.takePhotoFallback}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    file_upload
                  </span>
                  <span>Upload / Photo</span>
                </button>

                <button
                  type="button"
                  onClick={stop}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    cancel
                  </span>
                  <span>{t.closeLens || "Close Camera"}</span>
                </button>
              </div>
            </div>
          )}

          {/* State C: Starting Spinner */}
          {status === "starting" && (
            <div className="py-12 space-y-4 max-w-md mx-auto">
              <div className="w-12 h-12 border-3 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="font-semibold text-sky-200">
                {t.startingCamera || "Starting camera..."}
              </p>
              <button
                type="button"
                onClick={stop}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {/* State D: Autoplay Blocked Needs-Tap */}
          {status === "needs-tap" && (
            <div className="py-10 space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 mx-auto">
                <span
                  className="material-symbols-outlined text-[36px]"
                  aria-hidden="true"
                >
                  play_arrow
                </span>
              </div>
              <p className="text-white font-semibold">
                {t.tapToStartPreview || "Tap to start camera preview"}
              </p>
              <button
                type="button"
                onClick={resumeTap}
                className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm shadow-lg flex items-center gap-2 mx-auto cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  play_arrow
                </span>
                <span>{t.tapToStartPreview || "Tap to start camera preview"}</span>
              </button>
            </div>
          )}

          {/* State E: Error Screen with Actionable Fix & Phone Camera Fallback */}
          {status === "error" && errorDetails && (
            <div className="space-y-4 py-4 max-w-md mx-auto">
              <div
                role="alert"
                className="p-4 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-sm space-y-2.5 text-left"
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-rose-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">
                      {errorDetails.title}
                    </p>
                    <p className="text-xs text-rose-300/90 leading-relaxed">
                      {errorDetails.fix}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => start()}
                    className="px-4 py-2 rounded-lg bg-rose-500/30 hover:bg-rose-500/50 border border-rose-400/40 text-xs font-semibold text-rose-100 cursor-pointer"
                  >
                    {t.retryCamera || "Retry Camera"}
                  </button>

                  {devices.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      className="px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-200 cursor-pointer"
                    >
                      {t.switchCamera || "Try Other Camera"}
                    </button>
                  )}
                </div>
              </div>

              {/* Big phone camera / file fallback button */}
              <button
                type="button"
                id="camera-error-fallback-btn"
                onClick={triggerFileInput}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-label-md text-sm font-bold shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  aria-hidden="true"
                >
                  add_a_photo
                </span>
                <span>
                  {t.takePhotoFallback ||
                    "Take a photo with your phone camera / Upload a photo"}
                </span>
              </button>

              <button
                type="button"
                onClick={onSwitchToUpload}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                Upload File Instead
              </button>
            </div>
          )}

          {/* State F: Idle Launcher */}
          {status === "idle" && (
            <div className="space-y-4 py-4 max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-sky-500/20 to-blue-600/30 border border-sky-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(56,189,248,0.25)]">
                <span
                  className="material-symbols-outlined text-[36px]"
                  aria-hidden="true"
                >
                  photo_camera_front
                </span>
              </div>
              <p className="font-headline-sm text-headline-sm text-white font-bold">
                {t.cameraTitle || "Point your webcam or phone camera at the letter"}
              </p>
              <p className="font-body-md text-body-md text-slate-300 leading-relaxed">
                {t.cameraSubtitle ||
                  "Ensure the document reference number, heading, and dates are illuminated and clearly in frame."}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => start()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 text-white font-label-md text-label-md font-bold shadow-[0_0_20px_rgba(14,165,233,0.35)] transition-all cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                  >
                    videocam
                  </span>
                  <span>{t.openLens || "Open Lens Viewfinder"}</span>
                </button>

                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/15 text-slate-200 font-label-md text-label-md transition-all border border-white/15 cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined text-[20px] text-cyan-400"
                    aria-hidden="true"
                  >
                    add_a_photo
                  </span>
                  <span>
                    {t.takePhotoFallback || "Take a photo / Upload"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
