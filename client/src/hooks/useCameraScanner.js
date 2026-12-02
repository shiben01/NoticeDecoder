import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { captureVideoFrameBlob, frameStats, isBlackFrame, withTimeout } from "./cameraHelpers.js";
import { runCameraStartFlow, useScannerLifecycle } from "./cameraStartFlow.js";

export { frameStats, isBlackFrame, withTimeout };

/** @param {any} params */
function useCameraControls({ videoRef, streamRef, reqRef, triedNextRef, startRef, setters }) {
  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((/** @type {MediaStreamTrack} */ t) => t.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      video.srcObject = null;
    }
  }, [streamRef, videoRef]);
  const stop = useCallback(() => {
    reqRef.current += 1;
    releaseStream();
    setters.setStatus("idle");
    setters.setErrorCode(null);
  }, [releaseStream, reqRef, setters]);
  const start = useCallback(
    (/** @type {string | undefined} */ id = undefined) =>
      runCameraStartFlow(
        id,
        { reqRef, streamRef, videoRef, triedNextRef, startRef },
        { releaseStream, ...setters }
      ),
    [releaseStream, reqRef, setters, startRef, streamRef, triedNextRef, videoRef]
  );
  useEffect(() => {
    startRef.current = start;
  }, [start, startRef]);
  useScannerLifecycle(releaseStream, stop, reqRef);
  return { start, stop };
}

function useCameraStateFields() {
  const [status, setStatus] = useState("idle");
  const [errorCode, setErrorCode] = useState(/** @type {string | null} */ (null));
  const [devices, setDevices] = useState(/** @type {MediaDeviceInfo[]} */ ([]));
  const [activeLabel, setActiveLabel] = useState("");
  const [resolution, setResolution] = useState("");
  const setters = useMemo(
    () => ({ setStatus, setErrorCode, setDevices, setActiveLabel, setResolution }),
    []
  );
  return { status, errorCode, devices, activeLabel, resolution, setters };
}

/** React hook managing webcam acquisition, frame black-screen fallback, and capture. */
export function useCameraScanner() {
  const videoRef = useRef(/** @type {HTMLVideoElement | null} */ (null));
  const streamRef = useRef(/** @type {MediaStream | null} */ (null));
  const reqRef = useRef(0);
  const triedNextRef = useRef(false);
  const startRef = useRef(/** @type {((id?: string) => Promise<unknown>) | null} */ (null));
  const { status, errorCode, devices, activeLabel, resolution, setters } = useCameraStateFields();

  const { start, stop } = useCameraControls({
    videoRef,
    streamRef,
    reqRef,
    triedNextRef,
    startRef,
    setters,
  });
  const resumeTap = useCallback(async () => {
    if (videoRef.current) {
      try {
        await videoRef.current.play();
        setters.setStatus("live");
      } catch {
        /* ignore */
      }
    }
  }, [setters]);
  const capture = useCallback(
    async (crop = null, enhance = true) => captureVideoFrameBlob(videoRef.current, crop, enhance),
    []
  );

  return {
    videoRef,
    status,
    errorCode,
    devices,
    activeLabel,
    resolution,
    start,
    stop,
    capture,
    resumeTap,
  };
}
