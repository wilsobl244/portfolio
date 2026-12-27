"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { credits, projects, sections, site, type Section } from "@/content/site";
import { SectionPage } from "./SectionPage";
import { ThemeButton } from "./ThemeButton";
import { newJourney } from "./village/journey";

const Scene = dynamic(() => import("./village/Scene"), { ssr: false });

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

/** Can this device draw the village at all? Asked once, in the browser. */
let has3d: boolean | undefined;
function can3d() {
  if (has3d === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    has3d = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return has3d;
}
const never = () => () => {};

/* The open page lives in the address (#about, or #projects/fitpath for a case
   study), so links and the browser's Back button just work. */
type Id = Section["id"];
const LINK_CHANGE = "village:link";
function subscribeLink(cb: () => void) {
  const events = ["hashchange", "popstate", LINK_CHANGE];
  events.forEach((e) => window.addEventListener(e, cb));
  return () => events.forEach((e) => window.removeEventListener(e, cb));
}
function sectionInLink(): Id | null {
  const id = window.location.hash.slice(1).split("/")[0];
  return sections.find((s) => s.id === id)?.id ?? null;
}
/** The project whose case study is open. */
function studyInLink(): string | null {
  const [id, slug] = window.location.hash.slice(1).split("/");
  return id === "projects" ? (projects.find((p) => p.study && p.slug === slug)?.slug ?? null) : null;
}

/* Every step into the site notes how far it is from the village, so "Back to
   village" can return there in one go, also from a case study. */
const depth = () => Number(window.history.state?.villageDepth ?? 0);
function visit(path: string, villageDepth: number) {
  const url = path ? `#${path}` : window.location.pathname + window.location.search;
  window.history.pushState({ villageDepth }, "", url);
  window.dispatchEvent(new Event(LINK_CHANGE));
}

export default function VillageShell({ hasResume }: { hasResume: boolean }) {
  const target = useSyncExternalStore(subscribeLink, sectionInLink, () => null);
  const study = useSyncExternalStore(subscribeLink, studyInLink, () => null);
  const prefersReduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const works3d = useSyncExternalStore(never, can3d, () => true);
  const [paused, setPaused] = useState<boolean | null>(null);
  const still = paused ?? prefersReduced;

  const journeyRef = useRef(newJourney());
  const veilRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false); // the village is loaded and drawn
  const [atHome, setAtHome] = useState(true);
  const [inside, setInside] = useState(false); // the camera is through the door
  const [page, setPage] = useState<Id | null>(null); // the page being shown or fading out

  // Until the village has loaded there is nothing to fly through, so pages
  // open right away.
  const direct = !ready && target !== null;
  const shown = direct ? target : page;
  const pageOpen = direct || (inside && page !== null && page === target);
  const inVillage = target === null && atHome;

  /* ---------- going places ---------- */

  const goingBack = useRef(false);
  const lastLink = useRef<HTMLElement | null>(null);

  const enter = useCallback((id: string) => {
    if (sectionInLink() || !sections.some((s) => s.id === id)) return;
    const focused = document.activeElement;
    lastLink.current =
      focused instanceof HTMLElement && focused.closest(".hero-ui")
        ? focused
        : document.querySelector<HTMLElement>(`.menu a[href="#${id}"]`);
    visit(id, 1);
  }, []);

  const goHome = useCallback(() => {
    // Going back takes a moment, and a second press must not leave the site.
    if (goingBack.current || !sectionInLink()) return;
    if (depth()) {
      goingBack.current = true;
      window.history.go(-depth());
    } else {
      visit("", 0);
    }
  }, []);

  const openStudy = useCallback((slug: string) => visit(`projects/${slug}`, depth() && depth() + 1), []);
  const closeStudy = useCallback(() => {
    if (goingBack.current || !studyInLink()) return;
    if (depth() > 1) {
      goingBack.current = true;
      window.history.back();
    } else {
      visit("projects", 0);
    }
  }, []);

  useEffect(() => {
    goingBack.current = false;
  }, [target, study]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // an enlarged picture closes itself; otherwise go up one level
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (studyInLink()) closeStudy();
      else goHome();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goHome, closeStudy]);

  // The inline script in layout.tsx hid the hero for direct links; React has
  // taken over by now.
  useEffect(() => document.documentElement.removeAttribute("data-inside"), []);

  /* ---------- what the camera reports ---------- */

  const onReady = useCallback(() => setReady(true), []);
  const onArrive = useCallback((id: string) => {
    setAtHome(false);
    setPage(id as Id);
    setInside(true);
  }, []);
  const onLeave = useCallback(() => setInside(false), []);
  const onHome = useCallback(() => {
    setAtHome(true);
    setPage(null);
  }, []);
  // from the moment a trip starts until it is over
  if (target !== null && ready && atHome) setAtHome(false);

  const wasAway = useRef(false);
  useEffect(() => {
    if (inVillage && wasAway.current) lastLink.current?.focus({ preventScroll: true });
    wasAway.current = !inVillage;
  }, [inVillage]);

  const link = (id: Id) => ({
    href: `#${id}`,
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
      e.preventDefault();
      enter(id);
    },
  });
  const resume = (place: string) =>
    hasResume && (
      <a className={`btn ${place}`} href="/resume.pdf" target="_blank" rel="noreferrer">
        Resume
      </a>
    );

  return (
    <div className="village-root">
      <div className={`village-canvas ${ready ? "is-ready" : ""}`} inert={!inVillage}>
        {works3d && (
          <Scene
            target={target}
            atHome={inVillage}
            covered={ready && pageOpen}
            still={still}
            journeyRef={journeyRef}
            veilRef={veilRef}
            onOpenSection={enter}
            onReady={onReady}
            onArrive={onArrive}
            onLeave={onLeave}
            onHome={onHome}
          />
        )}
      </div>
      <div className={`loading ${ready || direct ? "is-done" : ""}`} role="status">
        {!works3d && !direct && (
          <div className="no-3d">
            <p>This device can’t show the 3D village, but everything is in the classic view too.</p>
            <a className="btn btn-main" href="/classic">
              Open the classic view <span aria-hidden>→</span>
            </a>
          </div>
        )}
        {works3d && !ready && !direct && (
          <>
            <svg viewBox="-50 -50 100 100" aria-hidden>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cy="-24" r="17" transform={`rotate(${a})`} />
              ))}
              <circle className="loading-heart" r="13" />
            </svg>
            <p>Opening the village</p>
          </>
        )}
      </div>

      <div className={`hero-ui ${target ? "is-away" : ""}`} inert={!inVillage}>
        <header className="top-bar">
          <p className="wordmark">
            {site.wordmark}
            <span className="dot">.</span>
          </p>
          <nav className="menu" aria-label="Sections">
            {sections.map((s) => (
              <a key={s.id} {...link(s.id)}>
                {s.menu}
              </a>
            ))}
            <a className="classic-top" href="/classic">
              Classic view
            </a>
            {resume("resume-top")}
            <ThemeButton still={still} />
          </nav>
        </header>

        <div className="hero">
          <h1>
            Hi, I’m {site.name}
            <span className="dot">.</span>
          </h1>
          <p className="hero-role">
            {site.tagline.map((t) => (
              <span key={t}>{t} </span>
            ))}
          </p>
          <p className="hero-focus">{site.focus}</p>
          <div className="hero-actions">
            <a className="btn btn-main cta" {...link("projects")}>
              View my projects <span aria-hidden>→</span>
            </a>
            {resume("resume-hero")}
          </div>
        </div>

        <p className="hint">{site.hint}</p>

        <footer className="corner">
          <a className="classic-corner" href="/classic">
            Classic view
          </a>
          {credits.map((c) => (
            <p key={c.href} className="credit">
              Apple: “<a href={c.href} target="_blank" rel="noreferrer">{c.title}</a>” by{" "}
              <a href={c.authorHref} target="_blank" rel="noreferrer">{c.author}</a>,{" "}
              <a href={c.licenseHref} target="_blank" rel="noreferrer">{c.license}</a>, {c.note}.
            </p>
          ))}
          <button
            className="round pause"
            onClick={() => setPaused(!still)}
            aria-label={still ? "Resume the village" : "Pause the village"}
            title={still ? "Resume the village" : "Pause the village"}
          >
            <svg viewBox="0 0 20 20" aria-hidden>
              {still ? (
                <path d="M6.5 4.2v11.6L16 10z" strokeWidth="2" strokeLinejoin="round" stroke="currentColor" />
              ) : (
                <>
                  <rect x="4.5" y="3.5" width="4" height="13" rx="1.6" />
                  <rect x="11.5" y="3.5" width="4" height="13" rx="1.6" />
                </>
              )}
            </svg>
          </button>
        </footer>
      </div>

      {/* the glow from the doorway grows into this, and the page sits on it */}
      <div ref={veilRef} className={`veil ${direct ? "is-solid" : ""}`} />
      {shown && (
        <SectionPage
          key={shown}
          id={shown}
          study={study}
          open={pageOpen}
          still={still}
          hasResume={hasResume}
          onBack={goHome}
          onOpenStudy={openStudy}
          onCloseStudy={closeStudy}
          onOpenProjects={() => visit("projects", depth())}
        />
      )}
    </div>
  );
}
