"use client";

import { contact, site } from "@/content/site";
import { GitHub } from "./Profile";

/** The same ending for every page: back to the top, the ways to reach me, and my name. */
export function Foot({ still = false }: { still?: boolean }) {
  return (
    <footer className="classic-foot">
      <button
        type="button"
        className="foot-top"
        aria-label="Back to top"
        onClick={(e) => {
          const calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches;
          const room = e.currentTarget.closest<HTMLElement>(".room"); // a door page scrolls by itself
          (room ?? window).scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
          const start = room ?? document.querySelector<HTMLElement>(".classic-bar .wordmark");
          start?.focus({ preventScroll: true });
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 12l6-6 6 6M6 18.500l6-6 6 6" />
        </svg>
      </button>
      <div className="foot-links">
        <a href={contact.github} target="_blank" rel="noreferrer" aria-label="GitHub">
          <GitHub />
        </a>
        {contact.linkedin && (
          <a href={contact.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 9.500h3V19H5zM6.500 4.800a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400ZM10 9.500h2.900v1.300c.5-.9 1.500-1.600 3-1.600 2.500 0 3.600 1.500 3.600 4.200V19h-3v-5c0-1.400-.5-2.200-1.600-2.200-1.200 0-1.900.8-1.900 2.300V19h-3z" />
            </svg>
          </a>
        )}
        <a href={`mailto:${contact.email}`} aria-label={`Email ${contact.email}`}>
          <svg className="foot-mail" viewBox="0 0 24 24" aria-hidden>
            <path d="M4 6.500h16v11H4zM4.500 7l7.500 6 7.500-6" />
          </svg>
        </a>
      </div>
      <p>{site.name} © 2026</p>
    </footer>
  );
}
