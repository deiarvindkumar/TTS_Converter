import type { ParsedDocument, SupportedExtension } from "./document";
import { buildStructure } from "./segment";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

function getExtension(fileName: string): SupportedExtension | null {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "pdf" || ext === "docx" || ext === "txt") return ext;
  return null;
}

async function extractTxt(file: File): Promise<string> {
  const text = await file.text();
  if (!text.trim()) {
    throw new Error("This TXT file is empty.");
  }
  return text;
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  if (!result.value.trim()) {
    throw new Error("No readable text was found in this DOCX file.");
  }
  return result.value;
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise;

  const pages: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = "";

    for (const item of content.items) {
      if (!("str" in item)) continue;
      currentLine += item.str;
      if (item.hasEOL) {
        lines.push(currentLine.trim());
        currentLine = "";
      } else {
        currentLine += " ";
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines
      .map((line) => (line === "" ? "\n\n" : line))
      .join(" ")
      .replace(/\s*\n\n\s*/g, "\n\n")
      .trim();

    if (pageText) pages.push(pageText);
  }

  const combined = pages.join("\n\n").trim();
  if (!combined) {
    throw new Error(
      "No extractable text found in this PDF. Scanned image-only PDFs require OCR first."
    );
  }
  return combined;
}

export async function parseDocument(file: File): Promise<ParsedDocument> {
  const extension = getExtension(file.name);
  if (!extension) {
    throw new Error("Unsupported file type. Upload a PDF, DOCX, or TXT file.");
  }
  if (file.size === 0) {
    throw new Error("The selected file is empty (0 bytes).");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File exceeds the 15 MB limit.");
  }

  let rawText: string;
  try {
    if (extension === "txt") rawText = await extractTxt(file);
    else if (extension === "docx") rawText = await extractDocx(file);
    else rawText = await extractPdf(file);
  } catch (err) {
    if (err instanceof Error && err.message) {
      throw new Error(`Could not read "${file.name}": ${err.message}`);
    }
    throw new Error(`Could not read "${file.name}". The file may be corrupted or encrypted.`);
  }

  const { paragraphs, sentences } = buildStructure(rawText);
  if (sentences.length === 0) {
    throw new Error("No readable sentences were found in this document.");
  }

  return {
    name: file.name,
    sizeBytes: file.size,
    extension,
    rawText,
    paragraphs,
    sentences,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
