import React, { useRef } from "react";
import PropTypes from "prop-types";
import { enExtended } from "../translations/enExtended.js";
import { getCameraErrorDetails } from "./camera/cameraErrors.js";
import { useCameraPanelController } from "./camera/cameraCaptureHooks.js";
import CameraCapturedPreview from "./camera/CameraCapturedPreview.jsx";
import CameraViewfinder from "./camera/CameraViewfinder.jsx";
import CameraFallbackStates from "./camera/CameraFallbackStates.jsx";

/** @typedef {import("../types.js").NoticeInputController} NoticeInputController */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @param {{ message?: string | null }} props */
function CaptureToastAlert({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="px-4 py-2.5 rounded-xl bg-rose-500 text-white font-label-md text-sm font-semibold shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-fade-in flex items-center justify-center gap-2 max-w-md mx-auto"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        warning
      </span>
      <span>{message}</span>
    </div>
  );
}
CaptureToastAlert.propTypes = { message: PropTypes.string };

/** @param {{ ctrl: any, t: TranslationDict, onTriggerUpload: () => void, onSwitchToUpload?: () => void }} props */
function CameraLiveAndFallback({ ctrl, t, onTriggerUpload, onSwitchToUpload }) {
  const { scanner } = ctrl;
  return (
    <>
      <CameraViewfinder
        videoRef={scanner.videoRef}
        status={scanner.status}
        isCapturingFlash={ctrl.isCapturingFlash}
        detectedBounds={ctrl.detectedBounds}
        isDocumentReady={ctrl.isDocumentReady}
        activeLabel={scanner.activeLabel}
        resolution={scanner.resolution}
        devices={scanner.devices}
        enhanceEnabled={ctrl.enhanceEnabled}
        autoCaptureEnabled={ctrl.autoCaptureEnabled}
        t={t}
        onCapture={() => ctrl.executeCapture(ctrl.detectedBounds)}
        onSwitchCamera={ctrl.handleSwitchCamera}
        onToggleEnhance={() => ctrl.setEnhanceEnabled((/** @type {boolean} */ v) => !v)}
        onToggleAutoCapture={() => ctrl.setAutoCaptureEnabled((/** @type {boolean} */ v) => !v)}
        onTriggerUpload={onTriggerUpload}
        onStop={scanner.stop}
      />
      <CaptureToastAlert message={ctrl.captureToast} />
      <CameraFallbackStates
        status={scanner.status}
        errorDetails={scanner.errorCode ? getCameraErrorDetails(scanner.errorCode, t) : null}
        devices={scanner.devices}
        t={t}
        onStart={scanner.start}
        onStop={scanner.stop}
        onResumeTap={scanner.resumeTap}
        onSwitchCamera={ctrl.handleSwitchCamera}
        onTriggerFileInput={onTriggerUpload}
        onSwitchToUpload={onSwitchToUpload}
      />
    </>
  );
}
CameraLiveAndFallback.propTypes = {
  ctrl: PropTypes.object.isRequired,
  t: PropTypes.object.isRequired,
  onTriggerUpload: PropTypes.func.isRequired,
  onSwitchToUpload: PropTypes.func,
};

/** @param {{ ctrl: any, dict: TranslationDict, fileInputRef: import("react").MutableRefObject<HTMLInputElement | null>, onAnalyze?: () => void, onSwitchToUpload?: () => void }} props */
function CameraPanelBody({ ctrl, dict, fileInputRef, onAnalyze, onSwitchToUpload }) {
  return ctrl.capturedPreviewUrl ? (
    <CameraCapturedPreview
      previewUrl={ctrl.capturedPreviewUrl}
      t={dict}
      onAnalyze={onAnalyze}
      onRetake={ctrl.handleRetake}
    />
  ) : (
    <CameraLiveAndFallback
      ctrl={ctrl}
      t={dict}
      onTriggerUpload={() => fileInputRef.current?.click()}
      onSwitchToUpload={onSwitchToUpload}
    />
  );
}
CameraPanelBody.propTypes = {
  ctrl: PropTypes.object.isRequired,
  dict: PropTypes.object.isRequired,
  fileInputRef: PropTypes.object.isRequired,
  onAnalyze: PropTypes.func,
  onSwitchToUpload: PropTypes.func,
};

/** @param {{ noticeInput?: NoticeInputController, t: TranslationDict, onCaptureFile?: (f: File) => void, onAnalyze?: () => void, onSwitchToUpload?: () => void, autoStart?: boolean }} props */
export default function CameraPanel({
  noticeInput,
  t,
  onCaptureFile,
  onAnalyze,
  onSwitchToUpload,
  autoStart = false,
}) {
  const dict = /** @type {TranslationDict} */ (t.cameraTitle ? t : { ...enExtended, ...t });
  /** @type {import("react").MutableRefObject<HTMLInputElement | null>} */
  const fileInputRef = useRef(null);
  const ctrl = useCameraPanelController({
    fileInputRef,
    noticeInput,
    t: dict,
    onCaptureFile,
    autoStart,
  });

  return (
    <div
      className="p-4 md:p-6 rounded-2xl bg-[#080d21] border border-sky-400/20 text-center space-y-4"
      id="panel-camera"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={ctrl.handleFallbackFileChange}
        className="hidden"
        id="camera-fallback-file-input"
      />
      <CameraPanelBody
        ctrl={ctrl}
        dict={dict}
        fileInputRef={fileInputRef}
        onAnalyze={onAnalyze}
        onSwitchToUpload={onSwitchToUpload}
      />
    </div>
  );
}
CameraPanel.propTypes = {
  noticeInput: PropTypes.object,
  t: PropTypes.object.isRequired,
  onCaptureFile: PropTypes.func,
  onAnalyze: PropTypes.func,
  onSwitchToUpload: PropTypes.func,
  autoStart: PropTypes.bool,
};
