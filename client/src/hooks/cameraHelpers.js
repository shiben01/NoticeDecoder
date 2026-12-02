import { CAMERA_CONFIG } from "../constants.js";

const START_TIMEOUT_MS = CAMERA_CONFIG.START_TIMEOUT_MS;
export const FIRST_FRAME_TIMEOUT_MS = CAMERA_CONFIG.FIRST_FRAME_TIMEOUT_MS;
export const IR_LABEL = CAMERA_CONFIG.IR_LABEL_REGEX;

/** @typedef {import("../types.js").DocumentBounds} DocumentBounds */

/** @type {HTMLCanvasElement | null} */
let probe = null;

/** @param {HTMLVideoElement} video */
export function frameStats(video) {
  if (!probe) {
    probe = document.createElement("canvas");
    probe.width = 32;
    probe.height = 24;
  }
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { mean: 0, variance: 0 };

  ctx.drawImage(video, 0, 0, 32, 24);
  const d = ctx.getImageData(0, 0, 32, 24).data;
  let sum = 0;
  let sum2 = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sum += y;
    sum2 += y * y;
  }
  const mean = sum / n;
  return { mean, variance: Math.max(0, sum2 / n - mean * mean) };
}

/** @param {HTMLVideoElement & { _mockNonBlack?: boolean }} video */
export const isBlackFrame = (video) => {
  if (video && video._mockNonBlack) return false;
  const stats = frameStats(video);
  return stats.mean < 6 && stats.variance < 4;
};

/**
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
export function withTimeout(promise, ms) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error("TIMEOUT"), { name: "TIMEOUT" })), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * @param {HTMLVideoElement} video
 * @param {number} ms
 * @returns {Promise<boolean>}
 */
export function waitForRealFrame(video, ms) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (/** @type {boolean} */ ok) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearInterval(poll);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), ms);
    const poll = setInterval(() => {
      if (video.readyState < 2 || video.videoWidth <= 0) return;
      try {
        if (!isBlackFrame(video)) finish(true);
      } catch {
        finish(true);
      }
    }, CAMERA_CONFIG.BLACK_CHECK_POLL_MS);
  });
}

/** @param {string | null | undefined} preferredId */
export function buildCameraConstraints(preferredId) {
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  const attempts = [];
  if (preferredId) {
    attempts.push({
      video: { deviceId: { exact: preferredId } },
      audio: false,
    });
  }
  attempts.push(
    isMobile
      ? {
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        }
      : {
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        }
  );
  attempts.push({ video: true, audio: false });
  return attempts;
}

/** @type {Record<string, string>} */
const ERROR_CODE_MAP = {
  NotAllowedError: "DENIED",
  SecurityError: "DENIED",
  NotFoundError: "NO_CAMERA",
  OverconstrainedError: "NO_CAMERA",
  NotReadableError: "BUSY",
  TIMEOUT: "TIMEOUT",
};

/** @param {any} err */
function mapCameraErrorCode(err) {
  return ERROR_CODE_MAP[err?.name] || "UNKNOWN";
}

/**
 * @param {MediaStreamConstraints[]} attempts
 * @param {() => boolean} isCurrent
 */
export async function acquireMediaStream(attempts, isCurrent) {
  /** @type {any} */
  let lastErr = null;
  const terminalErrors = ["NotAllowedError", "SecurityError", "NotReadableError", "TIMEOUT"];
  for (const constraints of attempts) {
    let abandoned = false;
    const req = navigator.mediaDevices.getUserMedia(constraints);
    req
      .then((s) => {
        if (abandoned || !isCurrent()) s.getTracks().forEach((t) => t.stop());
      })
      .catch(() => {});
    try {
      const stream = await withTimeout(req, START_TIMEOUT_MS);
      return { stream, errorCode: null };
    } catch (/** @type {any} */ err) {
      abandoned = true;
      lastErr = err;
      if (terminalErrors.includes(err?.name)) break;
    }
  }
  return { stream: null, errorCode: mapCameraErrorCode(lastErr) };
}

/**
 * @param {HTMLVideoElement} video
 * @param {DocumentBounds | null} crop
 */
function resolveCropRect(video, crop) {
  if (!crop || crop.width <= 20 || crop.height <= 20) {
    return { sx: 0, sy: 0, sw: video.videoWidth, sh: video.videoHeight };
  }
  const pad = 0.03;
  const sx = Math.max(0, (crop.x / 100 - pad) * video.videoWidth);
  const sy = Math.max(0, (crop.y / 100 - pad) * video.videoHeight);
  const sw = Math.min(video.videoWidth - sx, (crop.width / 100 + 2 * pad) * video.videoWidth);
  const sh = Math.min(video.videoHeight - sy, (crop.height / 100 + 2 * pad) * video.videoHeight);
  return { sx, sy, sw, sh };
}

/**
 * @param {HTMLVideoElement | null} video
 * @param {DocumentBounds | null} crop
 * @param {boolean} enhance
 * @returns {Promise<Blob | null>}
 */
export async function captureVideoFrameBlob(video, crop, enhance) {
  if (!video || !video.videoWidth || isBlackFrame(video)) return null;
  const { sx, sy, sw, sh } = resolveCropRect(video, crop);
  const scale = Math.min(1, CAMERA_CONFIG.MAX_CAPTURE_LONG_EDGE_PX / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d");

  if (ctx) {
    if (enhance) {
      try {
        ctx.filter = "contrast(1.25) brightness(1.05)";
      } catch {
        /* unsupported */
      }
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  }
  return new Promise((res) => canvas.toBlob(res, "image/jpeg", CAMERA_CONFIG.CAPTURE_JPEG_QUALITY));
}

/**
 * Reads the persisted video device ID from sessionStorage if available.
 *
 * @returns {string | null} Previously chosen video input device ID or null.
 */
export function readSavedDeviceId() {
  try {
    return sessionStorage.getItem(CAMERA_CONFIG.STORAGE_KEY);
  } catch {
    return null;
  }
}

/** @param {string | undefined} deviceId */
export function persistDeviceId(deviceId) {
  try {
    if (deviceId) sessionStorage.setItem(CAMERA_CONFIG.STORAGE_KEY, deviceId);
  } catch {
    /* ignore storage error */
  }
}

/**
 * Enumerates connected camera video input devices safely.
 *
 * @returns {Promise<MediaDeviceInfo[]>} Available video input devices.
 */
export async function listVideoDevices() {
  try {
    return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
  } catch {
    return [];
  }
}
