import { useEffect, useMemo, useRef, useState } from "react";
import { INPUT_MODES } from "../constants.js";
import { revokeUrlSafely, stopGlobalAudioElements } from "./noticeInputHelpers.js";
import { useFileHandlers } from "./noticeFileHandlers.js";
import { useInputResetters, useNoticeInputActions } from "./noticeInputHandlers.js";

/** @typedef {import("../types.js").InputMode} InputMode */

/** @param {InputMode} initialMode */
function useNoticeInputFields(initialMode) {
  const [mode, setModeState] = useState(initialMode);
  const [file, setFileState] = useState(/** @type {File | null} */ (null));
  const [text, setTextState] = useState("");
  const [previewUrl, setPreviewUrlState] = useState(/** @type {string | null} */ (null));
  const [error, setErrorState] = useState(/** @type {string | null} */ (null));
  const [isReadingFile, setIsReadingFile] = useState(false);
  return {
    mode,
    setModeState,
    file,
    setFileState,
    text,
    setTextState,
    previewUrl,
    setPreviewUrlState,
    error,
    setErrorState,
    isReadingFile,
    setIsReadingFile,
  };
}

/** @param {any} previewUrlRef @param {any} abortControllerRef */
function useInputUnmountCleanup(previewUrlRef, abortControllerRef) {
  useEffect(
    () => () => {
      revokeUrlSafely(previewUrlRef.current);
      abortControllerRef.current?.abort();
    },
    [abortControllerRef, previewUrlRef]
  );
}

/** @param {ReturnType<typeof useNoticeInputFields>} f @param {(() => void) | undefined} onReset */
function useNoticeInputCore(f, onReset) {
  const previewUrlRef = useRef(/** @type {string | null} */ (null));
  const fileInputsRef = useRef(/** @type {Set<HTMLInputElement>} */ (new Set()));
  const cameraStopRef = useRef(/** @type {(() => void) | null} */ (null));
  const abortControllerRef = useRef(/** @type {AbortController | null} */ (null));
  const currentRequestIdRef = useRef(0);
  useEffect(() => {
    previewUrlRef.current = f.previewUrl;
  }, [f.previewUrl]);

  const refPack = {
    previewUrlRef,
    fileInputsRef,
    cameraStopRef,
    abortControllerRef,
    currentRequestIdRef,
  };
  const resetters = useInputResetters({ ...refPack, onReset, ...f });
  const fileHandlers = useFileHandlers({ clearInputs: resetters.clearInputs, previewUrlRef, ...f });
  const actions = useNoticeInputActions({ ...resetters, ...refPack, ...f });
  useInputUnmountCleanup(previewUrlRef, abortControllerRef);
  const isMedia = f.mode === INPUT_MODES.UPLOAD || f.mode === INPUT_MODES.CAMERA;
  const hasInput = useMemo(
    () => (isMedia ? Boolean(f.file) : Boolean(f.text && f.text.trim())),
    [f.file, f.text, isMedia]
  );

  return {
    mode: f.mode,
    file: f.file,
    text: f.text,
    previewUrl: f.previewUrl,
    error: f.error,
    hasInput,
    isReadingFile: f.isReadingFile,
    ...fileHandlers,
    ...actions,
    clearCapture: resetters.clearInputs,
    setError: f.setErrorState,
    resetInput: resetters.resetInput,
    abortInFlight: resetters.abortInFlight,
    cancelAudio: stopGlobalAudioElements,
  };
}

/**
 * Manages active input tab, text, uploaded/captured file state, and request cancellation.
 *
 * @param {{ onReset?: () => void, initialMode?: InputMode }} [options]
 * @returns {import("../types.js").NoticeInputController}
 */
export function useNoticeInput(options = {}) {
  const { onReset, initialMode = /** @type {InputMode} */ (INPUT_MODES.UPLOAD) } = options;
  return useNoticeInputCore(useNoticeInputFields(initialMode), onReset);
}
