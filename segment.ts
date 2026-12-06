import type { ParagraphItem, SentenceItem } from "./document";

function splitParagraphSentences(paragraph: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
    const parts: string[] = [];
    for (const { segment } of segmenter.segment(paragraph)) {
      const cleaned = segment.trim();
      if (cleaned) parts.push(cleaned);
    }
    if (parts.length > 0) return parts;
  }

  return paragraph
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildStructure(rawText: string): {
  paragraphs: ParagraphItem[];
  sentences: SentenceItem[];
} {
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const paragraphs: ParagraphItem[] = [];
  const sentences: SentenceItem[] = [];
  let globalIndex = 0;

  blocks.forEach((block, pIdx) => {
    const rawSentences = splitParagraphSentences(block);
    const pSentences: SentenceItem[] = rawSentences.map((text) => {
      const item: SentenceItem = {
        index: globalIndex++,
        paragraphIndex: pIdx,
        text,
      };
      sentences.push(item);
      return item;
    });

    if (pSentences.length > 0) {
      paragraphs.push({ index: pIdx, sentences: pSentences });
    }
  });

  return { paragraphs, sentences };
}
