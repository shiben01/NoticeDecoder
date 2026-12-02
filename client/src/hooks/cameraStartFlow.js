import { useEffect } from "react";
import {
  FIRST_FRAME_TIMEOUT_MS,
  IR_LABEL,
  acquireMediaStream,
  buildCameraConstraints,
  listVideoDevices,
  persistDeviceId,
  readSavedDeviceId,
  waitForRealFrame,
} from "./cameraHelpers.js";

/** @param {HTMLVideoElement} video @param {MediaStream} stream */
async function attachAndPlayVideo(video, stream) {
  video.muted = true;
  video.setAttribute("playsinline", "");
  video.srcObject = stream;
  try {
    await video.play();
    return { needsTap: false };
  } catch (/** @type {any} */ e) {
    return { needsTap: e?.name !== "AbortError" };
  }
}

/** @param {any} params */
async function finalizeCameraSession({ video, track, ok, preferredDeviceId, refs, actions, fail }) {
  const list = await listVideoDevices();
  actions.setDevices(list);
  const settings = track?.getSettings?.() || {};
  actions.setActiveLabel(track?.label || "");
  if (!ok) {
    const next = list.find(
      (d) =>
        d.deviceId !== settings.deviceId &&
        !IR_LABEL.test(d.label) &&
        preferredDeviceId !== d.deviceId
    );
    if (next && !refs.triedNextRef.current) {
      refs.triedNextRef.current = true;
      return refs.startRef.current?.(next.deviceId);
    }
    refs.triedNextRef.current = false;
    return fail("NO_FRAMES");
  }
  refs.triedNextRef.current = false;
  persistDeviceId(settings.deviceId);
  actions.setResolution(`${video.videoWidth}x${video.videoHeight}`);
  actions.setStatus("live");
  return undefined;
}

/** @param {any} refs @param {MediaStream | null} stream */
function stopMediaStreamFromRefs(refs, stream) {
  stream?.getTracks().forEach((t) => t.stop());
  if (refs.streamRef.current === stream) refs.streamRef.current = null;
}

/** @param {any} params */
async function startVideoPlaybackSession({ preferredDeviceId, refs, actions, fail, isCurrent }) {
  const { stream, errorCode } = await acquireMediaStream(
    buildCameraConstraints(preferredDeviceId || readSavedDeviceId()),
    isCurrent
  );
  if (!isCurrent()) {
    stopMediaStreamFromRefs(refs, stream);
    return undefined;
  }
  if (!stream) return fail(errorCode);
  refs.streamRef.current = stream;
  const track = stream.getVideoTracks()[0];
  track?.addEventListener("ended", () => {
    if (refs.streamRef.current === stream) fail("ENDED");
  });
  const video = refs.videoRef.current;
  if (!video) return fail("UNKNOWN");
  if ((await attachAndPlayVideo(video, stream)).needsTap) {
    actions.setStatus("needs-tap");
    return undefined;
  }
  const ok = await waitForRealFrame(video, FIRST_FRAME_TIMEOUT_MS);
  if (!isCurrent()) {
    stopMediaStreamFromRefs(refs, stream);
    return undefined;
  }
  return finalizeCameraSession({ video, track, ok, preferredDeviceId, refs, actions, fail });
}

/** @param {string | undefined} preferredDeviceId @param {any} refs @param {any} actions */
export async function runCameraStartFlow(preferredDeviceId, refs, actions) {
  const myReq = ++refs.reqRef.current;
  const isCurrent = () => refs.reqRef.current === myReq;
  const fail = (/** @type {string | null} */ code) => {
    if (!isCurrent()) return;
    actions.releaseStream();
    actions.setErrorCode(code);
    actions.setStatus("error");
  };
  actions.releaseStream();
  actions.setErrorCode(null);
  actions.setStatus("starting");
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return fail("INSECURE");
  return startVideoPlaybackSession({ preferredDeviceId, refs, actions, fail, isCurrent });
}

/** @param {() => void} releaseStream @param {() => void} stop @param {import("react").MutableRefObject<number>} reqRef */
export function useScannerLifecycle(releaseStream, stop, reqRef) {
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", stop);
      reqRef.current += 1;
      releaseStream();
    };
  }, [releaseStream, reqRef, stop]);
}
