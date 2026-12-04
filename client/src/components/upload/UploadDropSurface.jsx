import React, { lazy, Suspense } from "react";
import PropTypes from "prop-types";
import { isImageFile, isPdfFile } from "../../utils/fileUtils.js";
import UploadDropzonePrompt from "./UploadDropzonePrompt.jsx";

const UploadFilePreview = lazy(() => import("./UploadFilePreview.jsx"));

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

function UploadReadingSpinner() {
  return (
    <div
      className="flex flex-col items-center justify-center space-y-3 py-6"
      role="status"
      aria-live="polite"
    >
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500/25 to-blue-700/35 border border-sky-400/40 text-cyan-300 flex items-center justify-center shadow-[0_0_25px_rgba(56,189,248,0.25)]">
        <span className="material-symbols-outlined text-[32px] text-sky-400 animate-spin">
          sync
        </span>
      </div>
      <div>
        <span className="font-label-md text-white font-bold block">Preparing file...</span>
        <span className="text-xs text-sky-300">Reading document into memory</span>
      </div>
    </div>
  );
}

/** @param {{ isReadingFile: boolean, currentFile?: File | null, currentPreviewUrl?: string | null, t: TranslationDict, handleRemoveFile: () => void, openPicker: () => void }} props */
export function UploadZoneBody({
  isReadingFile,
  currentFile,
  currentPreviewUrl,
  t,
  handleRemoveFile,
  openPicker,
}) {
  if (isReadingFile) return <UploadReadingSpinner />;
  if (currentFile) {
    return (
      <Suspense fallback={null}>
        <UploadFilePreview
          file={currentFile}
          previewUrl={currentPreviewUrl}
          isPdf={isPdfFile(currentFile)}
          isImage={isImageFile(currentFile)}
          t={t}
          onRemove={handleRemoveFile}
          onChooseDifferent={openPicker}
        />
      </Suspense>
    );
  }
  return <UploadDropzonePrompt t={t} />;
}
UploadZoneBody.propTypes = {
  isReadingFile: PropTypes.bool.isRequired,
  currentFile: PropTypes.object,
  currentPreviewUrl: PropTypes.string,
  t: PropTypes.object.isRequired,
  handleRemoveFile: PropTypes.func.isRequired,
  openPicker: PropTypes.func.isRequired,
};

const DROPZONE_BASE_CLS =
  "w-full rounded-2xl bg-gradient-to-b transition-all p-8 md:p-12 text-center flex flex-col items-center justify-center min-h-[260px] relative overflow-hidden group shadow-inner cursor-pointer border-2 border-dashed";

/** @param {{ isDragging: boolean, hasFile?: boolean, onOpen: () => void, onDropFile: (f: File) => void, setIsDragging: (b: boolean) => void, children: import("react").ReactNode }} props */
export function UploadDropSurface({
  isDragging,
  hasFile = false,
  onOpen,
  onDropFile,
  setIsDragging,
  children,
}) {
  const tone = isDragging
    ? "from-sky-500/20 to-blue-700/30 border-cyan-400 scale-[1.01]"
    : "from-[#0e1938]/70 to-[#080d21]/70 hover:from-[#13224d]/80 hover:to-[#0a112a]/80 border-sky-400/35 hover:border-sky-300/60";
  return (
    <div
      role={hasFile ? undefined : "button"}
      tabIndex={hasFile ? undefined : 0}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.[0]) onDropFile(e.dataTransfer.files[0]);
      }}
      onClick={hasFile ? undefined : onOpen}
      onKeyDown={(e) => {
        if (!hasFile && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`${DROPZONE_BASE_CLS} ${tone}`}
    >
      <div className="absolute top-3 left-3 w-4 h-4 rounded-tl border-t-2 border-l-2 border-sky-400 pointer-events-none" />
      <div className="absolute top-3 right-3 w-4 h-4 rounded-tr border-t-2 border-r-2 border-sky-400 pointer-events-none" />
      <div className="absolute bottom-3 left-3 w-4 h-4 rounded-bl border-b-2 border-l-2 border-sky-400 pointer-events-none" />
      <div className="absolute bottom-3 right-3 w-4 h-4 rounded-br border-b-2 border-r-2 border-sky-400 pointer-events-none" />
      {children}
    </div>
  );
}
UploadDropSurface.propTypes = {
  isDragging: PropTypes.bool.isRequired,
  hasFile: PropTypes.bool,
  onOpen: PropTypes.func.isRequired,
  onDropFile: PropTypes.func.isRequired,
  setIsDragging: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired,
};
