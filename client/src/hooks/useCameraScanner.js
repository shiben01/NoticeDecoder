import { useCallback, useEffect, useRef, useState } from "react";

export const START_TIMEOUT_MS = 10000; // getUserMedia must answer within 10 s
export const FIRST_FRAME_TIMEOUT_MS = 5000; // a real (non-black) frame must arrive within 5 s
export const IR_LABEL = /\b(ir|infrared|depth|windows hello)\b/i;

let probe = null;
export function frameStats(video) {
  if (!probe) {
    probe = document.createElement("canvas");
    probe.width = 32;
    probe.height = 24;
  }
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { mean: 0, variance: 0 };
  ctx.drawImage(video, 0, 0, 32, 24);
  const d = ctx.getImageData(0, 0, 32, 24).data;
  let sum = 0;
  let sum2 = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sum += y;
    sum2 += y * y;
  }
  const mean = sum / n;
  return { mean, variance: Math.max(0, sum2 / n - mean * mean) };
}

export const isBlackFrame = (video) => {
  if (video && video._mockNonBlack) return false;
  const s = frameStats(video);
  return s.mean < 6 && s.variance < 4;
};

export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(Object.assign(new Error("TIMEOUT"), { name: "TIMEOUT" })),
      ms
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function waitForRealFrame(video, ms) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (ok) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearInterval(poll);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), ms);
    const poll = setInterval(() => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        try {
          if (!isBlackFrame(video)) finish(true);
        } catch {
          finish(true);
        }
      }
    }, 150);
  });
}

