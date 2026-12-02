/**
 * @fileoverview Multilingual Text-to-Speech (TTS) engine with Web Speech API chunking
 * and server /api/tts MP3 fallback for languages lacking native OS voices.
 */

import { TTS_CONFIG } from "../constants.js";
import { requestTtsAudioBlob } from "../services/api.js";
import {
  findBestVoice,
  getAvailableVoices,
  getDefaultBcp47,
  getLangCandidates,
  splitSentences,
} from "./ttsVoices.js";

export { findBestVoice, getAvailableVoices, getLangCandidates, splitSentences };

/**
 * Universal TTS player supporting Web Speech API chunking and `/api/tts` HTMLAudio fallback.
 */
export class MultilingualTTSPlayer {
  constructor() {
    /** @type {'speechSynthesis' | 'audio' | null} */
    this.currentMode = null;
    /** @type {HTMLAudioElement | null} */
    this.audioElement = null;
    /** @type {SpeechSynthesisUtterance | null} */
    this.activeUtterance = null;
    /** @type {string | null} */
    this.currentObjectUrl = null;
    this.chunkIndex = 0;
    /** @type {string[]} */
    this.chunks = [];
    this.currentSpeed = 1.0;
    /** @type {import("../types.js").NoticeLanguage} */
    this.currentLang = "en";
    /** @type {ReturnType<typeof setInterval> | null} */
    this.watchdogTimer = null;
    this.isCancelled = false;
    /** @type {{ onStart: () => void, onEnd: () => void, onError: (err?: unknown) => void }} */
    this.callbacks = { onStart: () => {}, onEnd: () => {}, onError: () => {} };
  }

  /**
   * Plays spoken audio for the given text and language.
   *
   * @param {object} options - Playback options.
   * @param {string} options.text - Text to speak.
   * @param {import("../types.js").NoticeLanguage} [options.lang='en'] - Language code.
   * @param {number} [options.speed=1.0] - Playback speed multiplier.
   * @param {() => void} [options.onStart] - Callback when playback begins.
   * @param {() => void} [options.onEnd] - Callback when playback finishes.
   * @param {(err?: unknown) => void} [options.onError] - Callback when playback errors.
   */
  async play({ text, lang = "en", speed = 1.0, onStart, onEnd, onError }) {
    this.stop();
    this.isCancelled = false;
    this.currentSpeed = speed;
    this.currentLang = lang;
    this.callbacks = {
      onStart: onStart || (() => {}),
      onEnd: onEnd || (() => {}),
      onError: onError || (() => {}),
    };

    if (!text || !text.trim()) {
      this.callbacks.onEnd();
      return;
    }

    const cleanText = text.trim();
    const voices = await getAvailableVoices();
    if (this.isCancelled) return;

    const matchedVoice = findBestVoice(voices, lang);
    if (matchedVoice && "speechSynthesis" in window) {
      this.playWithSpeechSynthesis(cleanText, lang, matchedVoice);
    } else {
      await this.playWithBackendAudio(cleanText, lang);
    }
  }

  /**
   * @param {string} text
   * @param {import("../types.js").NoticeLanguage} lang
   * @param {SpeechSynthesisVoice} voice
   */
  playWithSpeechSynthesis(text, lang, voice) {
    this.currentMode = "speechSynthesis";
    this.chunks = splitSentences(text);
    this.chunkIndex = 0;
    if (this.chunks.length === 0) {
      this.callbacks.onEnd();
      return;
    }
    this.callbacks.onStart();
    this.speakNextChunk(voice, lang);
  }

  /**
   * @param {SpeechSynthesisVoice | null} voice
   * @param {import("../types.js").NoticeLanguage} lang
   */
  speakNextChunk(voice, lang) {
    if (this.isCancelled) return;
    if (this.chunkIndex >= this.chunks.length) {
      this.clearWatchdog();
      this.callbacks.onEnd();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(this.chunks[this.chunkIndex]);
    this.activeUtterance = utterance;
    utterance.voice = voice || null;
    utterance.lang = voice?.lang || getDefaultBcp47(lang);
    utterance.rate = this.currentSpeed;
    utterance.onend = () => {
      this.clearWatchdog();
      this.chunkIndex += 1;
      this.speakNextChunk(voice, lang);
    };
    utterance.onerror = (err) => {
      this.clearWatchdog();
      if (this.chunkIndex === 0) {
        this.playWithBackendAudio(this.chunks.join(" "), lang);
      } else {
        this.callbacks.onError(err);
      }
    };

    this.startChromeWatchdog();
    window.speechSynthesis.speak(utterance);
  }

  startChromeWatchdog() {
    this.clearWatchdog();
    this.watchdogTimer = setInterval(() => {
      if (window.speechSynthesis?.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, TTS_CONFIG.CHROME_WATCHDOG_INTERVAL_MS);
  }

  /**
   * @param {string} text
   * @param {import("../types.js").NoticeLanguage} lang
   */
  async playWithBackendAudio(text, lang) {
    this.currentMode = "audio";
    this.revokeObjectUrl();

    try {
      const audioBlob = await requestTtsAudioBlob({ text, lang });
      if (this.isCancelled) return;

      const objectUrl = URL.createObjectURL(audioBlob);
      this.currentObjectUrl = objectUrl;
      const audio = new Audio(objectUrl);
      this.audioElement = audio;
      audio.playbackRate = this.currentSpeed;
      audio.onplay = () => this.callbacks.onStart();
      audio.onended = () => {
        this.revokeObjectUrl();
        this.callbacks.onEnd();
      };
      audio.onerror = (err) => {
        this.revokeObjectUrl();
        this.callbacks.onError(err);
      };
      await audio.play();
    } catch (err) {
      if (!this.isCancelled) this.callbacks.onError(err);
    }
  }

  /** @param {number} speed */
  setSpeed(speed) {
    this.currentSpeed = speed;
    if (this.currentMode === "audio" && this.audioElement) {
      this.audioElement.playbackRate = speed;
      return;
    }
    const canRestartSpeech =
      this.currentMode === "speechSynthesis" &&
      this.activeUtterance &&
      window.speechSynthesis &&
      this.chunkIndex < this.chunks.length;
    if (!canRestartSpeech) return;

    window.speechSynthesis.cancel();
    this.clearWatchdog();
    this.play({
      text: this.chunks.slice(this.chunkIndex).join(" "),
      lang: this.currentLang,
      speed: this.currentSpeed,
      onStart: this.callbacks.onStart,
      onEnd: this.callbacks.onEnd,
      onError: this.callbacks.onError,
    });
  }

  revokeObjectUrl() {
    if (!this.currentObjectUrl) return;
    try {
      URL.revokeObjectURL(this.currentObjectUrl);
    } catch {
      /* ignore URL revocation error */
    }
    this.currentObjectUrl = null;
  }

  stop() {
    this.isCancelled = true;
    this.clearWatchdog();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore speech synthesis cancel error */
      }
    }
    if (this.audioElement) {
      try {
        this.audioElement.pause();
        this.audioElement.currentTime = 0;
        this.audioElement.src = "";
      } catch {
        /* ignore audio reset error */
      }
      this.audioElement = null;
    }
    this.revokeObjectUrl();
    this.activeUtterance = null;
    this.currentMode = null;
    this.chunks = [];
    this.chunkIndex = 0;
  }

  clearWatchdog() {
    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }
}
