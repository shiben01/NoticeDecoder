import React, { useState, useEffect, useRef, useCallback } from "react";
import { TRANSLATIONS } from "../translations";
import { MultilingualTTSPlayer } from "../utils/tts";

export default function AudioPlayer({ text, lang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [waveHeights, setWaveHeights] = useState([8, 12, 6, 14, 8, 4]);

  const playerRef = useRef(null);
  const waveTimerRef = useRef(null);

  // Keep ref to latest text, lang, and speed at all times so click-time values are always fresh
  const latestPropsRef = useRef({ text, lang, speed });
  latestPropsRef.current = { text, lang, speed };

  useEffect(() => {
    playerRef.current = new MultilingualTTSPlayer();
    return () => {
      playerRef.current?.stop();
    };
  }, []);

  // Speed cycling options
  const speeds = [1.0, 1.25, 1.5];

  const cycleSpeed = () => {
    const nextIdx = (speeds.indexOf(speed) + 1) % speeds.length;
    const newSpeed = speeds[nextIdx];
    setSpeed(newSpeed);

    if (playerRef.current) {
      playerRef.current.setSpeed(newSpeed);
    }
  };

  const startWaveAnimation = useCallback(() => {
    if (waveTimerRef.current) clearInterval(waveTimerRef.current);
    waveTimerRef.current = setInterval(() => {
      setWaveHeights([
        Math.floor(Math.random() * 12) + 4,
        Math.floor(Math.random() * 14) + 4,
        Math.floor(Math.random() * 10) + 4,
        Math.floor(Math.random() * 16) + 4,
        Math.floor(Math.random() * 12) + 4,
        Math.floor(Math.random() * 8) + 4,
      ]);
    }, 140);
  }, []);

  const stopWaveAnimation = useCallback(() => {
    if (waveTimerRef.current) {
      clearInterval(waveTimerRef.current);
      waveTimerRef.current = null;
    }
    setWaveHeights([8, 12, 6, 14, 8, 4]);
  }, []);

  const stopPlayback = useCallback(() => {
    if (playerRef.current) {
      playerRef.current.stop();
    }
    setIsPlaying(false);
    stopWaveAnimation();
  }, [stopWaveAnimation]);

  const startPlayback = useCallback(() => {
    const current = latestPropsRef.current;
    if (!current.text || !playerRef.current) return;

    playerRef.current.play({
      text: current.text,
      lang: current.lang,
      speed: current.speed,
      onStart: () => {
        setIsPlaying(true);
        setHasPlayedOnce(true);
        startWaveAnimation();
      },
      onEnd: () => {
        setIsPlaying(false);
        stopWaveAnimation();
      },
      onError: () => {
        setIsPlaying(false);
        stopWaveAnimation();
      },
    });
  }, [startWaveAnimation, stopWaveAnimation]);

  const togglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  // Stop speech if language or text changes while playing, and return to idle state
  useEffect(() => {
    stopPlayback();
    setHasPlayedOnce(false);
  }, [text, lang, stopPlayback]);

  return (
    <div className="shrink-0 w-full sm:w-auto bg-[#070b1a]/80 border border-sky-400/20 p-2.5 rounded-xl flex items-center justify-between sm:justify-start gap-3 shadow-inner">
      {/* Play/Pause Button */}
      <button
        type="button"
        id="play-pause-btn"
        onClick={togglePlayback}
        aria-label={
          isPlaying
            ? t.pauseAudio || "Pause audio"
            : hasPlayedOnce
              ? t.listenAgain || "Listen again"
              : t.playAudio || "Play audio readout"
        }
        className={`w-10 h-10 rounded-lg text-white flex items-center justify-center transition-all cursor-pointer ${
          isPlaying
            ? "bg-gradient-to-br from-cyan-400 to-sky-600 shadow-[0_0_20px_rgba(34,211,238,0.5)] scale-105"
            : "bg-gradient-to-br from-sky-500 to-blue-600 shadow-[0_0_15px_rgba(14,165,233,0.4)] hover:brightness-110"
        }`}
      >
        <span
          className="material-symbols-outlined text-[22px]"
          id="audio-icon"
          aria-hidden="true"
        >
          {isPlaying ? "pause" : "play_arrow"}
        </span>
      </button>

      {/* Stop Button (visible while playing or paused) */}
      {isPlaying && (
        <button
          type="button"
          id="audio-stop-btn"
          onClick={stopPlayback}
          aria-label={t.stopAudio || "Stop audio"}
          className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 font-label-sm text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-[16px]"
            aria-hidden="true"
          >
            stop
          </span>
          <span>{t.stopAudio || "Stop"}</span>
        </button>
      )}

      {/* Audio Info and Waveform */}
      <div className="space-y-0.5">
        <div className="flex items-center gap-2">
          <span className="font-label-sm text-label-sm font-bold text-slate-100">
            {hasPlayedOnce ? t.listenAgain || "Listen again" : t.audioReadout}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/30 text-cyan-300 font-medium">
            {lang === "bn" ? "বাংলা" : lang === "hi" ? "हिन्दी" : "English"}
          </span>
        </div>

        {/* Dynamic Waveform Bars */}
        <div className="flex items-end gap-1 h-3.5 w-24" aria-hidden="true">
          {waveHeights.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}px` }}
              className="w-1 bg-gradient-to-t from-sky-500 to-cyan-300 rounded-full transition-all duration-150"
            ></span>
          ))}
        </div>
      </div>

      {/* Speed Multiplier Button */}
      <button
        type="button"
        id="audio-speed-btn"
        onClick={cycleSpeed}
        aria-label={`${t.audioSpeed || "Playback speed"}: ${speed.toFixed(1).replace(".0", "")}x`}
        className="px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 border border-white/10 text-cyan-300 font-mono text-xs font-semibold transition-colors cursor-pointer"
      >
        {speed.toFixed(1).replace(".0", "")}x
      </button>
    </div>
  );
}
