import { useCallback } from "react";
import { INPUT_MODES } from "../constants.js";
import { revokeUrlSafely, stopGlobalAudioElements } from "./noticeInputHelpers.js";

/** @typedef {import("../types.js").InputMode} InputMode */

/** @param {any} fileInputsRef */
function clearRegisteredFileInputs(fileInputsRef) {
  fileInputsRef.current.forEach((/** @type {HTMLInputElement} */ el) => {
    try {
      if (el) el.value = "";
    } catch {
      /* ignore */
    }
  });
}

/** @param {any} params */
function useClearAndAbortActions({
  previewUrlRef,
  abortControllerRef,
  currentRequestIdRef,
  setPreviewUrlState,
  setFileState,
  setErrorState,
}) {
  const clearInputs = useCallback(() => {
    revokeUrlSafely(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrlState(null);
    setFileState(null);
    setErrorState(null);
  }, [previewUrlRef, setErrorState, setFileState, setPreviewUrlState]);
  const abortInFlight = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    currentRequestIdRef.current += 1;
  }, [abortControllerRef, currentRequestIdRef]);
  return { clearInputs, abortInFlight };
}

/** @param {any} params */
export function useInputResetters({
  previewUrlRef,
  fileInputsRef,
  cameraStopRef,
  abortControllerRef,
  currentRequestIdRef,
  onReset,
  setPreviewUrlState,
  setFileState,
  setErrorState,
  setTextState,
  setIsReadingFile,
}) {
  const { clearInputs, abortInFlight } = useClearAndAbortActions({
    previewUrlRef,
    abortControllerRef,
    currentRequestIdRef,
    setPreviewUrlState,
    setFileState,
    setErrorState,
  });
  const resetFileInputElements = useCallback(
    () => clearRegisteredFileInputs(fileInputsRef),
    [fileInputsRef]
  );
  const resetInput = useCallback(() => {
    try {
      cameraStopRef.current?.();
    } catch {
      /* ignore */
    }
    clearInputs();
    setTextState("");
    clearRegisteredFileInputs(fileInputsRef);
    setIsReadingFile(false);
    abortInFlight();
    stopGlobalAudioElements();
    onReset?.();
  }, [
    abortInFlight,
    cameraStopRef,
    clearInputs,
    fileInputsRef,
    onReset,
    setIsReadingFile,
    setTextState,
  ]);
  return { clearInputs, abortInFlight, resetFileInputElements, resetInput };
}

/** @param {any} params */
function useRegistryAndRequestActions({
  fileInputsRef,
  cameraStopRef,
  abortControllerRef,
  currentRequestIdRef,
}) {
  const registerFileInput = useCallback(
    (/** @type {HTMLInputElement | null} */ el) => {
      if (el) fileInputsRef.current.add(el);
    },
    [fileInputsRef]
  );
  const unregisterFileInput = useCallback(
    (/** @type {HTMLInputElement | null} */ el) => {
      if (el) fileInputsRef.current.delete(el);
    },
    [fileInputsRef]
  );
  const registerCameraStop = useCallback(
    (/** @type {(() => void) | null} */ fn) => {
      cameraStopRef.current = typeof fn === "function" ? fn : null;
    },
    [cameraStopRef]
  );
  const createRequest = useCallback(() => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqId = ++currentRequestIdRef.current;
    return {
      signal: controller.signal,
      requestId: reqId,
      isCurrent: () => reqId === currentRequestIdRef.current,
    };
  }, [abortControllerRef, currentRequestIdRef]);
  return { registerFileInput, unregisterFileInput, registerCameraStop, createRequest };
}

/** @param {any} params */
export function useNoticeInputActions({
  resetInput,
  clearInputs,
  resetFileInputElements,
  fileInputsRef,
  cameraStopRef,
  abortControllerRef,
  currentRequestIdRef,
  mode,
  setModeState,
  setTextState,
}) {
  const setMode = useCallback(
    (/** @type {InputMode} */ m) => {
      if (m && m !== mode) {
        resetInput();
        setModeState(m);
      }
    },
    [mode, resetInput, setModeState]
  );
  const removeFile = useCallback(() => {
    clearInputs();
    resetFileInputElements();
  }, [clearInputs, resetFileInputElements]);
  const setText = useCallback(
    (/** @type {string} */ v) => {
      clearInputs();
      setTextState(v);
    },
    [clearInputs, setTextState]
  );
  const selectSample = useCallback(
    (/** @type {string} */ s = "") => {
      resetInput();
      setModeState(/** @type {InputMode} */ (INPUT_MODES.PASTE));
      setTextState(s || "");
    },
    [resetInput, setModeState, setTextState]
  );
  const extras = useRegistryAndRequestActions({
    fileInputsRef,
    cameraStopRef,
    abortControllerRef,
    currentRequestIdRef,
  });
  return { setMode, removeFile, setText, selectSample, ...extras };
}
