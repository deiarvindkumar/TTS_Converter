import { useEffect, useMemo, useRef, useState } from "react";
import { AudioControls } from "./AudioControls";
import { DocumentViewer } from "./DocumentViewer";
import { Header } from "./Header";
import { SummaryPanel } from "./SummaryPanel";
import { UploadZone } from "./UploadZone";
import { parseDocument } from "./parse-document";
import { summarizeDocumentLocally } from "./summarize";
import { SentenceTtsEngine } from "./tts-engine";
import type {
  DocumentSummary,
  ParsedDocument,
  PlaybackSpeed,
  PlaybackStatus,
  VoiceProfile,
} from "./document";

export default function HomePage() {
  const [dark, setDark] = useState(false);
  const [doc, setDoc] = useState<ParsedDocument | null>(null);
  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [activeSentence, setActiveSentence] = useState<number | null>(null);
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>("professional");
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const [summary, setSummary] = useState<DocumentSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const engineRef = useRef<SentenceTtsEngine | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("sdr-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  useEffect(() => {
    const engine = new SentenceTtsEngine({
      onSentenceChange: setActiveSentence,
      onStatusChange: setStatus,
      onFallbackChange: setFallbackUsed,
      onError: setTtsError,
    });
    engineRef.current = engine;

    return () => {
      engine.stop();
    };
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("sdr-theme", next ? "dark" : "light");
  };

  const handleFileSelected = async (file: File) => {
    setParseLoading(true);
    setParseError(null);
    setTtsError(null);
    setSummary(null);
    setSummaryError(null);

    try {
      const parsed = await parseDocument(file);
      setDoc(parsed);
      engineRef.current?.setSentences(parsed.sentences);
    } catch (err) {
      setDoc(null);
      engineRef.current?.setSentences([]);
      setParseError(err instanceof Error ? err.message : "Failed to parse document.");
    } finally {
      setParseLoading(false);
    }
  };

  const handleGenerateSummary = () => {
    if (!doc) return;
    setSummaryLoading(true);
    setSummaryError(null);

    try {
      setSummary(summarizeDocumentLocally(doc));
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Could not generate summary."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const progressPercent = useMemo(() => {
    if (!doc || doc.sentences.length === 0 || activeSentence === null) return 0;
    return Math.round(((activeSentence + 1) / doc.sentences.length) * 100);
  }, [doc, activeSentence]);

  return (
    <div className="min-h-screen">
      <Header dark={dark} onToggleTheme={toggleTheme} />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <UploadZone
          document={doc}
          progressPercent={progressPercent}
          loading={parseLoading}
          error={parseError}
          onFileSelected={handleFileSelected}
        />

        <AudioControls
          disabled={!doc}
          status={status}
          voiceProfile={voiceProfile}
          fallbackUsed={fallbackUsed}
          speed={speed}
          progressPercent={progressPercent}
          ttsError={ttsError}
          onVoiceChange={(profile) => {
            setVoiceProfile(profile);
            engineRef.current?.setProfile(profile);
          }}
          onSpeedChange={(nextSpeed) => {
            setSpeed(nextSpeed);
            engineRef.current?.setSpeed(nextSpeed);
          }}
          onPlay={() => {
            setTtsError(null);
            engineRef.current?.play();
          }}
          onPause={() => engineRef.current?.pause()}
          onResume={() => engineRef.current?.resume()}
          onStop={() => engineRef.current?.stop()}
          onRestart={() => {
            setTtsError(null);
            engineRef.current?.restart();
          }}
          onPrevParagraph={() => engineRef.current?.jumpToParagraph(-1)}
          onNextParagraph={() => engineRef.current?.jumpToParagraph(1)}
        />

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DocumentViewer
              document={doc}
              activeSentenceIndex={activeSentence}
              onSelectSentence={(idx) => {
                setTtsError(null);
                engineRef.current?.play(idx);
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <SummaryPanel
              hasDocument={Boolean(doc)}
              loading={summaryLoading}
              error={summaryError}
              summary={summary}
              onGenerate={handleGenerateSummary}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
