"use client";

import { useSyncExternalStore } from "react";
import { currentTheme, setTheme, subscribeTheme, type Theme } from "./village/night";

/** Switches between day and night. The drawing itself follows data-theme in globals.css. */
export function ThemeButton({ still }: { still: boolean }) {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, currentTheme, () => "light");
  const other = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${other} mode`;
  return (
    <button
      type="button"
      className={`round theme ${still ? "is-still" : ""}`}
      onClick={() => setTheme(other, still)}
      role="switch"
      aria-label="Dark mode"
      aria-checked={theme === "dark"}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 14A9 9 0 0 1 10 3a7.5 7.5 0 0 0 11 11Z" />
      </svg>
    </button>
  );
}
