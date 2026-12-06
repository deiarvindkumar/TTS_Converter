interface HeaderProps {
  dark: boolean;
  onToggleTheme: () => void;
}

export function Header({ dark, onToggleTheme }: HeaderProps) {
  return (
    <header className="border-b border-stone-200 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-900/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-sm font-semibold text-white dark:bg-teal-600"
          >
            SR
          </span>
          <div>
            <h1 className="text-base font-semibold tracking-tight sm:text-lg">
              Smart Document Reader
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              In-place document view with live word highlighting
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          {dark ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </header>
  );
}
