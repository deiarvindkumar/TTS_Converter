import type { DocumentSummary, ParsedDocument } from "./document";

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "by", "for", "from",
  "has", "have", "he", "in", "is", "it", "its", "of", "on", "or", "that",
  "the", "their", "there", "these", "this", "to", "was", "were", "will", "with",
]);

const FINDING_CUE =
  /\b(found|finding|showed|shows|result|results|increase|increased|decrease|decreased|higher|lower|significant|impact|reduced|improved|grew|declined)\b/i;

const FACT_CUE =
  /(\b(19|20)\d{2}\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}|\d+(?:\.\d+)?%|[$€£₹]\s?\d|\b\d+(?:,\d{3})+\b)/i;

const CONCLUSION_CUE =
  /\b(conclu|overall|summary|therefore|thus|recommend|next step|in short|taken together)\b/i;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function uniqueTexts(items: string[], limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export function summarizeDocumentLocally(doc: ParsedDocument): DocumentSummary {
  const freq = new Map<string, number>();
  for (const s of doc.sentences) {
    for (const token of tokenize(s.text)) {
      freq.set(token, (freq.get(token) ?? 0) + 1);
    }
  }

  const scored = doc.sentences.map((s) => {
    const tokens = tokenize(s.text);
    const sum = tokens.reduce((acc, t) => acc + (freq.get(t) ?? 0), 0);
    const base = tokens.length > 0 ? sum / Math.sqrt(tokens.length) : 0;
    const positionBonus = s.index < 3 ? 1.15 : 1;
    return { sentence: s, score: base * positionBonus };
  });

  const topByScore = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .sort((a, b) => a.sentence.index - b.sentence.index)
    .map((x) => x.sentence.text);

  const overviewSentences = doc.sentences.slice(0, 2).map((s) => s.text);
  const overview = overviewSentences.join(" ");

  const findings = uniqueTexts(
    doc.sentences.filter((s) => FINDING_CUE.test(s.text)).map((s) => s.text),
    5
  );

  const datesFiguresFacts = uniqueTexts(
    doc.sentences.filter((s) => FACT_CUE.test(s.text)).map((s) => s.text),
    6
  );

  const mainTopics = [...freq.entries()]
    .filter(([word]) => !/^\d+$/.test(word))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  const conclusionMatches = doc.sentences
    .filter((s) => CONCLUSION_CUE.test(s.text))
    .map((s) => s.text);

  const fallbackTail =
    doc.sentences.length > 2
      ? doc.sentences.slice(-2).map((s) => s.text).join(" ")
      : overview;

  const conclusions =
    conclusionMatches.length > 0
      ? conclusionMatches.slice(-2).join(" ")
      : `No explicit conclusion label found; closing text states: ${fallbackTail}`;

  return {
    overview,
    keyPoints: uniqueTexts(topByScore, 5),
    importantFindings:
      findings.length > 0 ? findings : uniqueTexts(topByScore.slice(0, 3), 3),
    mainTopics,
    datesFiguresFacts,
    conclusions,
  };
}
