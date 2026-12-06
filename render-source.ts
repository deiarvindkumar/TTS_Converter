import type { SourceDocument, SupportedExtension } from "./document";
import { indexWordsInPlace } from "./dom-words";
import type { WordRef } from "./document";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

function getExtension(fileName: string): SupportedExtension | null {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "pdf" || ext === "docx" || ext === "txt") return ext;
  return null;
}

export function validateSourceFile(file: File): SourceDocument {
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
  return {
    name: file.name,
    sizeBytes: file.size,
    extension,
    file,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function renderTxtInPlace(file: File, container: HTMLElement): Promise<void> {
  const text = await file.text();
  if (!text.trim()) {
    throw new Error("This TXT file is empty.");
  }

  const blocks = text.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  for (const block of blocks) {
    const p = document.createElement("p");
    p.className = "mb-4 whitespace-pre-wrap font-mono text-sm leading-7";
    p.textContent = block;
    container.appendChild(p);
  }
}

async function renderDocxInPlace(file: File, container: HTMLElement): Promise<void> {
  const { renderAsync } = await import("docx-preview");
  const buffer = await file.arrayBuffer();
  const host = document.createElement("div");
  host.className = "sdr-docx-host";
  container.appendChild(host);

  await renderAsync(buffer, host, undefined, {
    inWrapper: true,
    ignoreWidth: false,
    ignoreHeight: false,
    breakPages: true,
  });
}

async function renderPdfInPlace(file: File, container: HTMLElement): Promise<void> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const scale = 1.35;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    const pageBox = document.createElement("div");
    pageBox.className = "sdr-pdf-page";
    pageBox.style.width = `${viewport.width}px`;
    pageBox.style.height = `${viewport.height}px`;

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport }).promise;
    }

    const textLayer = document.createElement("div");
    textLayer.className = "sdr-pdf-text-layer";

    const content = await page.getTextContent();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const tx = pdfjs.Util.transform(viewport.transform, item.transform);
      const fontHeight = Math.hypot(tx[2], tx[3]) || 12;
      const angle = Math.atan2(tx[1], tx[0]);

      const span = document.createElement("span");
      span.textContent = item.str;
      span.style.left = `${tx[4]}px`;
      span.style.top = `${tx[5] - fontHeight}px`;
      span.style.fontSize = `${fontHeight}px`;
      if (Math.abs(angle) > 0.001) {
        span.style.transform = `rotate(${angle}rad)`;
      }
      textLayer.appendChild(span);
    }

    pageBox.appendChild(canvas);
    pageBox.appendChild(textLayer);
    container.appendChild(pageBox);
  }
}

export async function renderSourceDocument(
  source: SourceDocument,
  container: HTMLElement
): Promise<WordRef[]> {
  container.innerHTML = "";

  try {
    if (source.extension === "txt") {
      await renderTxtInPlace(source.file, container);
    } else if (source.extension === "docx") {
      await renderDocxInPlace(source.file, container);
    } else {
      await renderPdfInPlace(source.file, container);
    }
  } catch (err) {
    container.innerHTML = "";
    if (err instanceof Error && err.message) {
      throw new Error(`Could not display "${source.name}": ${err.message}`);
    }
    throw new Error(`Could not display "${source.name}". The file may be corrupted.`);
  }

  const words = indexWordsInPlace(container);
  if (words.length === 0) {
    throw new Error(
      source.extension === "pdf"
        ? "This PDF rendered visually, but has no selectable text layer for word highlighting."
        : "No readable words were found in this document."
    );
  }
  return words;
}
