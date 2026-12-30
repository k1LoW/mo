import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

type Theme = "light" | "dark" | "sepia";
type ThemePreference = "system" | Theme;

const THEMES: ThemePreference[] = ["system", "light", "dark", "sepia"];
const LABELS: Record<ThemePreference, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
  sepia: "Sepia",
};

function getInitialTheme(): ThemePreference {
  const stored = localStorage.getItem("mo-theme");
  return THEMES.find((theme) => theme === stored) ?? "system";
}

function useResolvedTheme(preference: ThemePreference): Theme {
  const [media] = useState(() => window.matchMedia("(prefers-color-scheme: dark)"));
  const subscribe = useCallback(
    (notify: () => void) => {
      if (preference !== "system") return () => {};
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    [media, preference],
  );

  return useSyncExternalStore(subscribe, () => {
    if (preference !== "system") return preference;
    return media.matches ? "dark" : "light";
  });
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(getInitialTheme);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const resolved = useResolvedTheme(preference);
  const label =
    preference === "system"
      ? `Theme: System (${LABELS[resolved]})`
      : `Theme: ${LABELS[preference]}`;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  useEffect(() => {
    localStorage.setItem("mo-theme", preference);
  }, [preference]);

  const closeMenu = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" || e.key === "Tab") {
      closeMenu();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll("button"));
    const index = items.indexOf(e.target as HTMLButtonElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[(index + step + items.length) % items.length].focus();
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onMouseDown={(e) => {
        // Keep focus inside the menu until click, even in browsers that don't focus buttons.
        if (open) e.preventDefault();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="flex items-center gap-1 bg-transparent border border-gh-border rounded-md p-1.5 text-gh-header-text cursor-pointer transition-colors duration-150 hover:bg-gh-bg-hover"
        onClick={() => (open ? closeMenu() : setOpen(true))}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        title={label}
      >
        <ThemeIcon theme={resolved} className="size-5" />
        <svg aria-hidden="true" className="size-3" fill="currentColor" viewBox="0 0 12 12">
          <path d="M2.5 4.5 6 8l3.5-3.5z" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Theme"
          className="absolute right-0 top-full mt-1 min-w-36 py-1 bg-gh-bg-sidebar border border-gh-border rounded-md shadow-lg z-30"
          onKeyDown={handleMenuKeyDown}
        >
          {THEMES.map((theme) => (
            <button
              key={theme}
              type="button"
              role="menuitemradio"
              aria-checked={theme === preference}
              autoFocus={theme === preference}
              tabIndex={-1}
              className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gh-text cursor-pointer hover:bg-gh-bg-hover focus-visible:bg-gh-bg-hover aria-checked:font-semibold first:border-b first:border-gh-border first:mb-1 first:pb-2.5"
              onClick={() => {
                setPreference(theme);
                closeMenu();
              }}
            >
              <ThemeIcon theme={theme} className="size-4" />
              {LABELS[theme]}
              {theme === preference && (
                <svg
                  aria-hidden="true"
                  className="size-4 ml-auto"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ThemeIcon({ theme, className }: { theme: ThemePreference; className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      {theme === "system" && (
        <>
          <rect x="2" y="4" width="20" height="14" rx="2" />
          <path d="M2 14h20M12 18v3m-4 0h8" />
        </>
      )}
      {theme === "light" && (
        <path d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
      )}
      {theme === "dark" && (
        <path d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
      )}
      {theme === "sepia" && (
        <path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14" />
      )}
    </svg>
  );
}
