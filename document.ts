export type SupportedExtension = "pdf" | "docx" | "txt";

export interface SentenceItem {
  index: number;
  paragraphIndex: number;
  text: string;
}

export interface ParagraphItem {
  index: number;
  sentences: SentenceItem[];
}

export interface ParsedDocument {
  name: string;
  sizeBytes: number;
  extension: SupportedExtension;
  rawText: string;
  paragraphs: ParagraphItem[];
  sentences: SentenceItem[];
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
