import { useCallback, useEffect, useRef, useState } from "react";
import { MultilingualTTSPlayer } from "../utils/tts.js";
import {
  AUDIO_SPEED_OPTIONS,
  IDLE_WAVE_HEIGHTS,
  WAVE_ANIMATION_INTERVAL_MS,
} from "../constants.js";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */

function generateActiveWaveHeights() {
  return [4, 6, 4, 8, 4, 2].map((b) => Math.floor(Math.random() * 12) + b);
}

/** @param {string} sourceKey @param {any} setPlaybackState @param {() => void} startWave @param {() => void} stopWave */
function createPlayCallbacks(sourceKey, setPlaybackState, startWave, stopWave) {
  return {
    onStart: () => {
      setPlaybackState({ key: sourceKey, isPlaying: true, hasPlayedOnce: true });
      startWave();
    },
    onEnd: () => {
      setPlaybackState((/** @type {any} */ p) => ({ ...p, key: sourceKey, isPlaying: false }));
      stopWave();
    },
    onError: () => {
      setPlaybackState((/** @type {any} */ p) => ({ ...p, key: sourceKey, isPlaying: false }));
      stopWave();
    },
  };
}

/** @param {{ clearWaveTimer: () => void, startWave: () => void, stopWave: () => void, sourceKey: string, setPlaybackState: import("react").Dispatch<import("react").SetStateAction<{ key: string, isPlaying: boolean, hasPlayedOnce: boolean }>> }} params */
function usePlayerLifecycle({ clearWaveTimer, startWave, stopWave, sourceKey, setPlaybackState }) {
  /** @type {import("react").MutableRefObject<MultilingualTTSPlayer | null>} */
  const playerRef = useRef(null);
  useEffect(() => {
    playerRef.current = new MultilingualTTSPlayer();
    return () => {
      clearWaveTimer();
      playerRef.current?.stop();
    };
  }, [clearWaveTimer]);
  useEffect(() => {
    playerRef.current?.stop();
    clearWaveTimer();
  }, [sourceKey, clearWaveTimer]);

  const stop = useCallback(() => {
    playerRef.current?.stop();
    stopWave();
    setPlaybackState((prev) => ({
      key: sourceKey,
      isPlaying: false,
      hasPlayedOnce: prev.key === sourceKey ? prev.hasPlayedOnce : false,
    }));
  }, [setPlaybackState, sourceKey, stopWave]);

  const play = useCallback(
    (
      /** @type {string} */ text,
      /** @type {NoticeLanguage} */ lang,
      /** @type {number} */ speed
    ) => {
      if (!text || !playerRef.current) return;
      playerRef.current.play({
        text,
        lang,
        speed,
        ...createPlayCallbacks(sourceKey, setPlaybackState, startWave, stopWave),
      });
    },
    [setPlaybackState, sourceKey, startWave, stopWave]
  );

  return { playerRef, play, stop };
}

function useWaveVisualizer() {
  const [waveHeights, setWaveHeights] = useState(IDLE_WAVE_HEIGHTS);
  /** @type {import("react").MutableRefObject<ReturnType<typeof setInterval> | null>} */
  const timerRef = useRef(null);
  const clearWaveTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  const stopWave = useCallback(() => {
    clearWaveTimer();
    setWaveHeights(IDLE_WAVE_HEIGHTS);
  }, [clearWaveTimer]);
  const startWave = useCallback(() => {
    clearWaveTimer();
    timerRef.current = setInterval(
      () => setWaveHeights(generateActiveWaveHeights()),
      WAVE_ANIMATION_INTERVAL_MS
    );
  }, [clearWaveTimer]);
  return { waveHeights, clearWaveTimer, startWave, stopWave };
}

/** @param {{ text?: string, lang?: NoticeLanguage }} [options] */
export function useAudioPlayer({ text = "", lang = "en" } = {}) {
  const sourceKey = `${lang}:${text}`;
  const [playbackState, setPlaybackState] = useState({
    key: sourceKey,
    isPlaying: false,
    hasPlayedOnce: false,
  });
  const [speed, setSpeed] = useState(1.0);
  const { waveHeights, clearWaveTimer, startWave, stopWave } = useWaveVisualizer();
  const {
    playerRef,
    play: playSource,
    stop,
  } = usePlayerLifecycle({ clearWaveTimer, startWave, stopWave, sourceKey, setPlaybackState });

  const isPlaying = playbackState.key === sourceKey && playbackState.isPlaying;
  const hasPlayedOnce = playbackState.key === sourceKey && playbackState.hasPlayedOnce;
  const play = useCallback(() => playSource(text, lang, speed), [lang, playSource, speed, text]);
  const toggle = useCallback(() => (isPlaying ? stop() : play()), [isPlaying, play, stop]);
  const cycleSpeed = useCallback(() => {
    const nextSpeed =
      AUDIO_SPEED_OPTIONS[(AUDIO_SPEED_OPTIONS.indexOf(speed) + 1) % AUDIO_SPEED_OPTIONS.length];
    setSpeed(nextSpeed);
    playerRef.current?.setSpeed(nextSpeed);
  }, [playerRef, speed]);
  const playCustom = useCallback(
    (/** @type {{ text: string, lang?: NoticeLanguage, speed?: number }} */ opts) =>
      playerRef.current?.play(opts),
    [playerRef]
  );

  return {
    isPlaying,
    hasPlayedOnce,
    speed,
    waveHeights,
    play,
    stop,
    toggle,
    cycleSpeed,
    playCustom,
  };
}
