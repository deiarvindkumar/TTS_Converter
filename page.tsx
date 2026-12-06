import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioControls } from "./AudioControls";
import { DocumentViewer } from "./DocumentViewer";
import { Header } from "./Header";
import { SummaryPanel } from "./SummaryPanel";
import { UploadZone } from "./UploadZone";
import { validateSourceFile } from "./render-source";
import { summarizeRenderedWords } from "./summarize";
import { DocumentWordTtsEngine } from "./tts-engine";
import type {
  DocumentSummary,
  PlaybackSpeed,
  PlaybackStatus,
  SourceDocument,
  VoiceProfile,
  WordRef,
} from "./document";

export default function HomePage() {
  const [dark, setDark] = useState(false);
  const [source, setSource] = useState<SourceDocument | null>(null);
  const [words, setWords] = useState<WordRef[]>([]);
  const [renderLoading, setRenderLoading] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [activeWord, setActiveWord] = useState<number | null>(null);
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>("professional");
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const [summary, setSummary] = useState<DocumentSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const engineRef = useRef<DocumentWordTtsEngine | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("sdr-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  useEffect(() => {
    const engine = new DocumentWordTtsEngine({
      onWordChange: setActiveWord,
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

  const handleFileSelected = (file: File) => {
    setRenderError(null);
    setTtsError(null);
    setSummary(null);
    setSummaryError(null);
    setWords([]);
    engineRef.current?.setWords([]);

    try {
      const validated = validateSourceFile(file);
      setRenderLoading(true);
      setSource(validated);
    } catch (err) {
      setSource(null);
      setRenderLoading(false);
      setRenderError(err instanceof Error ? err.message : "Invalid file.");
    }
  };

  const handleWordsReady = useCallback((indexedWords: WordRef[]) => {
    setWords(indexedWords);
    engineRef.current?.setWords(indexedWords);
  }, []);

  const handleRenderError = useCallback((message: string) => {
    setWords([]);
    engineRef.current?.setWords([]);
    setRenderError(message);
  }, []);

  const handleRenderDone = useCallback(() => {
    setRenderLoading(false);
  }, []);

  const handleGenerateSummary = () => {
    if (words.length === 0) return;
    setSummaryLoading(true);
    setSummaryError(null);

    try {
      setSummary(summarizeRenderedWords(words));
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Could not generate summary."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const progressPercent = useMemo(() => {
    if (words.length === 0 || activeWord === null) return 0;
    return Math.round(((activeWord + 1) / words.length) * 100);
  }, [words, activeWord]);

  return (
    <div className="min-h-screen">
      <Header dark={dark} onToggleTheme={toggleTheme} />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <UploadZone
          source={source}
          wordCount={words.length}
          progressPercent={progressPercent}
          loading={renderLoading}
          error={renderError}
          onFileSelected={handleFileSelected}
        />

        <AudioControls
          disabled={words.length === 0}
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
              source={source}
              words={words}
              activeWordIndex={activeWord}
              onWordsReady={handleWordsReady}
              onRenderError={handleRenderError}
              onRenderDone={handleRenderDone}
              onSelectWord={(idx) => {
                setTtsError(null);
                engineRef.current?.play(idx);
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <SummaryPanel
              hasDocument={words.length > 0}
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
