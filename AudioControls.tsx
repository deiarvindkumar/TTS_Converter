import type { PlaybackSpeed, PlaybackStatus, VoiceProfile } from "./document";

interface AudioControlsProps {
  disabled: boolean;
  status: PlaybackStatus;
  voiceProfile: VoiceProfile;
  fallbackUsed: boolean;
  speed: PlaybackSpeed;
  progressPercent: number;
  ttsError: string | null;
  onVoiceChange: (profile: VoiceProfile) => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRestart: () => void;
  onPrevParagraph: () => void;
  onNextParagraph: () => void;
}

const SPEEDS: { value: PlaybackSpeed; label: string }[] = [
  { value: 0.5, label: "0.5x – Slow" },
  { value: 1, label: "1x – Original" },
  { value: 1.5, label: "1.5x – Fast" },
  { value: 2, label: "2x – Very fast" },
];

export function AudioControls({
  disabled,
  status,
  voiceProfile,
  fallbackUsed,
  speed,
  progressPercent,
  ttsError,
  onVoiceChange,
  onSpeedChange,
  onPlay,
  onPause,
  onResume,
  onStop,
  onRestart,
  onPrevParagraph,
  onNextParagraph,
}: AudioControlsProps) {
  return (
    <section
      aria-label="Audio playback controls"
      className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
    >
      <div className="flex flex-wrap items-center gap-2">
        {status === "idle" && (
          <button
            type="button"
            disabled={disabled}
            onClick={onPlay}
            className="rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-40 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            Play
          </button>
        )}
        {status === "playing" && (
          <button
            type="button"
            onClick={onPause}
            className="rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-amber-700"
          >
            Pause
          </button>
        )}
        {status === "paused" && (
          <button
            type="button"
            onClick={onResume}
            className="rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-teal-800 dark:bg-teal-600"
          >
            Resume
          </button>
        )}

        <button
          type="button"
          disabled={disabled || status === "idle"}
          onClick={onStop}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Stop
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onRestart}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Restart
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onPrevParagraph}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Prev ¶
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onNextParagraph}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Next ¶
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-medium text-stone-600 dark:text-stone-300">
          Voice
          <select
            value={voiceProfile}
            onChange={(e) => onVoiceChange(e.target.value as VoiceProfile)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option value="male">Male voice</option>
            <option value="female">Female voice</option>
            <option value="professional">Professional voice</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-stone-600 dark:text-stone-300">
          Reading speed
          <select
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value) as PlaybackSpeed)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            {SPEEDS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-1">
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Reading progress"
          className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
        >
          <div
            className="h-full bg-teal-600 transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {fallbackUsed && (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Exact voice profile unavailable in this browser; using default fallback voice.
          </p>
        )}
        {ttsError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {ttsError}
          </p>
        )}
      </div>
    </section>
  );
}
