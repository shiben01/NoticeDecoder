import React from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";
import { useAudioPlayer } from "../hooks/useAudioPlayer";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {Record<string, string>} */
const LANG_BADGE_LABELS = { bn: "বাংলা", hi: "हिन्दी", en: "English" };

/**
 * @param {TranslationDict} t
 * @param {boolean} isPlaying
 * @param {boolean} hasPlayedOnce
 */
function resolvePlayAriaLabel(t, isPlaying, hasPlayedOnce) {
  if (isPlaying) return t.pauseAudio || "Pause audio";
  return hasPlayedOnce ? t.listenAgain || "Listen again" : t.playAudio || "Play audio readout";
}

/** @param {{ isPlaying: boolean, hasPlayedOnce: boolean, t: TranslationDict, toggle: () => void }} props */
function PlayToggleButton({ isPlaying, hasPlayedOnce, t, toggle }) {
  const toneClass = isPlaying
    ? "bg-gradient-to-br from-cyan-400 to-sky-600 shadow-[0_0_20px_rgba(34,211,238,0.5)] scale-105"
    : "bg-gradient-to-br from-sky-500 to-blue-600 shadow-[0_0_15px_rgba(14,165,233,0.4)] hover:brightness-110";
  return (
    <button
      type="button"
      id="play-pause-btn"
      onClick={toggle}
      aria-label={resolvePlayAriaLabel(t, isPlaying, hasPlayedOnce)}
      className={`w-11 h-11 rounded-lg text-white flex items-center justify-center transition-all cursor-pointer ${toneClass}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {isPlaying ? <path d="M6 5h4v14H6zm8 0h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
      </svg>
      <span className="sr-only" id="audio-icon" aria-hidden="true">
        {isPlaying ? "pause" : "play_arrow"}
      </span>
    </button>
  );
}

PlayToggleButton.propTypes = {
  isPlaying: PropTypes.bool.isRequired,
  hasPlayedOnce: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
  toggle: PropTypes.func.isRequired,
};

/** @param {{ stop: () => void, t: TranslationDict }} props */
function StopButton({ stop, t }) {
  return (
    <button
      type="button"
      id="audio-stop-btn"
      onClick={stop}
      className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 font-label-sm text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        stop
      </span>
      <span>{t.stopAudio || "Stop"}</span>
    </button>
  );
}

StopButton.propTypes = {
  stop: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ hasPlayedOnce: boolean, t: TranslationDict, lang: NoticeLanguage, waveHeights: number[] }} props */
function WaveformMeta({ hasPlayedOnce, t, lang, waveHeights }) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-2">
        <span className="font-label-sm text-label-sm font-bold text-slate-100">
          {hasPlayedOnce ? t.listenAgain || "Listen again" : t.audioReadout}
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/30 text-cyan-300 font-medium">
          {LANG_BADGE_LABELS[lang] || "English"}
        </span>
      </div>
      <div className="flex items-end gap-1 h-3.5 w-24" aria-hidden="true">
        {waveHeights.map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}px` }}
            className="w-1 bg-gradient-to-t from-sky-500 to-cyan-300 rounded-full transition-all duration-150"
          />
        ))}
      </div>
    </div>
  );
}

WaveformMeta.propTypes = {
  hasPlayedOnce: PropTypes.bool.isRequired,
  t: PropTypes.object.isRequired,
  lang: PropTypes.string.isRequired,
  waveHeights: PropTypes.arrayOf(PropTypes.number).isRequired,
};

/**
 * Interactive audio readout player that speaks only on direct user click.
 *
 * @param {{ text?: string, lang: NoticeLanguage }} props
 */
export default function AudioPlayer({ text, lang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const { isPlaying, hasPlayedOnce, speed, waveHeights, stop, toggle, cycleSpeed } = useAudioPlayer(
    { text, lang }
  );
  const formattedSpeed = `${speed.toFixed(1).replace(".0", "")}x`;

  return (
    <div className="shrink-0 w-full sm:w-auto bg-[#070b1a]/80 border border-sky-400/20 p-2.5 rounded-xl flex items-center justify-between sm:justify-start gap-3 shadow-inner">
      <PlayToggleButton isPlaying={isPlaying} hasPlayedOnce={hasPlayedOnce} t={t} toggle={toggle} />
      {isPlaying && <StopButton stop={stop} t={t} />}
      <WaveformMeta hasPlayedOnce={hasPlayedOnce} t={t} lang={lang} waveHeights={waveHeights} />
      <button
        type="button"
        id="audio-speed-btn"
        onClick={cycleSpeed}
        aria-label={`${t.audioSpeed || "Playback speed"}: ${formattedSpeed}`}
        className="px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 border border-white/10 text-cyan-300 font-mono text-xs font-semibold transition-colors cursor-pointer"
      >
        {formattedSpeed}
      </button>
    </div>
  );
}

AudioPlayer.propTypes = {
  text: PropTypes.string,
  lang: PropTypes.string.isRequired,
};
