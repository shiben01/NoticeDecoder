import React, { useRef, useState, useEffect } from "react";
import { materializeNoticeFile } from "../utils/fileUtils.js";

export default function UploadPanel({
  noticeInput,
  selectedFile: legacySelectedFile,
  setSelectedFile: legacySetSelectedFile,
  validateAndSetFile: legacyValidateAndSetFile,
  t,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLocalReading, setIsLocalReading] = useState(false);
  const fileInputRef = useRef(null);

  // Register the file input element with noticeInput to ensure value can be reset
  useEffect(() => {
    if (noticeInput?.registerFileInput && fileInputRef.current) {
      noticeInput.registerFileInput(fileInputRef.current);
    }
    return () => {
      if (noticeInput?.unregisterFileInput && fileInputRef.current) {
        noticeInput.unregisterFileInput(fileInputRef.current);
      }
    };
  }, [noticeInput]);

  const isReadingFile = noticeInput?.isReadingFile || isLocalReading;
  const currentFile = noticeInput ? noticeInput.file : legacySelectedFile;
  const currentPreviewUrl = noticeInput ? noticeInput.previewUrl : null;

  const handleSelectFile = async (rawFile) => {
    if (!rawFile) return;

    // Detect if file comes from cloud storage (Google Drive SAF) with empty/generic MIME or 0 initial size
    const isCloudOrGeneric =
      !rawFile.type ||
      rawFile.type === "application/octet-stream" ||
      rawFile.type === "binary/octet-stream" ||
      rawFile.type === "application/download" ||
      rawFile.type === "application/x-download" ||
      rawFile.size === 0;

    if (isCloudOrGeneric) {
      if (noticeInput?.materializeAndSetFile) {
        await noticeInput.materializeAndSetFile(rawFile);
        return;
      }
      setIsLocalReading(true);
      try {
        const materialized = await materializeNoticeFile(rawFile);
        if (noticeInput?.setUploadFile) {
          noticeInput.setUploadFile(materialized);
        } else if (typeof legacyValidateAndSetFile === "function") {
          legacyValidateAndSetFile(materialized);
        } else if (typeof legacySetSelectedFile === "function") {
          legacySetSelectedFile(materialized);
        }
      } catch (err) {
        noticeInput?.setError?.(err.message);
      } finally {
        setIsLocalReading(false);
      }
      return;
    }

    // Standard local file with valid MIME and size: set synchronously
    if (noticeInput?.setUploadFile) {
      noticeInput.setUploadFile(rawFile);
    } else if (typeof legacyValidateAndSetFile === "function") {
      legacyValidateAndSetFile(rawFile);
    } else if (typeof legacySetSelectedFile === "function") {
      legacySetSelectedFile(rawFile);
    }
  };

  const handleRemoveFile = () => {
    if (noticeInput) {
      noticeInput.removeFile();
    } else if (typeof legacySetSelectedFile === "function") {
      legacySetSelectedFile(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectFile(e.dataTransfer.files[0]);
    }
  };

  const currentMime = (currentFile?.type || "").toLowerCase();
  const currentName = (currentFile?.name || "").toLowerCase();
  const isPdf =
    currentMime === "application/pdf" ||
    currentMime === "application/x-pdf" ||
    currentMime === "application/acrobat" ||
    currentMime === "applications/vnd.pdf" ||
    currentMime === "text/pdf" ||
    currentName.endsWith(".pdf");

  const isImage =
    currentMime.startsWith("image/") ||
    /\.(jpe?g|png|webp)$/i.test(currentName);

  return (
    <div className="relative group" id="panel-upload">
      <input
        type="file"
        ref={fileInputRef}
        onClick={(e) => {
          e.target.value = "";
        }}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleSelectFile(e.target.files[0]);
          }
        }}
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.jpg,.jpeg,.png,.webp"
        className="hidden"
        aria-label="Upload notice file"
      />

      <div
        role="button"
        tabIndex={0}
        aria-label={t.dropTitle || "Upload notice file"}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current && fileInputRef.current.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`w-full rounded-2xl bg-gradient-to-b transition-all p-8 md:p-12 text-center flex flex-col items-center justify-center min-h-[260px] relative overflow-hidden group shadow-inner cursor-pointer border-2 border-dashed ${
          isDragging
            ? "from-sky-500/20 to-blue-700/30 border-cyan-400 scale-[1.01]"
            : "from-[#0e1938]/70 to-[#080d21]/70 hover:from-[#13224d]/80 hover:to-[#0a112a]/80 border-sky-400/35 hover:border-sky-300/60"
        }`}
      >
        {/* Corner accent brackets from Stitch design */}
        <div className="absolute top-3 left-3 w-4 h-4 rounded-tl border-t-2 border-l-2 border-sky-400 pointer-events-none"></div>
        <div className="absolute top-3 right-3 w-4 h-4 rounded-tr border-t-2 border-r-2 border-sky-400 pointer-events-none"></div>
        <div className="absolute bottom-3 left-3 w-4 h-4 rounded-bl border-b-2 border-l-2 border-sky-400 pointer-events-none"></div>
        <div className="absolute bottom-3 right-3 w-4 h-4 rounded-br border-b-2 border-r-2 border-sky-400 pointer-events-none"></div>

        {isReadingFile ? (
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
              <span className="font-label-md text-white font-bold block">
                Reading cloud document...
              </span>
              <span className="text-xs text-sky-300">
                Resolving file from Google Drive / Cloud Storage
              </span>
            </div>
          </div>
        ) : currentFile ? (
          <div className="space-y-4 max-w-md w-full">
            {isPdf ? (
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-rose-500/25 to-red-700/35 border border-rose-400/40 text-rose-300 flex items-center justify-center shadow-[0_0_20px_rgba(244,63,94,0.3)]">
                <span
                  className="material-symbols-outlined text-[36px]"
                  aria-hidden="true"
                >
                  picture_as_pdf
                </span>
              </div>
            ) : isImage && currentPreviewUrl ? (
              <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border-2 border-emerald-400/60 bg-black flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <img
                  src={currentPreviewUrl}
                  alt={currentFile.name}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-700/35 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <span
                  className="material-symbols-outlined text-[36px]"
                  aria-hidden="true"
                >
                  image
                </span>
              </div>
            )}

            <div>
              <span className="font-label-md text-white font-bold block truncate max-w-sm mx-auto">
                {currentFile.name}
              </span>
              <span className="font-mono text-xs text-sky-300">
                {isPdf
                  ? "PDF Document"
                  : isImage
                  ? ((currentFile.type || "").replace("image/", "").toUpperCase() ||
                      (currentFile.name?.split(".").pop()?.toUpperCase() ?? "")) +
                    " Image"
                  : "Document"}{" "}
                • {(currentFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for
                analysis
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveFile();
                }}
                aria-label={t.removeFile || "Remove File"}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 hover:bg-rose-500 hover:text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  delete
                </span>
                <span>{t.removeFile || "Remove File"}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current && fileInputRef.current.click();
                }}
                aria-label={t.browseFiles || "Choose Different File"}
                className="px-3.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-slate-200 hover:bg-white/20 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  change_circle
                </span>
                <span>Choose Different</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative mb-space-lg">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sky-500/25 to-blue-700/35 border border-sky-400/40 text-cyan-300 flex items-center justify-center shadow-[0_0_25px_rgba(56,189,248,0.25)] transform group-hover:scale-105 transition-transform">
                <span
                  className="material-symbols-outlined text-[36px] text-sky-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]"
                  aria-hidden="true"
                >
                  document_scanner
                </span>
              </div>
              <div className="absolute -bottom-1 -right-2 w-7 h-7 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-[0_0_12px_#22d3ee] font-bold">
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  add
                </span>
              </div>
            </div>

            <h3 className="font-headline-sm text-headline-sm text-white font-bold mb-2 leading-relaxed">
              {t.dropTitle}
              <span className="text-sky-300 underline decoration-sky-400 underline-offset-4 group-hover:text-cyan-200 transition-colors">
                {t.browseFiles}
              </span>
            </h3>
            <p className="font-body-md text-body-md text-slate-300 max-w-md leading-relaxed">
              {t.uploadDesc}
            </p>

            <div className="mt-space-lg flex flex-wrap items-center justify-center gap-3">
              <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
                {t.tagPdf}
              </span>
              <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
                {t.tagPhotos}
              </span>
              <span className="px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-slate-200 font-label-sm text-label-sm shadow-sm font-medium tracking-wide">
                {t.tagScans}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
