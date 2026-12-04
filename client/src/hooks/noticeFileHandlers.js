import { useCallback } from "react";
import { inferMimeType, isValidNoticeFile, MAX_FILE_SIZE_BYTES } from "../utils/fileUtils.js";
import { CLIENT_ERROR_MESSAGES } from "../constants.js";
import {
  createPreviewUrlSafely,
  normalizeUploadedFileMime,
  resolveCloudFileErrorMessage,
} from "./noticeInputHelpers.js";

/** @param {File} file @param {string} inferredMime @param {any} previewUrlRef @param {any} setPreviewUrlState */
function attachImagePreview(file, inferredMime, previewUrlRef, setPreviewUrlState) {
  const name = (file.name || "").toLowerCase().trim();
  if (!inferredMime.startsWith("image/") && !/\.(jpe?g|png|webp)$/i.test(name)) return;
  const url = createPreviewUrlSafely(file);
  if (url) {
    previewUrlRef.current = url;
    setPreviewUrlState(url);
  }
}

/** @param {any} params */
function useMaterializeFileCallback({ setErrorState, setIsReadingFile, setUploadFile }) {
  return useCallback(
    async (/** @type {File | null | undefined} */ rawFile) => {
      if (!rawFile) return false;
      if (!isValidNoticeFile(rawFile)) {
        setErrorState(CLIENT_ERROR_MESSAGES.UNSUPPORTED_FILE);
        return false;
      }
      setIsReadingFile(true);
      setErrorState(null);
      try {
        const { materializeNoticeFile } = await import("../utils/fileMaterializer.js");
        return setUploadFile(await materializeNoticeFile(rawFile));
      } catch (err) {
        setErrorState(resolveCloudFileErrorMessage(err));
        return false;
      } finally {
        setIsReadingFile(false);
      }
    },
    [setErrorState, setIsReadingFile, setUploadFile]
  );
}

/** @param {any} params */
export function useFileHandlers({
  clearInputs,
  setFileState,
  setPreviewUrlState,
  setErrorState,
  setIsReadingFile,
  previewUrlRef,
}) {
  const setUploadFile = useCallback(
    (/** @type {File | null | undefined} */ newFile) => {
      clearInputs();
      if (!newFile) return false;
      if (!isValidNoticeFile(newFile)) {
        setErrorState(CLIENT_ERROR_MESSAGES.UNSUPPORTED_FILE);
        return false;
      }
      if (newFile.size > MAX_FILE_SIZE_BYTES) {
        setErrorState(CLIENT_ERROR_MESSAGES.FILE_TOO_LARGE);
        return false;
      }
      const inferredMime = inferMimeType(newFile);
      const effectiveFile = normalizeUploadedFileMime(newFile, inferredMime);
      setFileState(effectiveFile);
      attachImagePreview(effectiveFile, inferredMime, previewUrlRef, setPreviewUrlState);
      return true;
    },
    [clearInputs, previewUrlRef, setErrorState, setFileState, setPreviewUrlState]
  );

  const materializeAndSetFile = useMaterializeFileCallback({
    setErrorState,
    setIsReadingFile,
    setUploadFile,
  });
  const setCameraPhoto = useCallback(
    (/** @type {File | null | undefined} */ photoFile) => {
      clearInputs();
      if (!photoFile) return;
      const url = createPreviewUrlSafely(photoFile);
      if (url) {
        previewUrlRef.current = url;
        setPreviewUrlState(url);
      }
      setFileState(photoFile);
    },
    [clearInputs, previewUrlRef, setFileState, setPreviewUrlState]
  );

  return { setUploadFile, materializeAndSetFile, setCameraPhoto };
}
