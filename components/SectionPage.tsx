"use client";

import { useEffect, useRef } from "react";
import { about, contact, emptyRoom, projectsIntro, sections, site, type Section } from "@/content/site";
import { Awards, BeyondCode, ContactCards, contactLinks, Education, OpenTo, Portrait, Resume, Skills } from "./Profile";
import { CaseStudyPage, CreativeWork, ProjectCards } from "./Projects";
import { ThemeButton } from "./ThemeButton";

/** The room behind a front door: a full-screen page for one section. */
export function SectionPage({
  id,
  study,
  open,
  still,
  hasResume,
  onBack,
  onOpenStudy,
  onCloseStudy,
  onOpenProjects,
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
  onOpenProjects: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const lastStudy = useRef<string | null>(null);
  const shownStudy = id === "projects" ? study : null;

  useEffect(() => {
    if (!open || !ref.current) return;
    // back in the list: return to the card that was opened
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

  return (
    <main
      ref={ref}
      className={`room room-${id} ${open ? "" : "is-leaving"} ${still ? "is-still" : ""}`}
      tabIndex={-1}
      inert={!open}
      aria-labelledby="room-title"
    >
      <div className="awning" aria-hidden />
      <div className="room-inner">
        <div className="room-bar">
          <button className="btn back" onClick={onBack}>
            <span aria-hidden>←</span> Back to village
          </button>
          <ThemeButton still={still} />
        </div>
        {shownStudy ? (
          <CaseStudyPage key={shownStudy} slug={shownStudy} still={still} onClose={onCloseStudy} />
        ) : (
          <div className="view">
            {id === "about" && <About hasResume={hasResume} onOpenProjects={onOpenProjects} />}
            {id === "projects" && (
              <>
                <Title id="projects" />
                <p className="lead">{projectsIntro}</p>
                <ProjectCards onOpen={onOpenStudy} onVillage={onBack} />
                <CreativeWork />
              </>
            )}
            {id === "contact" && <Contact hasResume={hasResume} onOpenProjects={onOpenProjects} />}
          </div>
        )}
      </div>
    </main>
  );
}

const titleOf = (id: Section["id"]) => sections.find((s) => s.id === id)!.title;

/** The duck from the pond, with a little speech bubble. */
function Duck() {
  return (
    <div className="friend" aria-hidden>
      <p>quack!</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
      <img src="/village-duck.webp" alt="" width={507} height={440} />
    </div>
  );
}

function Title({ id }: { id: Section["id"] }) {
  return (
    <h1 id="room-title">
      {titleOf(id)}
      <span className="dot">.</span>
    </h1>
  );
}

function Empty({ onOpenProjects }: { onOpenProjects: () => void }) {
  return (
    <div className="card empty">
      <p>{emptyRoom}</p>
      <button className="btn btn-main" onClick={onOpenProjects}>
        See my projects <span aria-hidden>→</span>
      </button>
    </div>
  );
}

function About({ hasResume, onOpenProjects }: { hasResume: boolean; onOpenProjects: () => void }) {
  return (
    <>
      <header className="intro">
        <div>
          <h1 id="room-title">{about.greeting}</h1>
          <p className="brand">{site.tagline.join(" ")}</p>
          <p className="lead">{about.title}</p>
          <div className="prose">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="actions">
            {hasResume && <Resume />}
            <button className={`btn ${hasResume ? "" : "btn-main"}`} onClick={onOpenProjects}>
              See my projects <span aria-hidden>→</span>
            </button>
          </div>
        </div>
        <div className="me">
          <Portrait />
          {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
          <img className="me-gubby" src="/village-gubby.webp" alt="" width={255} height={440} />
        </div>
      </header>
      <BeyondCode />
      <Skills />
      <Education />
      <Awards />
    </>
  );
}

function Contact({ hasResume, onOpenProjects }: { hasResume: boolean; onOpenProjects: () => void }) {
  if (!contactLinks.length && !hasResume) {
    return (
      <>
        <Title id="contact" />
        <Empty onOpenProjects={onOpenProjects} />
      </>
    );
  }
  return (
    <>
      <header className="intro">
        <div>
          <Title id="contact" />
          <p className="lead">{contact.message}</p>
          <ContactCards hasResume={hasResume} />
        </div>
        <Duck />
      </header>
      <OpenTo />
    </>
  );
}
