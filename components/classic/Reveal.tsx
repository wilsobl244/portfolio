"use client";

import { useEffect } from "react";

/**
 * Fades things in the first time they scroll into view: anything with
 * data-reveal, and the children of anything with data-reveal-group, one after another.
 * classic.css only hides them when scripts run and movement is welcome.
 */
export function Reveal() {
  useEffect(() => {
    const all = document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group] > *");
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // things already scrolled past (after a jump or a reload) are simply there
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          e.target.setAttribute("data-seen", "");
          seen.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    all.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  return null;
}
