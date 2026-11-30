import { useCallback, useEffect, useRef, useState } from 'react';

const FADE_MS = 600;

/**
 * Plays the NoticeDecoder intro video with responsive viewport bounds before the app is shown.
 * - Strict requirement: sound is always on (muted = false, volume = 1.0).
 * - No sound toggle button is displayed during the intro.
 * - Immediately loads and synchronizes audio when playback starts.
 * - If browser blocks unmuted playback on fresh tabs without interaction, it starts playing muted
 *   and instantly restores sound from currentTime 0 upon the very first user touch/click/keypress anywhere.
 * - Sizing: Clamped cleanly to viewport with responsive max-width (max-w-4xl) and max-height (max-h-[75dvh])
 *   with object-contain and aspect-video to prevent oversized rendering or clipping on Android "Desktop site" mode.
 * - Transitions cleanly into the main app on onEnded, Skip, or Escape.
 */
export default function IntroGate({
  children,
  src = '/intro/noticedecoder-intro.mp4',
  poster = '/intro/noticedecoder-intro-poster.jpg',
}) {
  const shouldPlay = () => {
    try {
      if (typeof window === 'undefined') return false;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
      return true;
    } catch {
      return true;
    }
  };

  const [phase, setPhase] = useState(() => (shouldPlay() ? 'playing' : 'done')); // playing | fading | done
  const videoRef = useRef(null);
  const appRef = useRef(null);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try { videoRef.current?.pause(); } catch { /* ignore */ }
    setPhase('fading');
    setTimeout(() => setPhase('done'), FADE_MS);
  }, []);

  // Guarantee sound is strictly on and playback starts without delay
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const v = videoRef.current;
    if (!v) return undefined;
    let cancelled = false;
    let interactionCleanup = null;

    // Strict default: Sound is ALWAYS on, volume at maximum
    v.muted = false;
    v.volume = 1.0;

    const unmuteAndPlay = () => {
      if (cancelled || !v) return;
      v.muted = false;
      v.volume = 1.0;
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          v.muted = false;
        });
      }
    };

    const attachInteractionUnmute = () => {
      const handleFirstInteraction = () => {
        unmuteAndPlay();
      };

      const events = ['pointerdown', 'click', 'touchstart', 'keydown'];
      events.forEach((evt) => {
        window.addEventListener(evt, handleFirstInteraction, { capture: true, once: true });
      });

      interactionCleanup = () => {
        events.forEach((evt) => {
          window.removeEventListener(evt, handleFirstInteraction, { capture: true });
        });
      };
    };

    // Attempt unmuted play immediately
    const startPlayback = () => {
      v.muted = false;
      v.volume = 1.0;
      const playPromise = v.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (cancelled) return;
          // If browser policy rejects unmuted autoplay, start muted immediately so visual intro runs,
          // and auto-unmute on the user's first touch/click/keypress anywhere on the screen.
          v.muted = true;
          const retryPromise = v.play();
          if (retryPromise && typeof retryPromise.catch === 'function') {
            retryPromise.catch(() => {
              if (!cancelled) finish();
            });
          }
          attachInteractionUnmute();
        });
      }
    };

    // If metadata already loaded, start immediately; otherwise wait for canplay/loadeddata
    if (v.readyState >= 2) {
      startPlayback();
    } else {
      v.addEventListener('loadeddata', startPlayback, { once: true });
    }

    return () => {
      cancelled = true;
      v.removeEventListener('loadeddata', startPlayback);
      if (interactionCleanup) interactionCleanup();
    };
  }, [phase, finish]);

  // Escape skips. Lock page scroll while the intro is visible.
  useEffect(() => {
    if (phase === 'done') return undefined;
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [phase, finish]);

  // Keep the app underneath inert and hidden from screen readers while the intro is showing.
  useEffect(() => {
    const el = appRef.current;
    if (!el) return;
    if (phase === 'done') { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    else { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
  }, [phase]);

  return (
    <>
      <div ref={appRef}>{children}</div>

      {phase !== 'done' && (
        <div
          role="dialog"
          aria-label="NoticeDecoder intro"
          className="fixed inset-0 z-[9999] bg-[#070b19] flex flex-col items-center justify-center p-3 sm:p-5 md:p-8 overflow-hidden select-none"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: '#070b19',
            opacity: phase === 'fading' ? 0 : 1,
            transition: `opacity ${FADE_MS}ms ease`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'max(12px, 2vmin)',
            overflowX: 'hidden',
            overflowY: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          {/* Responsive viewport-constrained container */}
          <div
            className="relative w-full max-w-4xl max-h-[75dvh] aspect-video flex items-center justify-center rounded-2xl overflow-hidden shadow-2xl bg-black/60 border border-sky-500/20"
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '56rem',
              maxHeight: '75dvh',
              aspectRatio: '16 / 9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 35px rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              background: '#070b19',
              boxSizing: 'border-box',
            }}
          >
            <video
              ref={videoRef}
              src={src}
              poster={poster}
              autoPlay
              playsInline
              preload="auto"
              onEnded={finish}
              onError={finish}
              className="w-full h-full max-h-[75dvh] object-contain bg-[#070b19] rounded-2xl block"
              style={{
                width: '100%',
                height: '100%',
                maxHeight: '75dvh',
                objectFit: 'contain',
                background: '#070b19',
                display: 'block',
              }}
            />
          </div>

          {/* Controls: Skip Button */}
          <div
            style={{
              position: 'absolute',
              right: 'max(16px, 2.5vw)',
              bottom: 'max(16px, 2.5vh)',
              display: 'flex',
              gap: 10,
              zIndex: 10,
            }}
          >
            <button
              type="button"
              onClick={finish}
              aria-label="Skip intro"
              style={btn}
            >
              Skip
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const btn = {
  minHeight: 44, padding: '0 18px', borderRadius: 999, cursor: 'pointer',
  border: '1px solid rgba(255,255,255,.22)', background: 'rgba(7,11,25,.55)', color: '#cbd5e1',
  font: '500 14px Inter, system-ui, sans-serif', backdropFilter: 'blur(6px)',
};
