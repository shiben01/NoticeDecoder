import React from "react";
import PropTypes from "prop-types";
import ViewfinderOverlay from "./ViewfinderOverlay.jsx";
import ViewfinderToolbar from "./ViewfinderToolbar.jsx";

/** @typedef {import("../../types.js").DocumentBounds} DocumentBounds */
/** @typedef {import("../../types.js").TranslationDict} TranslationDict */

/** @param {{ videoRef: import("react").MutableRefObject<HTMLVideoElement | null>, status: string, isCapturingFlash: boolean, detectedBounds: DocumentBounds | null, isDocumentReady: boolean, activeLabel: string, resolution: string, devices: MediaDeviceInfo[], enhanceEnabled: boolean, autoCaptureEnabled: boolean, t: TranslationDict, onCapture: () => void, onSwitchCamera: () => void, onToggleEnhance: () => void, onToggleAutoCapture: () => void, onTriggerUpload: () => void, onStop: () => void }} props */
export default function CameraViewfinder(props) {
  const {
    videoRef,
    status,
    isCapturingFlash,
    detectedBounds,
    isDocumentReady,
    activeLabel,
    resolution,
    t,
  } = props;
  const frameCls = `relative rounded-2xl overflow-hidden border-2 border-sky-400/50 bg-black aspect-video flex items-center justify-center shadow-[0_0_30px_rgba(14,165,233,0.3)] group max-w-xl mx-auto ${status === "live" ? "block" : "hidden"}`;
  return (
    <>
      <div className={frameCls}>
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        {isCapturingFlash && (
          <div className="absolute inset-0 bg-white/95 z-40 animate-ping pointer-events-none" />
        )}
        <ViewfinderOverlay
          detectedBounds={detectedBounds}
          isDocumentReady={isDocumentReady}
          t={t}
        />
      </div>
      {status === "live" && (
        <div className="space-y-4 max-w-xl mx-auto">
          <div
            id="camera-diagnostics-info"
            className="text-xs font-mono text-slate-400 text-center tracking-tight"
          >
            Camera: {activeLabel || "Integrated Camera"}
            {resolution ? `, ${resolution}` : ""}
          </div>
          <p className="text-xs text-slate-400 text-center">
            {t.cameraTip || "Place the paper flat, in good light, and hold steady."}
          </p>
          <ViewfinderToolbar {...props} />
        </div>
      )}
    </>
  );
}

CameraViewfinder.propTypes = {
  videoRef: PropTypes.object.isRequired,
  status: PropTypes.string.isRequired,
  isCapturingFlash: PropTypes.bool.isRequired,
  detectedBounds: PropTypes.object,
  isDocumentReady: PropTypes.bool.isRequired,
  activeLabel: PropTypes.string.isRequired,
  resolution: PropTypes.string.isRequired,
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
