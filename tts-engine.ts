import type { PlaybackSpeed, VoiceProfile, WordRef } from "./document";
import { selectVoice } from "./voices";

export interface TtsCallbacks {
  onWordChange: (wordIndex: number | null) => void;
  onStatusChange: (status: "idle" | "playing" | "paused") => void;
  onFallbackChange: (fallbackUsed: boolean) => void;
  onError: (message: string) => void;
}

interface ChunkWordMap {
  startChar: number;
  endChar: number;
  wordIndex: number;
}

const CHUNK_WORDS = 36;

/**
 * Speaks directly from live DOM word references inside the rendered document.
 * Uses SpeechSynthesis boundary events for word sync, with a rate-scaled timer fallback.
 */
export class DocumentWordTtsEngine {
  private words: WordRef[] = [];
  private currentWordIndex = 0;
  private rate: PlaybackSpeed = 1;
  private profile: VoiceProfile = "professional";
  private runId = 0;
  private paused = false;
  private fallbackTimer: number | null = null;
  private callbacks: TtsCallbacks;

  constructor(callbacks: TtsCallbacks) {
    this.callbacks = callbacks;
  }

  private isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  private clearFallbackTimer() {
    if (this.fallbackTimer !== null) {
      window.clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  setWords(words: WordRef[]) {
    this.stop();
    this.words = words;
    this.currentWordIndex = 0;
  }

  setProfile(profile: VoiceProfile) {
    this.profile = profile;
    if (this.isSpeakingOrPaused()) {
      this.speakFromWord(this.currentWordIndex);
    }
  }

  setSpeed(rate: PlaybackSpeed) {
    this.rate = rate;
    if (this.isSpeakingOrPaused()) {
      this.speakFromWord(this.currentWordIndex);
    }
  }

  private isSpeakingOrPaused(): boolean {
    if (!this.isSupported()) return false;
    return window.speechSynthesis.speaking || this.paused;
  }

  play(startWordIndex = this.currentWordIndex) {
    if (!this.isSupported()) {
      this.callbacks.onError("Text-to-speech is not supported in this browser.");
      return;
    }
    if (this.words.length === 0) return;

    const clamped = Math.max(0, Math.min(startWordIndex, this.words.length - 1));
    this.speakFromWord(clamped);
  }

  pause() {
    if (!this.isSupported() || !window.speechSynthesis.speaking) return;
    this.paused = true;
    this.clearFallbackTimer();
    window.speechSynthesis.pause();
    this.callbacks.onStatusChange("paused");
  }

  resume() {
    if (!this.isSupported()) return;
    if (this.paused) {
      this.paused = false;
      this.speakFromWord(this.currentWordIndex);
    } else {
      this.play(this.currentWordIndex);
    }
  }

  restart() {
    this.play(0);
  }

  stop() {
    this.runId += 1;
    this.paused = false;
    this.currentWordIndex = 0;
    this.clearFallbackTimer();
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
    this.callbacks.onWordChange(null);
    this.callbacks.onStatusChange("idle");
  }

  jumpToParagraph(direction: -1 | 1) {
    if (this.words.length === 0) return;
    const currentParagraph = this.words[this.currentWordIndex]?.paragraphIndex ?? 0;
    const targetParagraph = Math.max(0, currentParagraph + direction);

    const target = this.words.find((w) => w.paragraphIndex === targetParagraph);
    if (target) {
      this.speakFromWord(target.index);
    } else if (direction === -1) {
      this.speakFromWord(0);
    }
  }

  private speakFromWord(startIndex: number) {
    if (!this.isSupported()) return;

    const myRun = ++this.runId;
    this.paused = false;
    this.clearFallbackTimer();
    window.speechSynthesis.cancel();

    if (startIndex >= this.words.length) {
      this.currentWordIndex = 0;
      this.callbacks.onWordChange(null);
      this.callbacks.onStatusChange("idle");
      return;
    }

    const paragraph = this.words[startIndex].paragraphIndex;
    let endIndex = startIndex;
    while (
      endIndex + 1 < this.words.length &&
      endIndex - startIndex + 1 < CHUNK_WORDS &&
      this.words[endIndex + 1].paragraphIndex === paragraph
    ) {
      endIndex += 1;
    }

    const map: ChunkWordMap[] = [];
    let chunkText = "";
    for (let i = startIndex; i <= endIndex; i += 1) {
      if (chunkText.length > 0) chunkText += " ";
      const startChar = chunkText.length;
      chunkText += this.words[i].text;
      map.push({
        startChar,
        endChar: chunkText.length,
        wordIndex: i,
      });
    }

    const voices = window.speechSynthesis.getVoices();
    const { voice, fallbackUsed } = selectVoice(voices, this.profile);
    this.callbacks.onFallbackChange(fallbackUsed);

    const utterance = new SpeechSynthesisUtterance(chunkText);
    if (voice) utterance.voice = voice;
    utterance.rate = this.rate;
    utterance.pitch =
      this.profile === "male" ? 0.94 : this.profile === "female" ? 1.05 : 1.0;

    let sawBoundary = false;

    const activateWord = (wordIdx: number) => {
      this.currentWordIndex = wordIdx;
      this.callbacks.onWordChange(wordIdx);
    };

    utterance.onstart = () => {
      if (myRun !== this.runId) return;
      activateWord(startIndex);
      this.callbacks.onStatusChange("playing");

      const stepMs = Math.max(110, Math.round(360 / this.rate));
      let cursor = startIndex;
      this.fallbackTimer = window.setInterval(() => {
        if (myRun !== this.runId || this.paused || sawBoundary) return;
        if (cursor < endIndex) {
          cursor += 1;
          activateWord(cursor);
        }
      }, stepMs);
    };

    utterance.onboundary = (event) => {
      if (myRun !== this.runId) return;
      if (event.name && event.name !== "word") return;
      sawBoundary = true;
      this.clearFallbackTimer();

      const match =
        map.find(
          (entry) => event.charIndex >= entry.startChar && event.charIndex <= entry.endChar
        ) ?? map.find((entry) => entry.startChar >= event.charIndex);

      if (match) {
        activateWord(match.wordIndex);
      }
    };

    utterance.onend = () => {
      if (myRun !== this.runId) return;
      this.clearFallbackTimer();
      if (endIndex + 1 < this.words.length) {
        this.speakFromWord(endIndex + 1);
      } else {
        this.currentWordIndex = 0;
        this.callbacks.onWordChange(null);
        this.callbacks.onStatusChange("idle");
      }
    };

    utterance.onerror = (event) => {
      if (myRun !== this.runId) return;
      this.clearFallbackTimer();
      if (event.error === "interrupted" || event.error === "canceled") return;
      this.callbacks.onError(`Speech playback error: ${event.error}`);
      this.callbacks.onWordChange(null);
      this.callbacks.onStatusChange("idle");
    };

    window.speechSynthesis.speak(utterance);
  }
}
