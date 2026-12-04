import React, { useRef, useState, useEffect } from "react";
import PropTypes from "prop-types";
import { isValidNoticeFile, materializeNoticeFile } from "../utils/fileUtils.js";
import { CLIENT_ERROR_MESSAGES } from "../constants.js";
import { UploadDropSurface, UploadZoneBody } from "./upload/UploadDropSurface.jsx";

/** @typedef {import("../types.js").NoticeInputController} NoticeInputController */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @param {any} err */
function resolveUploadErrorMessage(err) {
  const driveCodes = ["DRIVE_ACCESS_BLOCKED", "EMPTY_FILE"];
  const isDriveIssue =
    err?.name === "GoogleDriveAccessError" ||
    err?.name === "NotReadableError" ||
    driveCodes.includes(err?.code);
  return isDriveIssue
    ? CLIENT_ERROR_MESSAGES.DRIVE_BLOCKED
    : err?.message || "Failed to read the selected file.";
}

/** @param {File} rawFile @param {any} targets */
async function materializeAndApplyFile(
  rawFile,
  { noticeInput, legacyValidateAndSetFile, legacySetSelectedFile }
) {
  if (noticeInput && typeof noticeInput.materializeAndSetFile === "function") {
    await noticeInput.materializeAndSetFile(rawFile);
    return;
  }
  const cloned = await materializeNoticeFile(rawFile);
  if (noticeInput && typeof noticeInput.setUploadFile === "function")
    noticeInput.setUploadFile(cloned);
  else if (typeof legacyValidateAndSetFile === "function") legacyValidateAndSetFile(cloned);
  else if (typeof legacySetSelectedFile === "function") legacySetSelectedFile(cloned);
}

/** @param {any} params */
async function processSelectedUploadFile({
  rawFile,
  noticeInput,
  legacyValidateAndSetFile,
  legacySetSelectedFile,
  setIsLocalReading,
}) {
  if (!rawFile) return;
  if (!isValidNoticeFile(rawFile)) {
    noticeInput?.setError?.(CLIENT_ERROR_MESSAGES.UNSUPPORTED_FILE);
    return;
  }
  setIsLocalReading(true);
  try {
    await materializeAndApplyFile(rawFile, {
      noticeInput,
      legacyValidateAndSetFile,
      legacySetSelectedFile,
    });
  } catch (err) {
    noticeInput?.setError?.(resolveUploadErrorMessage(err));
  } finally {
    setIsLocalReading(false);
  }
}

/** @param {any} params */
function useUploadPanelController({
  noticeInput,
  legacyValidateAndSetFile,
  legacySetSelectedFile,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLocalReading, setIsLocalReading] = useState(false);
  /** @type {import("react").MutableRefObject<HTMLInputElement | null>} */
  const fileInputRef = useRef(null);
  useEffect(() => {
    const el = fileInputRef.current;
    if (noticeInput?.registerFileInput && el) noticeInput.registerFileInput(el);
    return () => {
      if (noticeInput?.unregisterFileInput && el) noticeInput.unregisterFileInput(el);
    };
  }, [noticeInput]);

  const handleSelectFile = (/** @type {File} */ rawFile) =>
    processSelectedUploadFile({
      rawFile,
      noticeInput,
      legacyValidateAndSetFile,
      legacySetSelectedFile,
      setIsLocalReading,
    });
  const handleRemoveFile = () => {
    if (noticeInput) noticeInput.removeFile();
    else if (typeof legacySetSelectedFile === "function") legacySetSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  return {
    isDragging,
    setIsDragging,
    isLocalReading,
    fileInputRef,
    handleSelectFile,
    handleRemoveFile,
    openPicker: () => fileInputRef.current?.click(),
  };
}

/** @param {{ fileInputRef: import("react").MutableRefObject<HTMLInputElement | null>, onSelect: (f: File) => void }} props */
function HiddenUploadInput({ fileInputRef, onSelect }) {
  return (
    <input
      type="file"
      ref={fileInputRef}
      accept="image/*,.pdf"
      className="hidden"
      aria-label="Upload notice file"
      onClick={(e) => {
        /** @type {HTMLInputElement} */ (e.target).value = "";
      }}
      onChange={(e) => {
        if (e.target.files?.[0]) onSelect(e.target.files[0]);
      }}
    />
  );
}
HiddenUploadInput.propTypes = {
  fileInputRef: PropTypes.object.isRequired,
  onSelect: PropTypes.func.isRequired,
};

/** @param {{ noticeInput?: NoticeInputController, selectedFile?: File | null, setSelectedFile?: (f: File | null) => void, validateAndSetFile?: (f: File) => void, t: TranslationDict }} props */
export default function UploadPanel({
  noticeInput,
  selectedFile: legacySelectedFile,
  setSelectedFile: legacySetSelectedFile,
  validateAndSetFile: legacyValidateAndSetFile,
  t,
}) {
  const {
    isDragging,
    setIsDragging,
    isLocalReading,
    fileInputRef,
    handleSelectFile,
    handleRemoveFile,
    openPicker,
  } = useUploadPanelController({ noticeInput, legacyValidateAndSetFile, legacySetSelectedFile });
  const isReadingFile = Boolean(noticeInput?.isReadingFile || isLocalReading);
  const currentFile = noticeInput ? noticeInput.file : legacySelectedFile;
  const currentPreviewUrl = noticeInput ? noticeInput.previewUrl : null;
  return (
    <div className="relative group" id="panel-upload">
      <HiddenUploadInput fileInputRef={fileInputRef} onSelect={handleSelectFile} />
      <UploadDropSurface
        isDragging={isDragging}
        hasFile={Boolean(currentFile)}
        onOpen={openPicker}
        onDropFile={handleSelectFile}
        setIsDragging={setIsDragging}
      >
        <UploadZoneBody
          isReadingFile={isReadingFile}
          currentFile={currentFile}
          currentPreviewUrl={currentPreviewUrl}
          t={t}
          handleRemoveFile={handleRemoveFile}
          openPicker={openPicker}
        />
      </UploadDropSurface>
    </div>
  );
}
UploadPanel.propTypes = {
  noticeInput: PropTypes.object,
  selectedFile: PropTypes.object,
  setSelectedFile: PropTypes.func,
  validateAndSetFile: PropTypes.func,
  t: PropTypes.object.isRequired,
};
