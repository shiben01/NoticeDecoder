import { useCallback, useEffect, useRef, useState } from "react";
import { checkDocumentStability, detectDocumentBoundary } from "../utils/documentDetector.js";
import { CAMERA_CONFIG } from "../constants.js";

/** @typedef {import("../types.js").DocumentBounds} DocumentBounds */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLVideoElement} video
 * @param {any} state
 */
function evaluateVideoFrame(canvas, ctx, video, state) {
  try {
    const result = detectDocumentBoundary(canvas, ctx, video);
    if (!result.detected || !result.bounds) {
      state.resetDetection();
      return;
    }

    state.setDetectedBounds(result.bounds);
    state.historyWindowRef.current.push(result);
    if (state.historyWindowRef.current.length > CAMERA_CONFIG.STABILITY_FRAMES) {
      state.historyWindowRef.current.shift();
    }

    const stability = checkDocumentStability(
      state.historyWindowRef.current,
      CAMERA_CONFIG.STABILITY_FRAMES
    );
    state.setIsDocumentReady(stability.isSteady);

    if (stability.isSteady && state.autoCaptureRef.current && !state.isCapturingRef.current) {
      state.onAutoCaptureRef.current?.(result.bounds);
    }
  } catch {
    /* Ignore transient frame-read errors while camera initializes */
  }
}

/** @param {any} params */
function useDetectionIntervalEffect({
  active,
  offscreenCanvasRef,
  videoRef,
  isCapturingRef,
  resetDetection,
  setDetectedBounds,
  setIsDocumentReady,
  historyWindowRef,
  autoCaptureRef,
  onAutoCaptureRef,
}) {
  useEffect(() => {
    if (!active) return undefined;
    const canvas = offscreenCanvasRef.current || document.createElement("canvas");
    offscreenCanvasRef.current = canvas;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return undefined;

    const interval = setInterval(() => {
      const video = videoRef.current;
      if (!video || isCapturingRef.current || video.readyState < 2 || !video.videoWidth) return;
      evaluateVideoFrame(canvas, ctx, video, {
        resetDetection,
        setDetectedBounds,
        setIsDocumentReady,
        historyWindowRef,
        autoCaptureRef,
        isCapturingRef,
        onAutoCaptureRef,
      });
    }, CAMERA_CONFIG.DETECTION_POLL_MS);

    return () => clearInterval(interval);
  }, [
    active,
    autoCaptureRef,
    historyWindowRef,
    isCapturingRef,
    offscreenCanvasRef,
    onAutoCaptureRef,
    resetDetection,
    setDetectedBounds,
    setIsDocumentReady,
    videoRef,
  ]);
}

/**
 * @param {object} params
 * @param {boolean} params.active
 * @param {import("react").MutableRefObject<HTMLVideoElement | null>} params.videoRef
 * @param {boolean} params.autoCaptureEnabled
 * @param {import("react").MutableRefObject<boolean>} params.isCapturingRef
 * @param {(bounds: DocumentBounds) => void} params.onAutoCapture
 */
export function useDocumentDetectionLoop({
  active,
  videoRef,
  autoCaptureEnabled,
  isCapturingRef,
  onAutoCapture,
}) {
  /** @type {[DocumentBounds | null, import("react").Dispatch<import("react").SetStateAction<DocumentBounds | null>>]} */
  const [detectedBounds, setDetectedBounds] = useState(/** @type {DocumentBounds | null} */ (null));
  const [isDocumentReady, setIsDocumentReady] = useState(false);
  /** @type {import("react").MutableRefObject<HTMLCanvasElement | null>} */
  const offscreenCanvasRef = useRef(null);
  /** @type {import("react").MutableRefObject<Array<{ detected: boolean, bounds: DocumentBounds | null }>>} */
  const historyWindowRef = useRef([]);
  const autoCaptureRef = useRef(autoCaptureEnabled);
  const onAutoCaptureRef = useRef(onAutoCapture);

  useEffect(() => {
    autoCaptureRef.current = autoCaptureEnabled;
  }, [autoCaptureEnabled]);
  useEffect(() => {
    onAutoCaptureRef.current = onAutoCapture;
  }, [onAutoCapture]);

  const resetDetection = useCallback(() => {
    setDetectedBounds(null);
    setIsDocumentReady(false);
    historyWindowRef.current = [];
  }, []);

  useDetectionIntervalEffect({
    active,
    offscreenCanvasRef,
    videoRef,
    isCapturingRef,
    resetDetection,
    setDetectedBounds,
    setIsDocumentReady,
    historyWindowRef,
    autoCaptureRef,
    onAutoCaptureRef,
  });

  return { detectedBounds, isDocumentReady, resetDetection };
}
