"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { about, projectsIntro, projectsTitle, sections, site, type Section } from "@/content/site";
import { Reveal } from "./classic/Reveal";
import { Go } from "./Go";
import { Facts, Hello, Portrait, Pursuits, Swash } from "./Profile";
import { AllProjects, Arrow, CaseStudyPage, MoreProjects } from "./Projects";
import { Showcases } from "./Showcases";
import { ThemeButton } from "./ThemeButton";
import "@/app/classic/classic.css";

/** The room behind a front door: a full-screen page for one section, built like the classic
    portfolio but in the colours of its own cottage (see .room-about and friends in globals.css). */
export function SectionPage({
  id,
  study,
  open,
  still,
  hasResume,
  onBack,
  onOpenStudy,
  onCloseStudy,
  onGo,
}: {
  id: Section["id"];
  /** The project whose case study is open, in the projects room. */
  study: string | null;
  /** False while it fades out. */
  open: boolean;
  still: boolean;
  hasResume: boolean;
  onBack: () => void;
  onOpenStudy: (slug: string) => void;
  onCloseStudy: () => void;
  /** Straight to another page, without passing the village. */
  onGo: (id: Section["id"]) => void;
}) {
  const next = sections[(sections.findIndex((s) => s.id === id) + 1) % sections.length];
  const ref = useRef<HTMLElement>(null);
  const lastStudy = useRef<string | null>(null);
  const shownStudy = id === "projects" ? study : null;

  useEffect(() => {
    if (!open || !ref.current) return;
    // back in the list: return to the project that was opened
    const from = !shownStudy && lastStudy.current;
    const card = from && ref.current.querySelector<HTMLElement>(`[data-study="${from}"]`);
    lastStudy.current = shownStudy;
    if (card) {
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "center" });
    } else {
      ref.current.scrollTop = 0;
      ref.current.focus({ preventScroll: true });
    }
  }, [open, shownStudy]);

  const kicker = <p className="kicker">{sections.find((s) => s.id === id)!.cottage}</p>;

  return (
    <main
      ref={ref}
      className={`room room-${id} ${open ? "" : "is-leaving"} ${still ? "is-still" : ""}`}
      tabIndex={-1}
      inert={!open}
      aria-labelledby="room-title"
    >
      <div className="scallops" aria-hidden />
      <header className="classic-bar">
        <div className="classic-inner">
          <p className="wordmark">
            {site.wordmark}
            <span className="dot">.</span>
          </p>
          <nav aria-label="Pages">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                aria-current={s.id === id ? "page" : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
                  e.preventDefault();
                  if (s.id !== id) onGo(s.id);
                  else if (shownStudy) onCloseStudy();
                }}
              >
                {s.menu}
              </a>
            ))}
            {hasResume && (
              <a href="/resume.pdf" target="_blank" rel="noreferrer">
                Résumé
              </a>
            )}
          </nav>
          <div className="classic-tools">
            <ThemeButton still={still} />
            <button className="to-village back" onClick={onBack}>
              <span aria-hidden>←</span> Back to village
            </button>
          </div>
        </div>
      </header>

      <div className="room-content">
        {shownStudy ? (
          <div className="classic-inner study-page">
            <AllProjects className="up" onClose={onCloseStudy} />
            <CaseStudyPage key={shownStudy} slug={shownStudy} still={still} onClose={onCloseStudy} />
          </div>
        ) : (
          <>
            {id === "about" && <About kicker={kicker} hasResume={hasResume} onOpenProjects={() => onGo("projects")} onBack={onBack} />}
            {id === "projects" && (
              <>
                <header className="door-band">
                  <div className="classic-inner projects-head">
                    <div data-reveal-group>
                      {kicker}
                      <h1 id="room-title">
                        {projectsTitle[0]}{" "}
                        <span className="no-break">
                          <em>
                            {projectsTitle[1]}
                            <Swash />
                          </em>
                          .
                        </span>
                      </h1>
                      <p>{projectsIntro}</p>
                    </div>
                    <BandClouds />
                  </div>
                </header>
                <Showcases
                  headings={["h2", "h3"]}
                  study={(p) => (
                    <a
                      className="cta-btn"
                      href={`#projects/${p.slug}`}
                      data-study={p.slug}
                      aria-label={`${p.title}: view case study`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
                        e.preventDefault();
                        onOpenStudy(p.slug);
                      }}
                    >
                      <span>View case study</span> <Go />
                    </a>
                  )}
                />
                <div className="classic-inner projects-list" data-reveal-group>
                  <MoreProjects onVillage={onBack} />
                </div>
              </>
            )}
            {id === "contact" && <Hello resume={hasResume} kicker={kicker} />}
            <Reveal />
          </>
        )}
      </div>

      <footer className="classic-foot">
        <div className="classic-inner">
          <p className="wordmark">
            {site.wordmark}
            <span className="dot">.</span>
          </p>
          <p>{site.tagline.join(" ")}</p>
          <button className="foot-next" onClick={() => onGo(next.id)}>
            Next: {next.title} <Go />
          </button>
        </div>
      </footer>
    </main>
  );
}

function BandClouds() {
  return (
    <svg className="band-clouds" viewBox="0 0 450 125" aria-hidden>
      <path
        fill="currentColor"
        d="M116 125c0-28 22-46 50-42 4-22 28-36 54-30C232 20 258 0 288 0s58 18 68 48c26-8 50 4 56 27 22 2 36 22 38 50z"
      />
      <path fill="currentColor" d="M0 125c10-20 28-27 44-23 6-20 28-32 50-30s38 14 44 28c20-6 44 4 54 25z" />
    </svg>
  );
}

function About({
  kicker,
  hasResume,
  onOpenProjects,
  onBack,
}: {
  kicker: ReactNode;
  hasResume: boolean;
  onOpenProjects: () => void;
  onBack: () => void;
}) {
  return (
    <>
      <header className="about-band door-band">
        <div className="classic-inner">
          <div className="about-photo" data-reveal="picture">
            <Portrait />
            {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
            <img className="me-gubby" src="/village-gubby.webp" alt="" width={255} height={440} />
          </div>
          <div className="about-words" data-reveal-group>
            {kicker}
            <h1 id="room-title">
              Hi, I’m{" "}
              <span className="no-break">
                <em>
                  {site.name.split(" ")[0]}
                  <Swash />
                </em>
                !
              </span>
            </h1>
            <p className="about-lead">{about.title}</p>
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="showcase-links">
              <button className="cta-btn" onClick={onOpenProjects}>
                <span>See my projects</span> <Go />
              </button>
              {hasResume && (
                <a className="line-link" href="/resume.pdf" target="_blank" rel="noreferrer">
                  View résumé <Arrow />
                </a>
              )}
            </div>
          </div>
        </div>
      </header>
      <Facts />
      <Pursuits
        village={(text) => (
          <button className="line-link" onClick={onBack}>
            {text}
          </button>
        )}
      />
    </>
  );
}
