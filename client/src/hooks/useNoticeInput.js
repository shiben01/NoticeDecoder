import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  inferMimeType,
  isValidNoticeFile,
  materializeNoticeFile,
  MAX_FILE_SIZE_BYTES,
} from "../utils/fileUtils.js";

export { isValidNoticeFile, inferMimeType };

export function useNoticeInput(options = {}) {
  const { onReset, initialMode = "upload" } = options;

  const [mode, setModeState] = useState(initialMode); // 'upload' | 'paste' | 'camera'
  const [file, setFileState] = useState(null);
  const [text, setTextState] = useState("");
  const [previewUrl, setPreviewUrlState] = useState(null);
  const [error, setErrorState] = useState(null);
  const [isReadingFile, setIsReadingFile] = useState(false);

  const previewUrlRef = useRef(null);
  const fileInputsRef = useRef(new Set());
  const cameraStopRef = useRef(null);
  const abortControllerRef = useRef(null);
  const currentRequestIdRef = useRef(0);

  // Sync ref with previewUrl
  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);

  // Safely revoke preview URL
  const revokeCurrentPreview = useCallback(() => {
    if (previewUrlRef.current) {
      try {
        URL.revokeObjectURL(previewUrlRef.current);
      } catch (err) {
        console.warn("Could not revoke object URL:", err);
      }
      previewUrlRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      revokeCurrentPreview();
      abortControllerRef.current?.abort();
    };
  }, [revokeCurrentPreview]);

  // Register / unregister file input elements to reliably clear .value = ''
  const registerFileInput = useCallback((element) => {
    if (element) {
      fileInputsRef.current.add(element);
    }
  }, []);

  const unregisterFileInput = useCallback((element) => {
    if (element) {
      fileInputsRef.current.delete(element);
    }
  }, []);

  // Register camera stop callback from CameraPanel
  const registerCameraStop = useCallback((stopFn) => {
    cameraStopRef.current = typeof stopFn === "function" ? stopFn : null;
  }, []);

  // Abort any in-flight decode request
  const abortInFlight = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    currentRequestIdRef.current += 1;
  }, []);

  // Cancel audio: speech synthesis & audio tags
  const cancelAudio = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    if (typeof document !== "undefined") {
      try {
        document.querySelectorAll("audio").forEach((audio) => {
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch {
            /* ignore */
          }
        });
      } catch {
        /* ignore */
      }
    }
  }, []);

  // Reset all input state cleanly
  const resetInput = useCallback(() => {
    // 1. Stop camera stream & detection loop
    if (typeof cameraStopRef.current === "function") {
      try {
        cameraStopRef.current();
      } catch (err) {
        console.warn("Error stopping camera:", err);
      }
    }

    // 2. Revoke every preview URL and set previewUrl, file, and text to empty
    revokeCurrentPreview();
    setPreviewUrlState(null);
    setFileState(null);
    setTextState("");

    // 3. Reset hidden file inputs so the same file can be chosen again
    fileInputsRef.current.forEach((inputEl) => {
      if (inputEl) {
        try {
          inputEl.value = "";
        } catch {
          /* ignore */
        }
      }
    });

    // 4. Clear errors and reading state
    setErrorState(null);
    setIsReadingFile(false);

    // 5. Abort in-flight decode requests
    abortInFlight();

    // 6. Cancel audio
    cancelAudio();

    // 7. Clear previous result & notify parent
    if (typeof onReset === "function") {
      onReset();
    }
  }, [abortInFlight, cancelAudio, onReset, revokeCurrentPreview]);

  // Set active mode (clicking the tab that is already active does nothing)
  const setMode = useCallback(
    (newMode) => {
      if (!newMode || newMode === mode) {
        return;
      }
      resetInput();
      setModeState(newMode);
    },
    [mode, resetInput]
  );

  // Set file for upload (normalizes type and size; rejected file does not leave old file)
  const setUploadFile = useCallback(
    (newFile) => {
      // First remove previous file and preview
      revokeCurrentPreview();
      setPreviewUrlState(null);
      setFileState(null);
      setErrorState(null);

      if (!newFile) {
        return false;
      }

      if (!isValidNoticeFile(newFile)) {
        setErrorState(
          "Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice."
        );
        return false;
      }

      // Check file size (only if size is already materialized/known > 0)
      if (newFile.size > MAX_FILE_SIZE_BYTES) {
        setErrorState("File is too large. Please select a notice under 8 MB.");
        return false;
      }

      const inferredMime = inferMimeType(newFile);
      const name = (newFile.name || "").toLowerCase().trim();

      // Normalize MIME type if raw type was generic/empty
      let effectiveFile = newFile;
      if (
        (!newFile.type ||
          newFile.type === "application/octet-stream" ||
          newFile.type === "binary/octet-stream") &&
        inferredMime &&
        typeof File !== "undefined"
      ) {
        try {
          effectiveFile = new File([newFile], newFile.name || "document.pdf", {
            type: inferredMime,
            lastModified:
              newFile.lastModified && newFile.lastModified > 0
                ? newFile.lastModified
                : Date.now(),
          });
        } catch {
          effectiveFile = newFile;
        }
      }

      setFileState(effectiveFile);

      const isImg =
        inferredMime.startsWith("image/") ||
        /\.(jpe?g|png|webp)$/i.test(name);

      if (isImg) {
        try {
          const url = URL.createObjectURL(effectiveFile);
          previewUrlRef.current = url;
          setPreviewUrlState(url);
        } catch (err) {
          console.warn("Failed creating object URL for image:", err);
        }
      }

      return true;
    },
    [revokeCurrentPreview]
  );

  // Materializes a cloud-backed file (e.g. from Google Drive SAF provider) before setting state
  const materializeAndSetFile = useCallback(
    async (rawFile) => {
      if (!rawFile) return false;

      // Quick pre-check on extension/MIME before attempting download
      if (!isValidNoticeFile(rawFile)) {
        setErrorState(
          "Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF notice."
        );
        return false;
      }

      setIsReadingFile(true);
      setErrorState(null);

      try {
        const materialized = await materializeNoticeFile(rawFile);
        const success = setUploadFile(materialized);
        setIsReadingFile(false);
        return success;
      } catch (err) {
        console.error("[useNoticeInput] Failed to materialize cloud file:", err);
        setIsReadingFile(false);
        const isDriveIssue =
          err.name === "GoogleDriveAccessError" ||
          err.code === "DRIVE_ACCESS_BLOCKED" ||
          err.code === "EMPTY_FILE" ||
          err.name === "NotReadableError";

        const errorMsg = isDriveIssue
          ? "Google Drive blocked direct file access on mobile. Please open the left menu (☰) in the picker and select your file from File Manager / Downloads or Album, or download the file in Drive first."
          : err.message ||
            "Could not read the selected cloud file. If using Google Drive, please check your network connection or download the file to your device first.";
        setErrorState(errorMsg);
        return false;
      }
    },
    [setUploadFile]
  );

  // Set camera photo
  const setCameraPhoto = useCallback(
    (photoFile) => {
      revokeCurrentPreview();
      setPreviewUrlState(null);
      setFileState(null);
      setErrorState(null);

      if (!photoFile) return;

      try {
        const url = URL.createObjectURL(photoFile);
        previewUrlRef.current = url;
        setPreviewUrlState(url);
      } catch (err) {
        console.warn("Failed creating object URL for camera photo:", err);
      }

      setFileState(photoFile);
    },
    [revokeCurrentPreview]
  );

  // Clear camera capture (e.g. on Retake)
  const clearCapture = useCallback(() => {
    revokeCurrentPreview();
    setPreviewUrlState(null);
    setFileState(null);
    setErrorState(null);
  }, [revokeCurrentPreview]);

  // Remove file manually (e.g. "Remove file" button in Upload tab)
  const removeFile = useCallback(() => {
    revokeCurrentPreview();
    setPreviewUrlState(null);
    setFileState(null);
    setErrorState(null);

    fileInputsRef.current.forEach((inputEl) => {
      if (inputEl) {
        try {
          inputEl.value = "";
        } catch {
          /* ignore */
        }
      }
    });
  }, [revokeCurrentPreview]);

  // Set paste text
  const setText = useCallback(
    (newText) => {
      revokeCurrentPreview();
      setPreviewUrlState(null);
      setFileState(null);
      setErrorState(null);
      setTextState(newText);
    },
    [revokeCurrentPreview]
  );

  // Set error directly
  const setError = useCallback((err) => {
    setErrorState(err);
  }, []);

  // Selecting a sample notice chip switches to the Paste tab with the sample text
  const selectSample = useCallback(
    (sampleText) => {
      resetInput();
      setModeState("paste");
      setTextState(sampleText || "");
    },
    [resetInput]
  );

  // Determine if active mode has input
  const hasInput = useMemo(() => {
    if (mode === "upload" || mode === "camera") {
      return Boolean(file);
    }
    if (mode === "paste") {
      return Boolean(text && text.trim().length > 0);
    }
    return false;
  }, [file, mode, text]);

  // Create a new decode request with AbortController and request ID tracking
  const createRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqId = ++currentRequestIdRef.current;

    return {
      signal: controller.signal,
      requestId: reqId,
      isCurrent: () => reqId === currentRequestIdRef.current,
    };
  }, []);

  return {
    mode,
    setMode,
    file,
    text,
    previewUrl,
    error,
    hasInput,
    isReadingFile,
    setUploadFile,
    materializeAndSetFile,
    setCameraPhoto,
    clearCapture,
    removeFile,
    setText,
    setError,
    resetInput,
    selectSample,
    registerFileInput,
    unregisterFileInput,
    registerCameraStop,
    createRequest,
    abortInFlight,
    cancelAudio,
  };
}
