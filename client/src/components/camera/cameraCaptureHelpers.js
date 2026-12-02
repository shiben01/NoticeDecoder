import { useEffect, useRef } from "react";
import { TOAST_DURATION_MS } from "../../constants.js";

/** @param {any} params */
export function useCameraBindings({
  noticeInput,
  fileInputRef,
  stop,
  status,
  autoStart,
  start,
  previewUrlRef,
}) {
  const autoStartedRef = useRef(false);
  useEffect(() => {
    const el = fileInputRef.current;
    if (noticeInput?.registerFileInput && el) noticeInput.registerFileInput(el);
    return () => {
      if (noticeInput?.unregisterFileInput && el) noticeInput.unregisterFileInput(el);
    };
  }, [fileInputRef, noticeInput]);
  useEffect(() => {
    if (!noticeInput?.registerCameraStop) return undefined;
    noticeInput.registerCameraStop(stop);
    return () => noticeInput.registerCameraStop(null);
  }, [noticeInput, stop]);
  useEffect(() => {
    if (autoStart && status === "idle" && !autoStartedRef.current) {
      autoStartedRef.current = true;
      start();
    }
  }, [autoStart, start, status]);
  useEffect(
    () => () => {
      if (!noticeInput && previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [noticeInput, previewUrlRef]
  );
}

/** @param {any} params */
export function applyCapturedPhotoFile({
  file,
  noticeInput,
  previewUrlRef,
  setLocalPreviewUrl,
  onCaptureFile,
  stop,
}) {
  if (noticeInput) noticeInput.setCameraPhoto(file);
  else {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    setLocalPreviewUrl(URL.createObjectURL(file));
  }
  onCaptureFile?.(file);
  stop();
}

/** @param {any} p */
export async function performCaptureSequence(p) {
  p.isCapturingRef.current = true;
  p.setIsCapturingFlash(true);
  setTimeout(() => p.setIsCapturingFlash(false), 200);
  const blob = await p.capture(p.boundsToCrop, p.enhanceEnabled);
  p.isCapturingRef.current = false;
  if (!blob) {
    p.setCaptureToast(
      p.t.blackFrameToast || "The camera picture is black, please check your camera."
    );
    setTimeout(() => p.setCaptureToast(null), TOAST_DURATION_MS);
    return;
  }
  const file = new File([blob], `scanned_notice_${Date.now()}.jpg`, { type: "image/jpeg" });
  applyCapturedPhotoFile({ ...p, file });
}
