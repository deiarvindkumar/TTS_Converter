import { useEffect, useRef } from "react";
import type { SourceDocument, WordRef } from "./document";
import { renderSourceDocument } from "./render-source";

interface DocumentViewerProps {
  source: SourceDocument | null;
  words: WordRef[];
  activeWordIndex: number | null;
  onWordsReady: (words: WordRef[]) => void;
  onRenderError: (message: string) => void;
  onRenderDone: () => void;
  onSelectWord: (wordIndex: number) => void;
}

export function DocumentViewer({
  source,
  words,
  activeWordIndex,
  onWordsReady,
  onRenderError,
  onRenderDone,
  onSelectWord,
}: DocumentViewerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const lastHighlightedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (!source) {
      host.innerHTML = "";
      lastHighlightedRef.current = null;
      return;
    }

    let cancelled = false;

    renderSourceDocument(source, host)
      .then((indexedWords) => {
        if (cancelled) return;
        onWordsReady(indexedWords);
      })
      .catch((err) => {
        if (cancelled) return;
        onRenderError(err instanceof Error ? err.message : "Failed to render file.");
      })
      .finally(() => {
        if (!cancelled) onRenderDone();
      });

    return () => {
      cancelled = true;
    };
  }, [source, onWordsReady, onRenderError, onRenderDone]);

  useEffect(() => {
    if (lastHighlightedRef.current) {
      lastHighlightedRef.current.classList.remove("sdr-word-active");
      lastHighlightedRef.current = null;
    }

    if (activeWordIndex === null) return;
    const target = words[activeWordIndex]?.element;
    if (!target) return;

    target.classList.add("sdr-word-active");
    lastHighlightedRef.current = target;
    target.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
  }, [activeWordIndex, words]);

  return (
    <section
      aria-label="Original document viewer"
      className="max-h-[70vh] overflow-auto rounded-xl border border-stone-200 bg-stone-100/70 p-4 dark:border-stone-800 dark:bg-stone-900"
    >
      {!source && (
        <p className="p-2 text-sm text-stone-500 dark:text-stone-400">
          Upload a PDF, DOCX, or TXT file to view the original document and highlight each word in place.
        </p>
      )}
      <div
        ref={hostRef}
        onClick={(e) => {
          const target = e.target as HTMLElement | null;
          const wordEl = target?.closest<HTMLElement>(".sdr-word");
          if (!wordEl || wordEl.dataset.wordIndex === undefined) return;
          const idx = Number(wordEl.dataset.wordIndex);
          if (!Number.isNaN(idx)) onSelectWord(idx);
        }}
      />
    </section>
  );
}
