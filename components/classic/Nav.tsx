"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ThemeButton } from "@/components/ThemeButton";
import { Arrow } from "@/components/Projects";
import { VillageLink } from "@/components/VillageLink";
import { sections, site } from "@/content/site";

/** The bar at the top. A line slides under the section you are reading. */
export function Nav() {
  const links = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const home = usePathname() === "/classic";

  useEffect(() => {
    const nav = links.current!;
    const items = [...nav.querySelectorAll<HTMLAnchorElement>("a")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const parts = home ? [...document.querySelectorAll<HTMLElement>("[data-nav]")].filter((p) => p.offsetParent) : [];
      const room = document.documentElement.scrollHeight - innerHeight;
      // the point being read moves from the top of the screen to its bottom, so the last section gets its turn
      const reading = innerHeight * (room > 0 ? Math.min(1, scrollY / room) : 0);
      const now = parts.filter((p) => p.getBoundingClientRect().top <= reading).at(-1)?.dataset.nav;
      let active: HTMLAnchorElement | undefined;
      for (const a of items) {
        if (now && a.dataset.id === now) {
          active = a;
          a.setAttribute("aria-current", "true");
        } else a.removeAttribute("aria-current");
      }
      const s = line.current!.style;
      s.opacity = active ? "1" : "0";
      if (active) {
        s.width = `${active.offsetWidth}px`;
        s.transform = `translateX(${active.offsetLeft}px)`;
      }
    };
    const later = () => (frame ||= requestAnimationFrame(update));
    update();
    document.fonts.ready.then(update);
    addEventListener("scroll", later, { passive: true });
    addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", later);
      removeEventListener("resize", later);
    };
  }, [home]);

  return (
    <header className="classic-bar">
      <div className="classic-inner">
        <Link className="wordmark" href="/classic#top" aria-label={`${site.name}, start of the page`}>
          {site.wordmark}
          <span className="dot">.</span>
        </Link>
        <nav aria-label="Sections" ref={links}>
          {sections.map((s) => (
            <Link key={s.id} href={`/classic#${s.id}`} data-id={s.id}>
              {s.menu}
            </Link>
          ))}
          <span className="nav-line" ref={line} aria-hidden />
        </nav>
        <div className="classic-tools">
          <ThemeButton still />
          <VillageLink className="to-village">
            Explore village <Arrow />
          </VillageLink>
        </div>
      </div>
    </header>
  );
}
