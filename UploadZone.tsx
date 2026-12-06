import { useRef, useState } from "react";
import { formatFileSize } from "./render-source";
import type { SourceDocument } from "./document";

interface UploadZoneProps {
  source: SourceDocument | null;
  wordCount: number;
  progressPercent: number;
  loading: boolean;
  error: string | null;
  onFileSelected: (file: File) => void;
}

export function UploadZone({
  source,
  wordCount,
  progressPercent,
  loading,
  error,
  onFileSelected,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <section aria-label="Document upload" className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-between gap-4 rounded-xl border-2 border-dashed p-5 transition sm:flex-row ${
          dragging
            ? "border-teal-600 bg-teal-50/60 dark:border-teal-400 dark:bg-teal-950/30"
            : "border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900"
        }`}
      >
        <div className="space-y-1 text-center sm:text-left">
          <p className="text-sm font-medium">
            Drop a PDF, DOCX, or TXT file here
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Renders the original file in place and highlights each word as it speaks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            {loading ? "Opening file..." : "Browse files"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {source && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-xs dark:border-stone-800 dark:bg-stone-900">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-stone-900 dark:text-stone-100">
              {source.name}
            </span>
            <span className="text-stone-500 dark:text-stone-400">
              {formatFileSize(source.sizeBytes)}
            </span>
            <span className="text-stone-500 dark:text-stone-400">
              {wordCount} words
            </span>
          </div>
          <span className="font-medium text-teal-700 dark:text-teal-400">
            Progress: {progressPercent}%
          </span>
        </div>
      )}
    </section>
  );
}
