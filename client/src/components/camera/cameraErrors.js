/**
 * @fileoverview Maps camera error codes into localized titles and actionable instructions.
 */

/** @type {Record<string, { titleKey: string | null, defaultTitle: string, fixKey: string, defaultFix: string }>} */
const ERROR_CONFIG = {
  DENIED: {
    titleKey: "cameraDenied",
    defaultTitle: "Camera permission was denied.",
    fixKey: "errDenied",
    defaultFix:
      "Camera is blocked. Click the camera or lock icon in your address bar, set Camera to Allow, and reload. Also check Windows Settings > Privacy & security > Camera.",
  },
  BUSY: {
    titleKey: "cameraInUse",
    defaultTitle: "Camera is in use by another application.",
    fixKey: "errBusy",
    defaultFix:
      "Another app is using the camera (Zoom, Teams, Camera app, or another browser tab). Close it and retry.",
  },
  NO_CAMERA: {
    titleKey: "cameraNotFound",
    defaultTitle: "No camera found on this device.",
    fixKey: "errNoCamera",
    defaultFix:
      "No camera found on this device. Please connect a webcam or use the photo upload option.",
  },
  INSECURE: {
    titleKey: "cameraInsecure",
    defaultTitle: "Secure connection required.",
    fixKey: "errInsecure",
    defaultFix: "Camera only works over a secure connection (HTTPS or http://localhost).",
  },
  TIMEOUT: {
    titleKey: null,
    defaultTitle: "Camera request timed out.",
    fixKey: "errTimeout",
    defaultFix:
      "Camera request timed out. Try 'Switch camera', close other apps, or reload the page.",
  },
  NO_FRAMES: {
    titleKey: "blackFrameDetected",
    defaultTitle: "No camera picture received.",
    fixKey: "errNoFrames",
    defaultFix:
      "The camera started, but no picture came through. Try 'Switch camera', close other apps, or reload the page.",
  },
  ENDED: {
    titleKey: null,
    defaultTitle: "Camera disconnected.",
    fixKey: "errEnded",
    defaultFix: "Camera stream was disconnected. Please check your camera and retry.",
  },
};

/**
 * Resolves a camera error code into translated title and troubleshooting guidance.
 *
 * @param {string | null} code - Camera error code from useCameraScanner.
 * @param {Record<string, any>} t - UI translation dictionary.
 * @returns {{ title: string, fix: string }} Localized error title and fix text.
 */
export function getCameraErrorDetails(code, t = {}) {
  const entry = code ? ERROR_CONFIG[code] : undefined;
  if (!entry) {
    return {
      title: t.cameraDenied || "Camera unavailable.",
      fix:
        t.cameraTroubleshoot ||
        "Likely fixes: Close other apps using the camera, check browser and Windows camera permissions, or try another camera.",
    };
  }
  return {
    title: (entry.titleKey && t[entry.titleKey]) || entry.defaultTitle,
    fix: (entry.fixKey && t[entry.fixKey]) || entry.defaultFix,
  };
}
