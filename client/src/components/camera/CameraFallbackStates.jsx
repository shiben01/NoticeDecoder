import React from "react";
import PropTypes from "prop-types";

/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ t: TranslationDict, onStop: () => void }} props */
function CameraStartingState({ t, onStop }) {
  return (
    <div className="py-12 space-y-4 max-w-md mx-auto">
      <div className="w-12 h-12 border-3 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="font-semibold text-sky-200">{t.startingCamera || "Starting camera..."}</p>
      <button
        type="button"
        onClick={onStop}
        className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-slate-300 cursor-pointer"
      >
        Cancel
      </button>
    </div>
  );
}
CameraStartingState.propTypes = {
  t: PropTypes.object.isRequired,
  onStop: PropTypes.func.isRequired,
};

/** @param {{ t: TranslationDict, onResumeTap: () => void }} props */
function CameraNeedsTapState({ t, onResumeTap }) {
  return (
    <div className="py-10 space-y-4 max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 mx-auto">
        <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
          play_arrow
        </span>
      </div>
      <p className="text-white font-semibold">
        {t.tapToStartPreview || "Tap to start camera preview"}
      </p>
      <button
        type="button"
        onClick={onResumeTap}
        className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm shadow-lg flex items-center gap-2 mx-auto cursor-pointer"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          play_arrow
        </span>
        <span>{t.tapToStartPreview || "Tap to start camera preview"}</span>
      </button>
    </div>
  );
}
CameraNeedsTapState.propTypes = {
  t: PropTypes.object.isRequired,
  onResumeTap: PropTypes.func.isRequired,
};

/** @param {{ errorDetails: { title: string, fix: string }, devices: MediaDeviceInfo[], t: TranslationDict, onStart: (id?: string) => void, onSwitchCamera: () => void }} props */
function CameraErrorAlertBox({ errorDetails, devices, t, onStart, onSwitchCamera }) {
  return (
    <div
      role="alert"
      className="p-4 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-sm space-y-2.5 text-left"
    >
      <div className="flex items-start gap-2.5">
        <span
          className="material-symbols-outlined text-[20px] text-rose-400 shrink-0 mt-0.5"
          aria-hidden="true"
        >
          error
        </span>
        <div className="space-y-1">
          <p className="font-semibold text-white">{errorDetails.title}</p>
          <p className="text-xs text-rose-300/90 leading-relaxed">{errorDetails.fix}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <button
          type="button"
          onClick={() => onStart()}
          className="px-4 py-2 rounded-lg bg-rose-500/30 hover:bg-rose-500/50 border border-rose-400/40 text-xs font-semibold text-rose-100 cursor-pointer"
        >
          {t.retryCamera || "Retry Camera"}
        </button>
        {devices.length > 1 && (
          <button
            type="button"
            onClick={onSwitchCamera}
            className="px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-200 cursor-pointer"
          >
            {t.switchCamera || "Try Other Camera"}
          </button>
        )}
      </div>
    </div>
  );
}
CameraErrorAlertBox.propTypes = {
  errorDetails: PropTypes.object.isRequired,
  devices: PropTypes.array.isRequired,
  t: PropTypes.object.isRequired,
  onStart: PropTypes.func.isRequired,
  onSwitchCamera: PropTypes.func.isRequired,
};

/** @param {{ errorDetails: { title: string, fix: string }, devices: MediaDeviceInfo[], t: TranslationDict, onStart: (id?: string) => void, onSwitchCamera: () => void, onTriggerFileInput: () => void, onSwitchToUpload?: () => void }} props */
function CameraErrorState({
  errorDetails,
  devices,
  t,
  onStart,
  onSwitchCamera,
  onTriggerFileInput,
  onSwitchToUpload,
}) {
  return (
    <div className="space-y-4 py-4 max-w-md mx-auto">
      <CameraErrorAlertBox
        errorDetails={errorDetails}
        devices={devices}
        t={t}
        onStart={onStart}
        onSwitchCamera={onSwitchCamera}
      />
      <button
        type="button"
        id="camera-error-fallback-btn"
        onClick={onTriggerFileInput}
        className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-label-md text-sm font-bold shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
          add_a_photo
        </span>
        <span>{t.takePhotoFallback || "Take a photo with your phone camera / Upload a photo"}</span>
      </button>
      <button
        type="button"
        onClick={onSwitchToUpload}
        className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
      >
        Upload File Instead
      </button>
    </div>
  );
}
CameraErrorState.propTypes = {
  errorDetails: PropTypes.object.isRequired,
  devices: PropTypes.array.isRequired,
  t: PropTypes.object.isRequired,
  onStart: PropTypes.func.isRequired,
  onSwitchCamera: PropTypes.func.isRequired,
  onTriggerFileInput: PropTypes.func.isRequired,
  onSwitchToUpload: PropTypes.func,
};

