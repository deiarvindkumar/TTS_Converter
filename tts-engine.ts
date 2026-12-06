import type { PlaybackSpeed, SentenceItem, VoiceProfile } from "./document";
import { selectVoice } from "./voices";

export interface TtsCallbacks {
  onSentenceChange: (sentenceIndex: number | null) => void;
  onStatusChange: (status: "idle" | "playing" | "paused") => void;
  onFallbackChange: (fallbackUsed: boolean) => void;
  onError: (message: string) => void;
}

export class SentenceTtsEngine {
  private sentences: SentenceItem[] = [];
  private currentIndex = 0;
  private rate: PlaybackSpeed = 1;
  private profile: VoiceProfile = "professional";
  private runId = 0;
  private paused = false;
  private callbacks: TtsCallbacks;

  constructor(callbacks: TtsCallbacks) {
    this.callbacks = callbacks;
  }

  private isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  setSentences(sentences: SentenceItem[]) {
    this.stop();
    this.sentences = sentences;
    this.currentIndex = 0;
  }

  setProfile(profile: VoiceProfile) {
    this.profile = profile;
    if (this.isSpeakingOrPaused()) {
      this.speakFrom(this.currentIndex);
    }
  }

  setSpeed(rate: PlaybackSpeed) {
    this.rate = rate;
    if (this.isSpeakingOrPaused()) {
      this.speakFrom(this.currentIndex);
    }
  }

  private isSpeakingOrPaused(): boolean {
    if (!this.isSupported()) return false;
    return window.speechSynthesis.speaking || this.paused;
  }

  play(startIndex = this.currentIndex) {
    if (!this.isSupported()) {
      this.callbacks.onError("Text-to-speech is not supported in this browser.");
      return;
    }
    if (this.sentences.length === 0) return;

    const clamped = Math.max(0, Math.min(startIndex, this.sentences.length - 1));
    this.speakFrom(clamped);
  }

  pause() {
    if (!this.isSupported() || !window.speechSynthesis.speaking) return;
    this.paused = true;
    window.speechSynthesis.pause();
    this.callbacks.onStatusChange("paused");
  }

  resume() {
    if (!this.isSupported()) return;
    if (this.paused) {
      this.paused = false;
      window.speechSynthesis.resume();
      this.callbacks.onStatusChange("playing");
    } else {
      this.play(this.currentIndex);
    }
  }

  restart() {
    this.play(0);
  }

  stop() {
    this.runId += 1;
    this.paused = false;
    this.currentIndex = 0;
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
    this.callbacks.onSentenceChange(null);
    this.callbacks.onStatusChange("idle");
  }

  jumpToParagraph(direction: -1 | 1) {
    if (this.sentences.length === 0) return;
    const currentParagraph = this.sentences[this.currentIndex]?.paragraphIndex ?? 0;
    const targetParagraph = Math.max(0, currentParagraph + direction);

    const target = this.sentences.find((s) => s.paragraphIndex === targetParagraph);
    if (target) {
      this.speakFrom(target.index);
    } else if (direction === -1) {
      this.speakFrom(0);
    }
  }

  private speakFrom(index: number) {
    if (!this.isSupported()) return;

    const myRun = ++this.runId;
    this.paused = false;
    this.currentIndex = index;
    window.speechSynthesis.cancel();

    const item = this.sentences[index];
    if (!item) {
      this.callbacks.onSentenceChange(null);
      this.callbacks.onStatusChange("idle");
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const { voice, fallbackUsed } = selectVoice(voices, this.profile);
    this.callbacks.onFallbackChange(fallbackUsed);

    const utterance = new SpeechSynthesisUtterance(item.text);
    if (voice) utterance.voice = voice;
    utterance.rate = this.rate;
    utterance.pitch =
      this.profile === "male" ? 0.94 : this.profile === "female" ? 1.05 : 1.0;

    utterance.onstart = () => {
      if (myRun !== this.runId) return;
      this.callbacks.onSentenceChange(item.index);
      this.callbacks.onStatusChange("playing");
    };

    utterance.onend = () => {
      if (myRun !== this.runId) return;
      if (index + 1 < this.sentences.length) {
        this.speakFrom(index + 1);
      } else {
        this.currentIndex = 0;
        this.callbacks.onSentenceChange(null);
        this.callbacks.onStatusChange("idle");
      }
    };

    utterance.onerror = (event) => {
      if (myRun !== this.runId) return;
      if (event.error === "interrupted" || event.error === "canceled") return;
      this.callbacks.onError(`Speech playback error: ${event.error}`);
      this.callbacks.onSentenceChange(null);
      this.callbacks.onStatusChange("idle");
    };

    window.speechSynthesis.speak(utterance);
  }
}
