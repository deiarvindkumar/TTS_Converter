import { useEffect, useRef } from "react";
import type { ParsedDocument } from "./document";

interface DocumentViewerProps {
  document: ParsedDocument | null;
  activeSentenceIndex: number | null;
  onSelectSentence: (index: number) => void;
}

export function DocumentViewer({
  document,
  activeSentenceIndex,
  onSelectSentence,
}: DocumentViewerProps) {
  const activeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (activeSentenceIndex === null) return;
    activeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeSentenceIndex]);

  return (
    <section
      aria-label="Document reader"
      className="max-h-[65vh] overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 leading-relaxed dark:border-stone-800 dark:bg-stone-900"
    >
      {!document ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Upload a document to read, listen, and follow sentence-level highlighting.
        </p>
      ) : (
        <article className="mx-auto max-w-[68ch] space-y-5 text-[15px] sm:text-base">
          {document.paragraphs.map((paragraph) => (
            <p key={paragraph.index}>
              {paragraph.sentences.map((sentence) => {
                const isActive = sentence.index === activeSentenceIndex;
                return (
                  <span
                    key={sentence.index}
                    ref={isActive ? activeRef : null}
                    onClick={() => onSelectSentence(sentence.index)}
                    title="Click to read from this sentence"
                    className={`cursor-pointer rounded px-0.5 transition-colors ${
                      isActive
                        ? "bg-amber-200 text-stone-950 dark:bg-amber-400/35 dark:text-amber-50"
                        : "hover:bg-stone-100 dark:hover:bg-stone-800"
                    }`}
                  >
                    {sentence.text}{" "}
                  </span>
                );
              })}
            </p>
          ))}
        </article>
      )}
    </section>
  );
}