/** @param {{ t: TranslationDict, onStart: (id?: string) => void, onTriggerFileInput: () => void }} props */
function CameraIdleLauncher({ t, onStart, onTriggerFileInput }) {
  return (
    <div className="space-y-4 py-4 max-w-md mx-auto">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-sky-500/20 to-blue-600/30 border border-sky-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(56,189,248,0.25)]">
        <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
          photo_camera_front
        </span>
      </div>
      <p className="font-headline-sm text-headline-sm text-white font-bold">
        {t.cameraTitle || "Point your webcam or phone camera at the letter"}
      </p>
      <p className="font-body-md text-body-md text-slate-300 leading-relaxed">
        {t.cameraSubtitle ||
          "Ensure the document reference number, heading, and dates are illuminated and clearly in frame."}
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => onStart()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 text-white font-label-md text-label-md font-bold shadow-[0_0_20px_rgba(14,165,233,0.35)] transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            videocam
          </span>
          <span>{t.openLens || "Open Lens Viewfinder"}</span>
        </button>
        <button
          type="button"
          onClick={onTriggerFileInput}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/15 text-slate-200 font-label-md text-label-md transition-all border border-white/15 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px] text-cyan-400" aria-hidden="true">
            add_a_photo
          </span>
          <span>{t.takePhotoFallback || "Take a photo / Upload"}</span>
        </button>
      </div>
    </div>
  );
}
CameraIdleLauncher.propTypes = {
  t: PropTypes.object.isRequired,
  onStart: PropTypes.func.isRequired,
  onTriggerFileInput: PropTypes.func.isRequired,
};

/** @param {{ status: string, errorDetails: { title: string, fix: string } | null, devices: MediaDeviceInfo[], t: TranslationDict, onStart: (id?: string) => void, onStop: () => void, onResumeTap: () => void, onSwitchCamera: () => void, onTriggerFileInput: () => void, onSwitchToUpload?: () => void }} props */
export default function CameraFallbackStates({
  status,
  errorDetails,
  devices,
  t,
  onStart,
  onStop,
  onResumeTap,
  onSwitchCamera,
  onTriggerFileInput,
  onSwitchToUpload,
}) {
  if (status === "starting") return <CameraStartingState t={t} onStop={onStop} />;
  if (status === "needs-tap") return <CameraNeedsTapState t={t} onResumeTap={onResumeTap} />;
  if (status === "error" && errorDetails) {
    return (
      <CameraErrorState
        errorDetails={errorDetails}
        devices={devices}
        t={t}
        onStart={onStart}
        onSwitchCamera={onSwitchCamera}
        onTriggerFileInput={onTriggerFileInput}
        onSwitchToUpload={onSwitchToUpload}
      />
    );
  }
  if (status === "idle")
    return <CameraIdleLauncher t={t} onStart={onStart} onTriggerFileInput={onTriggerFileInput} />;
  return null;
}
CameraFallbackStates.propTypes = {
  status: PropTypes.string.isRequired,
  errorDetails: PropTypes.shape({ title: PropTypes.string, fix: PropTypes.string }),
  devices: PropTypes.array.isRequired,
  t: PropTypes.object.isRequired,
  onStart: PropTypes.func.isRequired,
  onStop: PropTypes.func.isRequired,
  onResumeTap: PropTypes.func.isRequired,
  onSwitchCamera: PropTypes.func.isRequired,
  onTriggerFileInput: PropTypes.func.isRequired,
  onSwitchToUpload: PropTypes.func,
};
