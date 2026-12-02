import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

const FADE_MS = 600;
const UNMUTE_EVENTS = ["pointerdown", "click", "touchstart", "keydown"];

/**
 * Plays the NoticeDecoder intro video full screen before revealing the main application.
 * Sound defaults to unmuted (muted = false, volume = 1.0); gracefully falls back and
 * restores sound on first interaction if browser autoplay policy blocks unmuted playback.
 */
function shouldPlayIntro() {
  try {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).get("intro") === "0") return false;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

/**
 * @param {HTMLVideoElement} video
 * @param {() => boolean} isCancelled
 */
function attachUnmuteOnInteraction(video, isCancelled) {
  const handleFirstInteraction = () => {
    if (isCancelled() || !video) return;
    video.muted = false;
    video.volume = 1.0;
    video.play()?.catch(() => {
      video.muted = false;
    });
  };
  UNMUTE_EVENTS.forEach((evt) => {
    window.addEventListener(evt, handleFirstInteraction, {
      capture: true,
      once: true,
    });
  });
  return () => {
    UNMUTE_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handleFirstInteraction, {
        capture: true,
      });
    });
  };
}

/**
 * @param {string} phase
 * @param {import("react").MutableRefObject<HTMLVideoElement | null>} videoRef
 * @param {() => void} finish
 */
function useIntroPlaybackEffect(phase, videoRef, finish) {
  useEffect(() => {
    if (phase !== "playing") return undefined;
    const video = videoRef.current;
    if (!video) return undefined;

    let cancelled = false;
    /** @type {(() => void) | null} */
    let interactionCleanup = null;
    video.muted = false;
    video.volume = 1.0;

    const startPlayback = () => {
      video.muted = false;
      video.volume = 1.0;
      video.play()?.catch(() => {
        if (cancelled) return;
        video.muted = true;
        video.play()?.catch(() => {
          if (!cancelled) finish();
        });
        interactionCleanup = attachUnmuteOnInteraction(video, () => cancelled);
      });
    };

    if (video.readyState >= 2) startPlayback();
    else video.addEventListener("loadeddata", startPlayback, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener("loadeddata", startPlayback);
      interactionCleanup?.();
    };
  }, [phase, finish, videoRef]);
}

/**
 * @param {string} phase
 * @param {import("react").MutableRefObject<HTMLDivElement | null>} appRef
 * @param {() => void} finish
 */
function useIntroOverlayGuards(phase, appRef, finish) {
  useEffect(() => {
    if (phase === "done") return undefined;
    const onKey = (/** @type {KeyboardEvent} */ e) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [phase, finish]);

  useEffect(() => {
    const el = appRef.current;
    if (!el) return;
    if (phase === "done") {
      el.removeAttribute("inert");
      el.removeAttribute("aria-hidden");
    } else {
      el.setAttribute("inert", "");
      el.setAttribute("aria-hidden", "true");
    }
  }, [appRef, phase]);
}

/**
 * @param {{ phase: string, videoRef: import("react").MutableRefObject<HTMLVideoElement | null>, src: string, poster: string, finish: () => void }} props
 */
function IntroOverlay({ phase, videoRef, src, poster, finish }) {
  /** @type {import("react").CSSProperties} */
  const overlayStyle = {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "#070b19",
    opacity: phase === "fading" ? 0 : 1,
    transition: `opacity ${FADE_MS}ms ease`,
  };
  /** @type {import("react").CSSProperties} */
  const videoStyle = { width: "100%", height: "100%", objectFit: "cover", background: "#070b19" };
  return (
    <div role="dialog" aria-label="NoticeDecoder intro" style={overlayStyle}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
        style={videoStyle}
      >
        <track
          kind="captions"
          src="/intro/noticedecoder-intro.vtt"
          srcLang="en"
          label="English"
          default
        />
      </video>
      <div style={{ position: "absolute", right: 20, bottom: 20, display: "flex", gap: 10 }}>
        <button type="button" onClick={finish} aria-label="Skip intro" style={skipButtonStyle}>
          Skip
        </button>
      </div>
    </div>
  );
}
IntroOverlay.propTypes = {
  phase: PropTypes.string.isRequired,
  videoRef: PropTypes.object.isRequired,
  src: PropTypes.string.isRequired,
  poster: PropTypes.string.isRequired,
  finish: PropTypes.func.isRequired,
};

/**
 * Plays the NoticeDecoder intro video full screen before revealing the main application.
 *
 * @param {{ children: import("react").ReactNode, src?: string, poster?: string }} props
 */
export default function IntroGate({
  children,
  src = "/intro/noticedecoder-intro.mp4",
  poster = "/intro/noticedecoder-intro-poster.jpg",
}) {
  const [phase, setPhase] = useState(() => (shouldPlayIntro() ? "playing" : "done"));
  /** @type {import("react").MutableRefObject<HTMLVideoElement | null>} */
  const videoRef = useRef(null);
  /** @type {import("react").MutableRefObject<HTMLDivElement | null>} */
  const appRef = useRef(null);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      videoRef.current?.pause();
    } catch {
      /* ignore */
    }
    setPhase("fading");
    setTimeout(() => setPhase("done"), FADE_MS);
  }, []);

  useIntroPlaybackEffect(phase, videoRef, finish);
  useIntroOverlayGuards(phase, appRef, finish);

  return (
    <>
      <div ref={appRef}>{children}</div>
      {phase !== "done" && (
        <IntroOverlay phase={phase} videoRef={videoRef} src={src} poster={poster} finish={finish} />
      )}
    </>
  );
}

const skipButtonStyle = {
  minHeight: 44,
  padding: "0 18px",
  borderRadius: 999,
  cursor: "pointer",
  border: "1px solid rgba(255,255,255,.22)",
  background: "rgba(7,11,25,.55)",
  color: "#cbd5e1",
  font: "500 14px Inter, system-ui, sans-serif",
  backdropFilter: "blur(6px)",
};

IntroGate.propTypes = {
  children: PropTypes.node.isRequired,
  src: PropTypes.string,
  poster: PropTypes.string,
};