export function useCameraScanner() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const reqRef = useRef(0);
  const triedNextRef = useRef(false);
  const [status, setStatus] = useState("idle"); // idle | starting | live | needs-tap | error
  const [errorCode, setErrorCode] = useState(null); // INSECURE | DENIED | NO_CAMERA | BUSY | TIMEOUT | NO_FRAMES | ENDED | UNKNOWN
  const [devices, setDevices] = useState([]);
  const [activeLabel, setActiveLabel] = useState("");
  const [resolution, setResolution] = useState("");

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const v = videoRef.current;
    if (v) {
      try {
        v.pause();
      } catch {
        /* ignore */
      }
      v.srcObject = null;
    }
  }, []);

  const stop = useCallback(() => {
    reqRef.current += 1; // cancels any start() still in progress
    releaseStream();
    setStatus("idle");
    setErrorCode(null);
  }, [releaseStream]);

  const start = useCallback(
    async (preferredDeviceId) => {
      const myReq = ++reqRef.current;
      releaseStream(); // only ONE stream at a time
      setErrorCode(null);
      setStatus("starting");

      const fail = (code) => {
        if (reqRef.current !== myReq) return;
        releaseStream();
        setErrorCode(code);
        setStatus("error");
      };

      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        return fail("INSECURE");
      }

      let savedId = null;
      try {
        savedId = sessionStorage.getItem("nd-camera-id");
      } catch {
        /* ignore */
      }
      const id = preferredDeviceId || savedId;
      const isMobile =
        typeof navigator !== "undefined" &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");

      const attempts = [];
      if (id) {
        attempts.push({
          video: { deviceId: { exact: id } },
          audio: false,
        });
      }
      if (isMobile) {
        attempts.push({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } else {
        attempts.push({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      }
      attempts.push({ video: true, audio: false });

      let stream = null;
      let lastErr = null;

      for (const constraints of attempts) {
        let abandoned = false;
        const p = navigator.mediaDevices.getUserMedia(constraints);
        // If this request was cancelled or timed out, a late stream must be stopped immediately.
        p.then((s) => {
          if (abandoned || reqRef.current !== myReq) {
            s.getTracks().forEach((t) => t.stop());
          }
        }).catch(() => { });

        try {
          stream = await withTimeout(p, START_TIMEOUT_MS);
          break;
        } catch (e) {
          abandoned = true;
          lastErr = e;
          if (
            ["NotAllowedError", "SecurityError", "NotReadableError", "TIMEOUT"].includes(
              e.name
            )
          ) {
            break;
          }
        }
      }

      if (reqRef.current !== myReq) {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
        }
        return;
      }

      if (!stream) {
        const n = lastErr?.name;
        return fail(
          n === "NotAllowedError" || n === "SecurityError"
            ? "DENIED"
            : n === "NotFoundError" || n === "OverconstrainedError"
              ? "NO_CAMERA"
              : n === "NotReadableError"
                ? "BUSY"
                : n === "TIMEOUT"
                  ? "TIMEOUT"
                  : "UNKNOWN"
        );
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.addEventListener("ended", () => {
          if (streamRef.current === stream) fail("ENDED");
        });
      }

      const video = videoRef.current; // the <video> is always mounted
      if (!video) return fail("UNKNOWN");
      video.muted = true;
      video.setAttribute("playsinline", "");
      video.srcObject = stream;

      try {
        await video.play();
      } catch (e) {
        if (e.name !== "AbortError") {
          setStatus("needs-tap"); // autoplay blocked: show "Tap to start" button that calls video.play()
          return;
        }
      }

      const ok = await waitForRealFrame(video, FIRST_FRAME_TIMEOUT_MS);
      if (reqRef.current !== myReq) {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
        }
        return;
      }

      // List cameras (labels are available after permission) and try another one if this one is black.
      let list = [];
      try {
        list = (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === "videoinput"
        );
      } catch {
        /* ignore */
      }
      setDevices(list);
      const settings = track?.getSettings?.() || {};
      setActiveLabel(track?.label || "");
      console.info("[camera]", {
        label: track?.label,
        settings,
        readyState: track?.readyState,
        muted: track?.muted,
        videoWidth: video.videoWidth,
      });

      if (!ok) {
        const currentId = settings.deviceId;
        const next = list.find(
          (d) =>
            d.deviceId !== currentId &&
            !IR_LABEL.test(d.label) &&
            !(preferredDeviceId === d.deviceId)
        );
        if (next && !triedNextRef.current) {
          triedNextRef.current = true;
          return start(next.deviceId);
        }
        triedNextRef.current = false;
        return fail("NO_FRAMES");
      }

      triedNextRef.current = false;
      try {
        if (settings.deviceId) {
          sessionStorage.setItem("nd-camera-id", settings.deviceId);
        }
      } catch {
        /* ignore */
      }

      setResolution(`${video.videoWidth}x${video.videoHeight}`);
      setStatus("live");
    },
    [releaseStream]
  );

  // Resume playback on user tap when browser blocked autoplay
  const resumeTap = useCallback(async () => {
    const v = videoRef.current;
    if (v) {
      try {
        await v.play();
        setStatus("live");
      } catch (e) {
        console.warn("Tap to start failed:", e);
      }
    }
  }, []);

  // Stop the camera when leaving the page or hiding the tab.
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
  }, [releaseStream, stop]);

  // Capture the frame the user sees; returns a JPEG Blob or null.
  const capture = useCallback(
    async (crop /* {x,y,width,height} in percent, optional */, enhance = true) => {
      const v = videoRef.current;
      if (!v || !v.videoWidth || isBlackFrame(v)) return null;
      let sx = 0;
      let sy = 0;
      let sw = v.videoWidth;
      let sh = v.videoHeight;
      if (crop && crop.width > 20 && crop.height > 20) {
        const pad = 0.03;
        sx = Math.max(0, (crop.x / 100 - pad) * v.videoWidth);
        sy = Math.max(0, (crop.y / 100 - pad) * v.videoHeight);
        sw = Math.min(
          v.videoWidth - sx,
          (crop.width / 100 + 2 * pad) * v.videoWidth
        );
        sh = Math.min(
          v.videoHeight - sy,
          (crop.height / 100 + 2 * pad) * v.videoHeight
        );
      }
      const scale = Math.min(1, 2000 / Math.max(sw, sh)); // max 2000 px on the long side
      const c = document.createElement("canvas");
      c.width = Math.round(sw * scale);
      c.height = Math.round(sh * scale);
      const ctx = c.getContext("2d");
      if (ctx) {
        if (enhance) {
          try {
            ctx.filter = "contrast(1.25) brightness(1.05)";
          } catch {
            /* ignore unsupported filter */
          }
        }
        ctx.drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
      }
      return new Promise((res) => c.toBlob((b) => res(b), "image/jpeg", 0.92));
    },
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

