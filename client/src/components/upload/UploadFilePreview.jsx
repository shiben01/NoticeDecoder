import React from "react";
import PropTypes from "prop-types";

/** @param {{ name?: string, type?: string, size?: number }} file @param {boolean} isPdf @param {boolean} isImage */
function getFileTypeLabel(file, isPdf, isImage) {
  if (isPdf) return "PDF Document";
  if (!isImage) return "Document";
  const fromType = (file.type || "").replace("image/", "").toUpperCase();
  const fromExt = file.name?.split(".").pop()?.toUpperCase() || "";
  return `${fromType || fromExt} Image`.trim();
}

/** @param {{ isPdf: boolean, isImage: boolean, previewUrl?: string | null, fileName?: string }} props */
function FileThumbnail({ isPdf, isImage, previewUrl, fileName }) {
  if (isPdf) {
    return (
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-rose-500/25 to-red-700/35 border border-rose-400/40 text-rose-300 flex items-center justify-center shadow-[0_0_20px_rgba(244,63,94,0.3)]">
        <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
          picture_as_pdf
        </span>
      </div>
    );
  }
  if (isImage && previewUrl) {
    return (
      <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border-2 border-emerald-400/60 bg-black flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
        <img
          src={previewUrl}
          alt={fileName || "Uploaded notice preview"}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }
  return (
    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-700/35 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
      <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
        image
      </span>
    </div>
  );
}
FileThumbnail.propTypes = {
  isPdf: PropTypes.bool.isRequired,
  isImage: PropTypes.bool.isRequired,
  previewUrl: PropTypes.string,
  fileName: PropTypes.string,
};

/** @param {{ t: import("../../types.js").TranslationDict, onRemove: () => void, onChooseDifferent: () => void }} props */
function PreviewActionButtons({ t, onRemove, onChooseDifferent }) {
  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        aria-label={t.removeFile || "Remove File"}
        className="px-3.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 hover:bg-rose-500 hover:text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          delete
        </span>
        <span>{t.removeFile || "Remove File"}</span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onChooseDifferent();
        }}
        aria-label={t.browseFiles || "Choose Different File"}
        className="px-3.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-slate-200 hover:bg-white/20 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          change_circle
        </span>
        <span>Choose Different</span>
      </button>
    </div>
  );
}
PreviewActionButtons.propTypes = {
  t: PropTypes.object.isRequired,
  onRemove: PropTypes.func.isRequired,
  onChooseDifferent: PropTypes.func.isRequired,
};

/** @param {{ file: { name?: string, type?: string, size: number }, previewUrl?: string | null, isPdf: boolean, isImage: boolean, t: import("../../types.js").TranslationDict, onRemove: () => void, onChooseDifferent: () => void }} props */
export default function UploadFilePreview({
  file,
  previewUrl,
  isPdf,
  isImage,
  t,
  onRemove,
  onChooseDifferent,
}) {
  const fileTypeLabel = getFileTypeLabel(file, isPdf, isImage);
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  return (
    <div className="space-y-4 max-w-md w-full">
      <FileThumbnail isPdf={isPdf} isImage={isImage} previewUrl={previewUrl} fileName={file.name} />
      <div>
        <span className="font-label-md text-white font-bold block truncate max-w-sm mx-auto">
          {file.name}
        </span>
        <span className="font-mono text-xs text-sky-300">
          {fileTypeLabel} • {sizeMb} MB • Ready for analysis
        </span>
      </div>
      <PreviewActionButtons t={t} onRemove={onRemove} onChooseDifferent={onChooseDifferent} />
    </div>
  );
}
UploadFilePreview.propTypes = {
  file: PropTypes.shape({ name: PropTypes.string, type: PropTypes.string, size: PropTypes.number })
    .isRequired,
  previewUrl: PropTypes.string,
  isPdf: PropTypes.bool.isRequired,
  isImage: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
  onRemove: PropTypes.func.isRequired,
  onChooseDifferent: PropTypes.func.isRequired,
};
