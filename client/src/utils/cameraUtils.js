/**
 * Utility functions for camera device selection, black-frame analysis, and error classification.
 */

export function isIRCamera(label) {
  if (!label) return false;
  // Strictly match whole word IR, infrared, depth, tof, windows hello, or face auth
  // Avoid falsely matching substrings in normal names like "Inspiron" or "Virtual"
  return /\b(ir|infrared|depth|tof)\b|windows\s*hello|face\s*(auth|recognition)/i.test(label);
}

export function isBackCamera(label) {
  const l = (label || "").toLowerCase();
  return l.includes("back") || l.includes("rear") || l.includes("environment");
}

/**
 * Filter and prioritize RGB / non-IR cameras over IR cameras,
 * and prefer rear/back cameras when on mobile.
 */
export function filterAndRankCameras(devices) {
  const videoDevices = (devices || []).filter((d) => d.kind === "videoinput");
  if (videoDevices.length <= 1) return videoDevices;

  return [...videoDevices].sort((a, b) => {
    const aIR = isIRCamera(a.label);
    const bIR = isIRCamera(b.label);
    if (!aIR && bIR) return -1;
    if (aIR && !bIR) return 1;

    const aBack = isBackCamera(a.label);
    const bBack = isBackCamera(b.label);
    if (aBack && !bBack) return -1;
    if (!aBack && bBack) return 1;

    return 0;
  });
}

/**
 * Analyze luminance and variance of a video frame or canvas to detect black / covered frames.
 * Uniform black frames (e.g. IR camera on RGB stream or covered lens) have very low luminance (< 8)
 * and nearly zero variance (< 6).
 */
export function analyzeCanvasLuminance(canvas, ctx, video = null) {
  if (!canvas || !ctx) {
    return { avgLum: 0, variance: 0, isBlack: true };
  }

  const sampleW = 64;
  const sampleH = 48;

  if (video) {
    if (canvas.width !== sampleW || canvas.height !== sampleH) {
      canvas.width = sampleW;
      canvas.height = sampleH;
    }
    ctx.drawImage(video, 0, 0, sampleW, sampleH);
  }

  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) {
    return { avgLum: 0, variance: 0, isBlack: true };
  }

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const totalPixels = data.length / 4;
    if (!totalPixels) return { avgLum: 0, variance: 0, isBlack: true };

    let totalLum = 0;
    let totalLumSq = 0;

    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      totalLum += lum;
      totalLumSq += lum * lum;
    }

    const avgLum = totalLum / totalPixels;
    const variance = Math.max(0, totalLumSq / totalPixels - avgLum * avgLum);
    const isBlack = avgLum < 8 && variance < 6;

    return { avgLum, variance, isBlack };
  } catch (e) {
    console.warn("Luminance analysis error:", e);
    return { avgLum: 0, variance: 0, isBlack: false };
  }
}

/**
 * Maps standard MediaDevices exceptions to user-friendly translated error messages.
 */
export function getCameraErrorMessage(err, t = {}) {
  if (err) {
    const name = err.name || "";

    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return (
        t.cameraDenied ||
        "Camera permission was denied. Please allow camera access in your browser settings."
      );
    }

    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return (
        t.cameraNotFound ||
        "No camera found on this device. Please upload a photo or PDF instead."
      );
    }

    if (name === "NotReadableError" || name === "TrackStartError") {
      return (
        t.cameraInUse ||
        "Camera is in use by another application. Please close other apps and try again."
      );
    }

    if (name === "OverconstrainedError") {
      return (
        t.cameraOverconstrained ||
        "Camera does not support requested settings. Trying default mode..."
      );
    }

    if (name === "SecurityError") {
      return (
        t.cameraSecurityError ||
        "Camera access was blocked by security policy."
      );
    }

    if (err.message && err.message !== "Failed to allocate videosource") {
      return err.message;
    }
  }

  if (typeof window !== "undefined" && !window.isSecureContext) {
    return (
      t.cameraInsecure ||
      "Camera access requires a secure connection (HTTPS or localhost)."
    );
  }

  if (typeof navigator !== "undefined" && !navigator?.mediaDevices?.getUserMedia) {
    return (
      t.cameraInsecure ||
      "Camera access is not supported by your browser or connection."
    );
  }

  return (
    t.cameraDenied ||
    "Camera permission denied or camera unavailable. Please upload a photo instead."
  );
}
