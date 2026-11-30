/**
 * Multilingual Text-to-Speech (TTS) Engine for NoticeDecoder.
 * Supports Bengali (বাংলা), Hindi (हिन्दी), and English (en-IN).
 * Uses window.speechSynthesis with voice matching and sentence chunking,
 * with seamless fallback to /api/tts (HTML5 Audio) when OS lacks local voices.
 */

// Splits long text into natural sentence-level chunks
export function splitSentences(text) {
  if (!text) return [];
  return text
    .replace(/([।?!;.\n]+)/g, "$1|")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

// Maps short lang codes to candidate BCP-47 codes
export function getLangCandidates(lang) {
  switch (lang) {
    case "bn":
      return ["bn-in", "bn_in", "bn-bd", "bn_bd", "bn"];
    case "hi":
      return ["hi-in", "hi_in", "hi"];
    case "en":
    default:
      return ["en-in", "en-us", "en-gb", "en"];
  }
}

// Waits for voices to load from the browser
export function getAvailableVoices() {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return resolve([]);
    }

    const immediate = window.speechSynthesis.getVoices();
    if (immediate && immediate.length > 0) {
      return resolve(immediate);
    }

    const handler = () => {
      const voices = window.speechSynthesis.getVoices();
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(voices);
    };

    window.speechSynthesis.addEventListener("voiceschanged", handler);

    // Timeout safety fallback (500ms)
    setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices() || []);
    }, 500);
  });
}

// Finds the most appropriate voice for the requested language
export function findBestVoice(voices, lang) {
  if (!voices || voices.length === 0) return null;
  const candidates = getLangCandidates(lang);

  for (const c of candidates) {
    const match = voices.find((v) => {
      const vLang = (v.lang || "").toLowerCase().replace("_", "-");
      return vLang === c || vLang.startsWith(c);
    });
    if (match) return match;
  }

  return null;
}

/**
 * Universal TTS Player that handles both Web Speech API (with chunking)
 * and HTML5 Audio backend fallback for Bengali/Hindi.
 */
export class MultilingualTTSPlayer {
  constructor() {
    this.currentMode = null; // 'speechSynthesis' | 'audio'
    this.audioElement = null;
    this.activeUtterance = null;
    this.chunkIndex = 0;
    this.chunks = [];
    this.currentSpeed = 1.0;
    this.watchdogTimer = null;
    this.isCancelled = false;
    this.callbacks = {
      onStart: () => {},
      onEnd: () => {},
      onError: () => {},
    };
  }

  async play({ text, lang = "en", speed = 1.0, onStart, onEnd, onError }) {
    this.stop();
    this.isCancelled = false;
    this.currentSpeed = speed;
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
    const matchedVoice = findBestVoice(voices, lang);

    // If browser has a dedicated voice for this language, use speechSynthesis with chunking
    if (matchedVoice && "speechSynthesis" in window) {
      this.playWithSpeechSynthesis(cleanText, lang, matchedVoice);
    } else {
      // Fallback to backend TTS endpoint (especially needed for Bengali and Hindi on Windows)
      this.playWithBackendAudio(cleanText, lang);
    }
  }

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

  speakNextChunk(voice, lang) {
    if (this.isCancelled) return;

    if (this.chunkIndex >= this.chunks.length) {
      this.clearWatchdog();
      this.callbacks.onEnd();
      return;
    }

    const chunk = this.chunks[this.chunkIndex];
    const utterance = new SpeechSynthesisUtterance(chunk);
    this.activeUtterance = utterance;

    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || (lang === "bn" ? "bn-IN" : lang === "hi" ? "hi-IN" : "en-IN");
    } else {
      utterance.lang =
        lang === "bn" ? "bn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    }

    utterance.rate = this.currentSpeed;

    utterance.onend = () => {
      this.clearWatchdog();
      this.chunkIndex++;
      this.speakNextChunk(voice, lang);
    };

    utterance.onerror = (e) => {
      this.clearWatchdog();
      console.warn("SpeechSynthesis chunk error:", e);
      // If native voice fails mid-stream, attempt backend audio fallback
      if (this.chunkIndex === 0) {
        this.playWithBackendAudio(this.chunks.join(" "), lang);
      } else {
        this.callbacks.onError(e);
      }
    };

    // Watchdog to prevent Chrome from pausing speechSynthesis on long texts
    this.clearWatchdog();
    this.watchdogTimer = setInterval(() => {
      if (window.speechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 12000);

    window.speechSynthesis.speak(utterance);
  }

  // Fallback audio player using backend POST /api/tts endpoint
  // NOTE: This TTS provider is an unofficial fallback intended only when client-side Web Speech API voices are unavailable.
  async playWithBackendAudio(text, lang) {
    this.currentMode = "audio";
    this.currentObjectUrl = null;

    try {
      // Limit text to 600 characters per backend contract
      const truncatedText = (text || "").slice(0, 600);

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: truncatedText,
          lang,
        }),
      });

      if (!response.ok) {
        throw new Error(`TTS server responded with status ${response.status}`);
      }

      const audioBlob = await response.blob();
      if (this.isCancelled) return;

      const objectUrl = URL.createObjectURL(audioBlob);
      this.currentObjectUrl = objectUrl;

      const audio = new Audio(objectUrl);
      this.audioElement = audio;
      audio.playbackRate = this.currentSpeed;

      audio.onplay = () => {
        this.callbacks.onStart();
      };

      audio.onended = () => {
        if (this.currentObjectUrl) {
          URL.revokeObjectURL(this.currentObjectUrl);
          this.currentObjectUrl = null;
        }
        this.callbacks.onEnd();
      };

      audio.onerror = (err) => {
        if (this.currentObjectUrl) {
          URL.revokeObjectURL(this.currentObjectUrl);
          this.currentObjectUrl = null;
        }
        this.callbacks.onError(err);
      };

      await audio.play();
    } catch (err) {
      if (!this.isCancelled) {
        this.callbacks.onError(err);
      }
    }
  }

  setSpeed(speed) {
    this.currentSpeed = speed;
    if (this.currentMode === "audio" && this.audioElement) {
      this.audioElement.playbackRate = speed;
    } else if (this.currentMode === "speechSynthesis" && this.activeUtterance) {
      // For speechSynthesis, restart from current chunk with new speed
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        this.clearWatchdog();
        // Speak remaining
        if (this.chunkIndex < this.chunks.length) {
          const remainingText = this.chunks.slice(this.chunkIndex).join(" ");
          this.play({
            text: remainingText,
            speed: this.currentSpeed,
            onStart: this.callbacks.onStart,
            onEnd: this.callbacks.onEnd,
            onError: this.callbacks.onError,
          });
        }
      }
    }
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
        /* ignore audio element reset error */
      }
      this.audioElement = null;
    }

    if (this.currentObjectUrl) {
      try {
        URL.revokeObjectURL(this.currentObjectUrl);
      } catch {
        /* ignore URL revocation error */
      }
      this.currentObjectUrl = null;
    }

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
