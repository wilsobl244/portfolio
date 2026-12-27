"use client";

import { useId, useSyncExternalStore } from "react";
import { currentTheme, setTheme, subscribeTheme, type Theme } from "./village/night";

/** Switches between day and night. The drawing itself follows data-theme in globals.css. */
export function ThemeButton({ still }: { still: boolean }) {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, currentTheme, () => "light");
  const mask = useId();
  const other = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${other} mode`;
  return (
    <button
      type="button"
      className={`round theme ${still ? "is-still" : ""}`}
      onClick={() => setTheme(other, still)}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <mask id={mask}>
          <rect width="24" height="24" fill="#fff" />
          <circle className="theme-bite" cx="16.5" cy="8" r="7" fill="#000" />
        </mask>
        <circle className="theme-body" cx="12" cy="12" r="9" mask={`url(#${mask})`} />
        <g className="theme-rays">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M12 2v2.4" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
