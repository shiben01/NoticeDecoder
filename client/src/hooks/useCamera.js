import { useState, useRef, useEffect, useCallback } from "react";
import {
  detectDocumentBoundary,
  checkDocumentStability,
} from "../utils/documentDetector";
import {
  filterAndRankCameras,
  analyzeCanvasLuminance,
  getCameraErrorMessage,
  isIRCamera,
} from "../utils/cameraUtils";

const CAMERA_STORAGE_KEY = "notice_decoder_camera_device_id";

export function useCamera({ onCaptureFile, t = {} }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [captureToast, setCaptureToast] = useState(null);

  // Camera devices and resolution
  const [availableCameras, setAvailableCameras] = useState([]);
  const [activeCameraLabel, setActiveCameraLabel] = useState("");
  const [resolution, setResolution] = useState({ width: 0, height: 0 });
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Document detection & boundary states
  const [detectedBounds, setDetectedBounds] = useState(null);
  const [isDocumentReady, setIsDocumentReady] = useState(false);
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true);
  const [isCapturingFlash, setIsCapturingFlash] = useState(false);

  // Captured document preview states
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState(null);
  const [capturedDocumentFile, setCapturedDocumentFile] = useState(null);

  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const currentDeviceIdRef = useRef(null);
  const startRequestIdRef = useRef(0);
  const detectionLoopRef = useRef(null);
  const offscreenCanvasRef = useRef(null);
  const blackCheckCanvasRef = useRef(null);
  const blackCheckTimerRef = useRef(null);
  const blackCheckIntervalRef = useRef(null);
  const blackAttemptedDevicesRef = useRef(new Set());
  const historyWindowRef = useRef([]);
  const isCapturingRef = useRef(false);
  const autoCaptureEnabledRef = useRef(autoCaptureEnabled);
  const cameraActiveRef = useRef(false);
  const wasActiveBeforeHiddenRef = useRef(false);
  const capturedPreviewUrlRef = useRef(null);
  const startCameraRef = useRef(null);
  const handleBlackDetectedRef = useRef(null);
  const unmountedRef = useRef(false);
  const onCaptureFileRef = useRef(onCaptureFile);
  const tRef = useRef(t);
  const captureDocumentToPreviewRef = useRef(null);
  const startDocumentDetectionLoopRef = useRef(null);

  // Keep callback and translation refs up to date
  useEffect(() => {
    onCaptureFileRef.current = onCaptureFile;
  }, [onCaptureFile]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  // Mirror autoCaptureEnabled state to ref
  useEffect(() => {
    autoCaptureEnabledRef.current = autoCaptureEnabled;
  }, [autoCaptureEnabled]);

  // Mirror cameraActive state to ref
  useEffect(() => {
    cameraActiveRef.current = cameraActive;
  }, [cameraActive]);

  // Mirror captured preview URL to ref for clean disposal
  useEffect(() => {
    capturedPreviewUrlRef.current = capturedPreviewUrl;
  }, [capturedPreviewUrl]);

  // Stop camera media tracks cleanly
  const stopCameraStream = useCallback(() => {
    if (detectionLoopRef.current) {
      clearInterval(detectionLoopRef.current);
      detectionLoopRef.current = null;
    }
    if (blackCheckTimerRef.current) {
      clearTimeout(blackCheckTimerRef.current);
      blackCheckTimerRef.current = null;
    }
    if (blackCheckIntervalRef.current) {
      clearInterval(blackCheckIntervalRef.current);
      blackCheckIntervalRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          /* ignore track stop error */
        }
      });
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraLoading(false);
    setAutoplayBlocked(false);
    setDetectedBounds(null);
    setIsDocumentReady(false);
    historyWindowRef.current = [];
    isCapturingRef.current = false;
  }, []);

  // Capture high-res frame into Preview mode (Explicit Analyze Document step)
  const captureDocumentToPreview = useCallback(() => {
    if (isCapturingRef.current || !videoRef.current) return;
    const video = videoRef.current;
    if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return;

    isCapturingRef.current = true;
    setIsCapturingFlash(true);
    setTimeout(() => setIsCapturingFlash(false), 220);

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Black frame check on capture!
    const { isBlack } = analyzeCanvasLuminance(canvas, ctx);
    if (isBlack) {
      isCapturingRef.current = false;
      setCaptureToast(
        tRef.current?.blackFrameToast ||
          "The camera picture is black, please check your camera."
      );
      setTimeout(() => setCaptureToast(null), 3500);
      return; // Do NOT close camera or replace viewfinder! Stay in live camera.
    }

    if (detectionLoopRef.current) {
      clearInterval(detectionLoopRef.current);
      detectionLoopRef.current = null;
    }
    if (blackCheckTimerRef.current) {
      clearTimeout(blackCheckTimerRef.current);
      blackCheckTimerRef.current = null;
    }
    if (blackCheckIntervalRef.current) {
      clearInterval(blackCheckIntervalRef.current);
      blackCheckIntervalRef.current = null;
    }

    canvas.toBlob(
      (blob) => {
        if (blob) {
          if (capturedPreviewUrlRef.current) {
            URL.revokeObjectURL(capturedPreviewUrlRef.current);
            capturedPreviewUrlRef.current = null;
          }
          const previewUrl = URL.createObjectURL(blob);
          const capturedFile = new File(
            [blob],
            `scanned_notice_${Date.now()}.jpg`,
            {
              type: "image/jpeg",
            }
          );

          setCapturedPreviewUrl(previewUrl);
          setCapturedDocumentFile(capturedFile);
          if (onCaptureFileRef.current) {
            onCaptureFileRef.current(capturedFile);
          }

          stopCameraStream();
        }
        isCapturingRef.current = false;
      },
      "image/jpeg",
      0.95
    );
  }, [stopCameraStream]);

  useEffect(() => {
    captureDocumentToPreviewRef.current = captureDocumentToPreview;
  }, [captureDocumentToPreview]);

  // Real-time Document Boundary & Stability Detection loop
  const startDocumentDetectionLoop = useCallback(() => {
    if (detectionLoopRef.current) {
      clearInterval(detectionLoopRef.current);
    }

    const offscreenCanvas =
      offscreenCanvasRef.current || document.createElement("canvas");
    offscreenCanvasRef.current = offscreenCanvas;
    const offCtx = offscreenCanvas.getContext("2d", {
      willReadFrequently: true,
    });

    detectionLoopRef.current = setInterval(() => {
      if (!videoRef.current || isCapturingRef.current) return;
      const video = videoRef.current;

      if (video.readyState < 2 || !video.videoWidth) return;

      try {
        const result = detectDocumentBoundary(offscreenCanvas, offCtx, video);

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
              // Safety check: ensure frame is not black before auto-capturing
              const { isBlack } = analyzeCanvasLuminance(offscreenCanvas, offCtx);
              if (!isBlack) {
                captureDocumentToPreviewRef.current?.();
              }
            }
          } else {
            setIsDocumentReady(false);
          }
        } else {
          historyWindowRef.current = [];
          setDetectedBounds(null);
          setIsDocumentReady(false);
        }
      } catch (e) {
        console.warn("Document detection frame error:", e);
      }
    }, 180);
  }, []);

  useEffect(() => {
    startDocumentDetectionLoopRef.current = startDocumentDetectionLoop;
  }, [startDocumentDetectionLoop]);

  // Black frame checker with auto-recovery to next camera
  const startBlackFrameCheck = useCallback(
    (onBlackDetected) => {
      if (blackCheckTimerRef.current) clearTimeout(blackCheckTimerRef.current);
      if (blackCheckIntervalRef.current) clearInterval(blackCheckIntervalRef.current);

      const checkCanvas =
        blackCheckCanvasRef.current || document.createElement("canvas");
      blackCheckCanvasRef.current = checkCanvas;
      const checkCtx = checkCanvas.getContext("2d", { willReadFrequently: true });

      // Start 2.5s after video begins playing to allow camera auto-exposure to stabilize
      blackCheckTimerRef.current = setTimeout(() => {
        let consecutiveBlackCount = 0;
        let checksDone = 0;

        blackCheckIntervalRef.current = setInterval(() => {
          if (!videoRef.current || !mediaStreamRef.current) {
            if (blackCheckIntervalRef.current) {
              clearInterval(blackCheckIntervalRef.current);
            }
            return;
          }

          const video = videoRef.current;
          if (video.readyState < 2 || !video.videoWidth) return;

          checksDone++;
          const { isBlack } = analyzeCanvasLuminance(checkCanvas, checkCtx, video);

          if (isBlack) {
            consecutiveBlackCount++;
            if (consecutiveBlackCount >= 4) {
              clearInterval(blackCheckIntervalRef.current);
              blackCheckIntervalRef.current = null;
              if (onBlackDetected) onBlackDetected();
            }
          } else {
            consecutiveBlackCount = 0;
            // Frame is verified valid, stop black-check polling after passing checks
            if (checksDone >= 3) {
              clearInterval(blackCheckIntervalRef.current);
              blackCheckIntervalRef.current = null;
            }
          }
        }, 300);
      }, 2500);
    },
    []
  );

  // Attach stream to video node with loadedmetadata and playback handling
  const attachStreamToVideo = useCallback(
    (video, stream, onBlackDetected) => {
      if (!video || !stream) return;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;

      const triggerPlayback = () => {
        if (video.videoWidth && video.videoHeight) {
          setResolution({
            width: video.videoWidth,
            height: video.videoHeight,
          });
        }
        const p = video.play();
        if (p !== undefined) {
          p.then(() => {
            setAutoplayBlocked(false);
            if (video.videoWidth && video.videoHeight) {
              setResolution({
                width: video.videoWidth,
                height: video.videoHeight,
              });
            }
            startBlackFrameCheck(onBlackDetected);
          }).catch((err) => {
            console.warn("Video play was prevented by browser policy:", err);
            setAutoplayBlocked(true);
          });
        }
      };

      video.onloadedmetadata = () => {
        triggerPlayback();
      };

      video.oncanplay = () => {
        triggerPlayback();
      };

      // Call immediately as well to avoid pause deadlock in Chrome/Brave
      triggerPlayback();
    },
    [startBlackFrameCheck]
  );

  // Start live camera stream
  const startCamera = useCallback(
    async (desiredDeviceId = null) => {
      const requestId = ++startRequestIdRef.current;

      // 1. First stop any existing stream and reset state
      stopCameraStream();

      setCameraError(null);
      setCameraLoading(true);
      setAutoplayBlocked(false);
      setDetectedBounds(null);
      setIsDocumentReady(false);
      historyWindowRef.current = [];
      isCapturingRef.current = false;

      if (capturedPreviewUrlRef.current) {
        URL.revokeObjectURL(capturedPreviewUrlRef.current);
        capturedPreviewUrlRef.current = null;
        setCapturedPreviewUrl(null);
        setCapturedDocumentFile(null);
      }

      // Security & Support check
      if (typeof window !== "undefined" && !window.isSecureContext) {
        setCameraLoading(false);
        setCameraError(
          tRef.current?.cameraInsecure ||
            "Camera access requires a secure connection (HTTPS or localhost)."
        );
        return;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator?.mediaDevices?.getUserMedia
      ) {
        setCameraLoading(false);
        setCameraError(
          tRef.current?.cameraInsecure ||
            "Camera access is not supported by your browser or connection."
        );
        return;
      }

      // Target device selection: use ideal so if deviceId changed/unplugged, browser doesn't throw OverconstrainedError
      let targetDeviceId = desiredDeviceId;
      if (!targetDeviceId && typeof sessionStorage !== "undefined") {
        targetDeviceId = sessionStorage.getItem(CAMERA_STORAGE_KEY) || null;
      }

      // If no stored/desired deviceId, inspect enumerated devices to pick best non-IR camera upfront
      if (!targetDeviceId && typeof navigator !== "undefined" && navigator?.mediaDevices?.enumerateDevices) {
        try {
          const preDevices = await navigator.mediaDevices.enumerateDevices();
          const ranked = filterAndRankCameras(preDevices);
          if (ranked.length > 0 && ranked[0].deviceId && ranked[0].label) {
            targetDeviceId = ranked[0].deviceId;
          }
        } catch {
          // ignore enumeration error before permission
        }
      }

      const isMobile =
        typeof navigator !== "undefined" &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");

      // Constraints: prefer 1280x720. On mobile prefer environment/rear camera; on desktop/laptop prefer default RGB webcam
      let constraints;
      if (targetDeviceId) {
        constraints = {
          video: {
            deviceId: desiredDeviceId
              ? { exact: targetDeviceId }
              : { ideal: targetDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        };
      } else if (isMobile) {
        constraints = {
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        };
      } else {
        constraints = {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        };
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err1) {
        if (unmountedRef.current || requestId !== startRequestIdRef.current) return;

        // If error is permission-related, do not retry constraints
        const name = err1.name || "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraLoading(false);
          setCameraError(getCameraErrorMessage(err1, tRef.current));
          return;
        }

        // Retry with pure default video constraint and clean up any stale storage
        try {
          console.warn("Retrying camera with fallback constraints...", err1);
          if (typeof sessionStorage !== "undefined") {
            sessionStorage.removeItem(CAMERA_STORAGE_KEY);
          }
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } catch (err2) {
          if (unmountedRef.current || requestId !== startRequestIdRef.current) return;
          console.warn("Camera fallback also failed:", err2);
          setCameraLoading(false);
          setCameraError(getCameraErrorMessage(err2, tRef.current));
          return;
        }
      }

      // If a newer request began or component was stopped during getUserMedia, discard stream!
      if (unmountedRef.current || requestId !== startRequestIdRef.current) {
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }
        return;
      }

      mediaStreamRef.current = stream;

      // Enumerate devices now that permission is granted
      let rankedCameras = [];
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        rankedCameras = filterAndRankCameras(devices);
        setAvailableCameras(rankedCameras);
      } catch (e) {
        console.warn("Could not enumerate devices:", e);
      }

      // Check if active camera is IR when another camera exists
      const activeTrack = stream.getVideoTracks()[0];
      const activeLabel = activeTrack?.label || "";
      if (isIRCamera(activeLabel) && rankedCameras.length > 1 && !desiredDeviceId) {
        const nonIR = rankedCameras.find((c) => !isIRCamera(c.label));
        if (nonIR && nonIR.deviceId) {
          stream.getTracks().forEach((track) => track.stop());
          return startCameraRef.current?.(nonIR.deviceId);
        }
      }

      // Store deviceId & active label
      const assignedDeviceId =
        activeTrack?.getSettings?.()?.deviceId || targetDeviceId || "";
      currentDeviceIdRef.current = assignedDeviceId;
      if (assignedDeviceId && typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(CAMERA_STORAGE_KEY, assignedDeviceId);
      }
      setActiveCameraLabel(activeLabel || "Integrated Camera");

      // Track listeners
      if (activeTrack) {
        activeTrack.onended = () => {
          stopCameraStream();
        };
      }

      setCameraActive(true);
      setCameraLoading(false);

      // Handler when black frame is detected on this stream
      const handleBlackDetected = () => {
        if (requestId !== startRequestIdRef.current) return;
        const currentId = currentDeviceIdRef.current;
        if (currentId) {
          blackAttemptedDevicesRef.current.add(currentId);
        }

        // Check if there is another available camera we haven't tried
        const untried = rankedCameras.filter(
          (c) =>
            c.deviceId &&
            !blackAttemptedDevicesRef.current.has(c.deviceId) &&
            c.deviceId !== currentId
        );

        if (untried.length > 0) {
          const nextCam = untried[0];
          blackAttemptedDevicesRef.current.add(nextCam.deviceId);
          startCameraRef.current?.(nextCam.deviceId);
        } else if (rankedCameras.length > 1) {
          stopCameraStream();
          setCameraError(
            tRef.current?.blackFrameDetected ||
              "The camera picture is black. Please check that your camera cover is open and no other app is using it."
          );
        } else {
          // If only 1 camera, do NOT terminate the stream; notify the user to uncover their camera
          setCaptureToast(
            tRef.current?.blackFrameDetected ||
              "The camera picture is dark or covered. Please check your camera lens."
          );
          setTimeout(() => setCaptureToast(null), 5000);
        }
      };

      handleBlackDetectedRef.current = handleBlackDetected;

      if (videoRef.current) {
        attachStreamToVideo(videoRef.current, stream, handleBlackDetected);
      }

      startDocumentDetectionLoopRef.current?.();
    },
    [attachStreamToVideo, stopCameraStream]
  );

  useEffect(() => {
    startCameraRef.current = startCamera;
  }, [startCamera]);

  // Video element callback ref
  const videoCallbackRef = useCallback(
    (node) => {
      videoRef.current = node;
      if (node && mediaStreamRef.current) {
        attachStreamToVideo(node, mediaStreamRef.current, () => {
          if (handleBlackDetectedRef.current) {
            handleBlackDetectedRef.current();
          } else {
            stopCameraStream();
            setCameraError(
              tRef.current?.blackFrameDetected ||
                "The camera picture is black. Please check that your camera cover is open and no other app is using it."
            );
          }
        });
      }
    },
    [attachStreamToVideo, stopCameraStream]
  );

  // Switch between cameras
  const switchCamera = useCallback(() => {
    if (availableCameras.length <= 1) return;
    const currentId = currentDeviceIdRef.current;
    const currentIdx = availableCameras.findIndex(
      (c) => c.deviceId === currentId
    );
    const nextIdx = (currentIdx + 1) % availableCameras.length;
    const nextDevice = availableCameras[nextIdx];

    if (nextDevice?.deviceId) {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(CAMERA_STORAGE_KEY, nextDevice.deviceId);
      }
      startCamera(nextDevice.deviceId);
    }
  }, [availableCameras, startCamera]);

  // Retake photo
  const handleRetakeScan = useCallback(() => {
    if (capturedPreviewUrlRef.current) {
      URL.revokeObjectURL(capturedPreviewUrlRef.current);
      capturedPreviewUrlRef.current = null;
    }
    setCapturedPreviewUrl(null);
    setCapturedDocumentFile(null);
    startCamera();
  }, [startCamera]);

  // Resume autoplay if blocked
  const resumeAutoplay = useCallback(() => {
    if (videoRef.current) {
      videoRef.current
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => {});
    }
  }, []);

  // Visibility change & pagehide handling
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (cameraActiveRef.current) {
          wasActiveBeforeHiddenRef.current = true;
          stopCameraStream();
        }
      } else {
        if (wasActiveBeforeHiddenRef.current) {
          wasActiveBeforeHiddenRef.current = false;
          startCamera();
        }
      }
    };

    const handlePageHide = () => {
      stopCameraStream();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [startCamera, stopCameraStream]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      unmountedRef.current = true;
      stopCameraStream();
      if (capturedPreviewUrlRef.current) {
        URL.revokeObjectURL(capturedPreviewUrlRef.current);
        capturedPreviewUrlRef.current = null;
      }
    };
  }, [stopCameraStream]);

  return {
    cameraActive,
    cameraLoading,
    cameraError,
    captureToast,
    detectedBounds,
    isDocumentReady,
    autoCaptureEnabled,
    setAutoCaptureEnabled,
    isCapturingFlash,
    capturedPreviewUrl,
    capturedDocumentFile,
    availableCameras,
    activeCameraLabel,
    resolution,
    autoplayBlocked,
    resumeAutoplay,
    videoRef,
    videoCallbackRef,
    startCamera,
    stopCameraStream,
    switchCamera,
    captureDocumentToPreview,
    handleRetakeScan,
  };
}
