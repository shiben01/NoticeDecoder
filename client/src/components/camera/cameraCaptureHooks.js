import { useCallback, useEffect, useRef, useState } from "react";
import { useCameraScanner } from "../../hooks/useCameraScanner";
import { useDocumentDetectionLoop } from "../../hooks/useDocumentDetectionLoop.js";
import {
  applyCapturedPhotoFile,
  performCaptureSequence,
  useCameraBindings,
} from "./cameraCaptureHelpers.js";

/** @typedef {import("../../types.js").DocumentBounds} DocumentBounds */
/** @typedef {import("../../types.js").NoticeInputController} NoticeInputController */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {any} params */
function useCameraUiHandlers({
  noticeInput,
  localPreviewUrl,
  setLocalPreviewUrl,
  resetDetection,
  scanner,
  previewUrlRef,
  onCaptureFile,
}) {
  const handleRetake = useCallback(() => {
    if (noticeInput) noticeInput.clearCapture();
    else if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    resetDetection();
    scanner.start();
  }, [localPreviewUrl, noticeInput, resetDetection, scanner, setLocalPreviewUrl]);
  const handleSwitchCamera = useCallback(() => {
    const devs = scanner.devices;
    const next =
      devs.length > 1
        ? devs[
            (devs.findIndex((/** @type {MediaDeviceInfo} */ d) => d.label === scanner.activeLabel) +
              1) %
              devs.length
          ]
        : null;
    if (next?.deviceId) scanner.start(next.deviceId);
  }, [scanner]);
  const handleFallbackFileChange = useCallback(
    (/** @type {import("react").ChangeEvent<HTMLInputElement>} */ e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      applyCapturedPhotoFile({
        file,
        noticeInput,
        previewUrlRef,
        setLocalPreviewUrl,
        onCaptureFile,
        stop: scanner.stop,
      });
      e.target.value = "";
    },
    [noticeInput, onCaptureFile, previewUrlRef, scanner.stop, setLocalPreviewUrl]
  );
  return { handleRetake, handleSwitchCamera, handleFallbackFileChange };
}

function useCameraPanelOptionsState() {
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true);
  const [enhanceEnabled, setEnhanceEnabled] = useState(true);
  const [localPreviewUrl, setLocalPreviewUrl] = useState(/** @type {string | null} */ (null));
  const [captureToast, setCaptureToast] = useState(/** @type {string | null} */ (null));
  const [isCapturingFlash, setIsCapturingFlash] = useState(false);
  return {
    autoCaptureEnabled,
    setAutoCaptureEnabled,
    enhanceEnabled,
    setEnhanceEnabled,
    localPreviewUrl,
    setLocalPreviewUrl,
    captureToast,
    setCaptureToast,
    isCapturingFlash,
    setIsCapturingFlash,
  };
}

/** @param {any} p */
function useExecuteCaptureCallback(p) {
  const { scanner, st, noticeInput, previewUrlRef, onCaptureFile, t, isCapturingRef } = p;
  return useCallback(
    (/** @type {DocumentBounds | null} */ bounds = null) =>
      isCapturingRef.current
        ? Promise.resolve()
        : performCaptureSequence({
            boundsToCrop: bounds,
            capture: scanner.capture,
            enhanceEnabled: st.enhanceEnabled,
            noticeInput,
            previewUrlRef,
            setLocalPreviewUrl: st.setLocalPreviewUrl,
            onCaptureFile,
            stop: scanner.stop,
            t,
            isCapturingRef,
            setIsCapturingFlash: st.setIsCapturingFlash,
            setCaptureToast: st.setCaptureToast,
          }),
    [
      isCapturingRef,
      noticeInput,
      onCaptureFile,
      previewUrlRef,
      scanner.capture,
      scanner.stop,
      st.enhanceEnabled,
      st.setCaptureToast,
      st.setIsCapturingFlash,
      st.setLocalPreviewUrl,
      t,
    ]
  );
}

/** @param {any} p */
function useCameraDetectionAndCapture(p) {
  const { scanner, st, isCapturingRef, capturedPreviewUrl } = p;
  const executeCapture = useExecuteCaptureCallback(p);
  const det = useDocumentDetectionLoop({
    active: scanner.status === "live" && !capturedPreviewUrl,
    videoRef: scanner.videoRef,
    autoCaptureEnabled: st.autoCaptureEnabled,
    isCapturingRef,
    onAutoCapture: executeCapture,
  });
  return { executeCapture, ...det };
}

/** @param {{ fileInputRef: import("react").MutableRefObject<HTMLInputElement | null>, noticeInput?: NoticeInputController, t: TranslationDict, onCaptureFile?: (f: File) => void, autoStart?: boolean }} params */
export function useCameraPanelController(params) {
  const { noticeInput, t, onCaptureFile } = params;
  const scanner = useCameraScanner();
  const st = useCameraPanelOptionsState();
  const capturedPreviewUrl = noticeInput ? noticeInput.previewUrl : st.localPreviewUrl;
  const previewUrlRef = useRef(capturedPreviewUrl);
  const isCapturingRef = useRef(false);
  useEffect(() => {
    previewUrlRef.current = capturedPreviewUrl;
  }, [capturedPreviewUrl]);

  const ctx = {
    scanner,
    st,
    noticeInput,
    previewUrlRef,
    onCaptureFile,
    t,
    isCapturingRef,
    capturedPreviewUrl,
  };
  useCameraBindings({
    ...params,
    stop: scanner.stop,
    status: scanner.status,
    start: scanner.start,
    previewUrlRef,
  });
  const det = useCameraDetectionAndCapture(ctx);
  const handlers = useCameraUiHandlers({
    ...ctx,
    localPreviewUrl: st.localPreviewUrl,
    setLocalPreviewUrl: st.setLocalPreviewUrl,
    resetDetection: det.resetDetection,
  });
  return { scanner, ...st, capturedPreviewUrl, ...det, ...handlers };
}
