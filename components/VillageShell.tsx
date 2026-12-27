"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { about, contact, projects, sections, site, type Section } from "@/content/site";

const Scene = dynamic(() => import("./village/Scene"), {
  ssr: false,
  loading: () => (
    <div className="loading">
      <span>planting flowers…</span>
    </div>
  ),
});

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export default function VillageShell() {
  const [open, setOpen] = useState<Section["id"] | null>(null);
  const prefersReduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const [paused, setPaused] = useState<boolean | null>(null);
  const still = paused ?? prefersReduced;

  const openSection = useCallback((id: string) => {
    if (sections.some((s) => s.id === id)) setOpen(id as Section["id"]);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="village-root">
      <div className="village-canvas">
        <Scene still={still} onOpenSection={openSection} />
      </div>

      {/* ---------- overlay UI ---------- */}
      <header className="ui top-left">
        <div className="name-card">
          <h1>{site.name}</h1>
          <p>{site.tagline}</p>
        </div>
      </header>

      <nav className="ui top-right" aria-label="Sections">
        {sections.map((s) => (
          <button
            key={s.id}
            className={`pill ${open === s.id ? "pill-active" : ""}`}
            onClick={() => setOpen(open === s.id ? null : s.id)}
          >
            <span aria-hidden>{s.emoji}</span> {s.title}
          </button>
        ))}
      </nav>

      <div className="ui bottom-left">
        <p className="hint">{site.intro}</p>
      </div>

      <div className="ui bottom-right">
        <button
          className="round-btn"
          onClick={() => setPaused(!still)}
          aria-label={still ? "Let villagers wander" : "Pause villagers"}
          title={still ? "Let villagers wander" : "Pause villagers"}
        >
          {still ? "▶" : "❚❚"}
        </button>
      </div>

      {open && (
        <aside className="ui panel" aria-label={sections.find((s) => s.id === open)?.title}>
          <button className="panel-close" onClick={() => setOpen(null)} aria-label="Close">
            ✕
          </button>
          <PanelContent id={open} />
        </aside>
      )}
    </div>
  );
}

function PanelContent({ id }: { id: Section["id"] }) {
  if (id === "about") {
    return (
      <>
        <h2>🌸 About me</h2>
        {about.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <div className="tags">
          {about.skills.map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
        </div>
      </>
    );
  }
  if (id === "projects") {
    return (
      <>
        <h2>🍓 Projects</h2>
        <ul className="project-list">
          {projects.map((p) => (
            <li key={p.title} className="project">
              <h3>{p.href ? <a href={p.href}>{p.title}</a> : p.title}</h3>
              <p>{p.blurb}</p>
              <div className="tags">
                {p.tags.map((t, i) => (
                  <span key={i} className="tag">
                    {t}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <>
      <h2>💌 Contact</h2>
      <p>{contact.message}</p>
      <div className="contact-links">
        {contact.links.map((l) => (
          <a key={l.label} href={l.href} className="pill" target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </div>
    </>
  );
}
