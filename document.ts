export type SupportedExtension = "pdf" | "docx" | "txt";

export interface SourceDocument {
  name: string;
  sizeBytes: number;
  extension: SupportedExtension;
  file: File;
}

export interface WordRef {
  index: number;
  paragraphIndex: number;
  text: string;
  element: HTMLElement;
}

export type VoiceProfile = "male" | "female" | "professional";

export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

export type PlaybackStatus = "idle" | "playing" | "paused";

export interface DocumentSummary {
  overview: string;
  keyPoints: string[];
  importantFindings: string[];
  mainTopics: string[];
  datesFiguresFacts: string[];
  conclusions: string;
}
