import { useState } from "react";
import type { DocumentSummary } from "./document";

interface SummaryPanelProps {
  hasDocument: boolean;
  loading: boolean;
  error: string | null;
  summary: DocumentSummary | null;
  onGenerate: () => void;
}

function formatSummaryText(summary: DocumentSummary): string {
  const bullets = (items: string[]) =>
    items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- None stated";

  return [
    `Document Overview\n${summary.overview}`,
    `Key Points\n${bullets(summary.keyPoints)}`,
    `Important Findings\n${bullets(summary.importantFindings)}`,
    `Main Topics Discussed\n${bullets(summary.mainTopics)}`,
    `Important Dates, Figures, or Facts\n${bullets(summary.datesFiguresFacts)}`,
    `Final Conclusions\n${summary.conclusions}`,
  ].join("\n\n");
}

export function SummaryPanel({
  hasDocument,
  loading,
  error,
  summary,
  onGenerate,
}: SummaryPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(formatSummaryText(summary));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside
      aria-label="Document summary"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight">Summary</h2>
        <div className="flex items-center gap-2">
          {summary && (
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium transition hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
            >
              {copied ? "Copied" : "Copy summary"}
            </button>
          )}
          <button
            type="button"
            disabled={!hasDocument || loading}
            onClick={onGenerate}
            className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 disabled:opacity-40 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            {loading ? "Summarizing..." : "Generate Summary"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {!summary ? (
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Extracts overview, key sentences, topics, and numbers straight from your uploaded file.
        </p>
      ) : (
        <div className="space-y-4 text-sm">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              Document Overview
            </h3>
            <p className="mt-1">{summary.overview}</p>
          </div>

          <SummaryList title="Key Points" items={summary.keyPoints} />
          <SummaryList title="Important Findings" items={summary.importantFindings} />
          <SummaryList title="Main Topics Discussed" items={summary.mainTopics} />
          <SummaryList
            title="Important Dates, Figures, or Facts"
            items={summary.datesFiguresFacts}
          />

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              Final Conclusions
            </h3>
            <p className="mt-1">{summary.conclusions}</p>
          </div>
        </div>
      )}
    </aside>
  );
}

function SummaryList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">None stated.</p>
      ) : (
        <ul className="mt-1 list-disc space-y-1 pl-4">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
