import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ devices: MediaDeviceInfo[], onCapture: () => void, onSwitchCamera: () => void, t: TranslationDict }} props */
function CaptureActionButtons({ devices, onCapture, onSwitchCamera, t }) {
  return (
    <>
      <button
        type="button"
        onClick={onCapture}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-label-md text-label-md font-bold shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          photo_camera
        </span>
        <span>{t.manualCaptureBtn || "Capture Document"}</span>
      </button>
      {devices.length > 1 && (
        <button
          type="button"
          onClick={onSwitchCamera}
          aria-label={t.switchCamera || "Switch camera"}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            cameraswitch
          </span>
          <span>{t.switchCamera || "Switch camera"}</span>
        </button>
      )}
    </>
  );
}
CaptureActionButtons.propTypes = {
  devices: PropTypes.array.isRequired,
  onCapture: PropTypes.func.isRequired,
  onSwitchCamera: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ enhanceEnabled: boolean, autoCaptureEnabled: boolean, t: TranslationDict, onToggleEnhance: () => void, onToggleAutoCapture: () => void }} props */
function ModeToggleButtons({
  enhanceEnabled,
  autoCaptureEnabled,
  t,
  onToggleEnhance,
  onToggleAutoCapture,
}) {
  const enhanceCls = enhanceEnabled
    ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
    : "bg-white/[0.06] border-white/10 text-slate-400";
  const autoCls = autoCaptureEnabled
    ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-300"
    : "bg-white/[0.06] border-white/10 text-slate-400";
  return (
    <>
      <button
        type="button"
        onClick={onToggleEnhance}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-label-sm font-label-sm transition-all border cursor-pointer ${enhanceCls}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          auto_fix_high
        </span>
        <span>
          {enhanceEnabled
            ? t.enhanceToggleOn || "Enhance: ON"
            : t.enhanceToggleOff || "Enhance: OFF"}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleAutoCapture}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-label-sm font-label-sm transition-all border cursor-pointer ${autoCls}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {autoCaptureEnabled ? "lock" : "lock_open"}
        </span>
        <span>{autoCaptureEnabled ? "Auto-Lock: ON" : "Auto-Lock: OFF"}</span>
      </button>
    </>
  );
}
ModeToggleButtons.propTypes = {
  enhanceEnabled: PropTypes.bool.isRequired,
  autoCaptureEnabled: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
  onToggleEnhance: PropTypes.func.isRequired,
  onToggleAutoCapture: PropTypes.func.isRequired,
};

/** @param {{ t: TranslationDict, onTriggerUpload: () => void, onStop: () => void }} props */
function SecondaryUtilityButtons({ t, onTriggerUpload, onStop }) {
  return (
    <>
      <button
        type="button"
        onClick={onTriggerUpload}
        title={t.takePhotoFallback}
        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          file_upload
        </span>
        <span>Upload / Photo</span>
      </button>
      <button
        type="button"
        onClick={onStop}
        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-300 font-label-sm text-label-sm transition-all border border-white/10 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          cancel
        </span>
        <span>{t.closeLens || "Close Camera"}</span>
      </button>
    </>
  );
}
SecondaryUtilityButtons.propTypes = {
  t: PropTypes.object.isRequired,
  onTriggerUpload: PropTypes.func.isRequired,
  onStop: PropTypes.func.isRequired,
};

/** @param {{ devices: MediaDeviceInfo[], enhanceEnabled: boolean, autoCaptureEnabled: boolean, t: TranslationDict, onCapture: () => void, onSwitchCamera: () => void, onToggleEnhance: () => void, onToggleAutoCapture: () => void, onTriggerUpload: () => void, onStop: () => void }} props */
export default function ViewfinderToolbar({
  devices,
  enhanceEnabled,
  autoCaptureEnabled,
  t,
  onCapture,
  onSwitchCamera,
  onToggleEnhance,
  onToggleAutoCapture,
  onTriggerUpload,
  onStop,
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <CaptureActionButtons
        devices={devices}
        onCapture={onCapture}
        onSwitchCamera={onSwitchCamera}
        t={t}
      />
      <ModeToggleButtons
        enhanceEnabled={enhanceEnabled}
        autoCaptureEnabled={autoCaptureEnabled}
        t={t}
        onToggleEnhance={onToggleEnhance}
        onToggleAutoCapture={onToggleAutoCapture}
      />
      <SecondaryUtilityButtons t={t} onTriggerUpload={onTriggerUpload} onStop={onStop} />
    </div>
  );
}
ViewfinderToolbar.propTypes = {
  devices: PropTypes.array.isRequired,
  enhanceEnabled: PropTypes.bool.isRequired,
  autoCaptureEnabled: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
  onCapture: PropTypes.func.isRequired,
  onSwitchCamera: PropTypes.func.isRequired,
  onToggleEnhance: PropTypes.func.isRequired,
  onToggleAutoCapture: PropTypes.func.isRequired,
  onTriggerUpload: PropTypes.func.isRequired,
  onStop: PropTypes.func.isRequired,
};
