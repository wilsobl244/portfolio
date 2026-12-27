"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { creativeWork, projects, type CaseStudy, type Project, type Shot } from "@/content/site";
import { VillageLink } from "./VillageLink";

export function Tags({ list, label }: { list: string[]; label: string }) {
  if (!list.length) return null;
  return (
    <ul className="tags" aria-label={label}>
      {list.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

function Links({ project: p, brief, children }: { project: Project; brief?: boolean; children?: ReactNode }) {
  if (!children && !p.live && !p.code) return null;
  return (
    <>
      <div className="actions">
        {children}
        {p.live && (
          <a
            className={`btn ${children ? "" : "btn-main"}`}
            href={p.live}
            target="_blank"
            rel="noreferrer"
            aria-label={`${p.title}: live site`}
          >
            Live site
          </a>
        )}
        {p.code && !brief && (
          <a className="btn" href={p.code} target="_blank" rel="noreferrer" aria-label={`${p.title}: source code`}>
            Source code
          </a>
        )}
      </div>
      {p.live && p.liveNote && <p className="fine">{p.liveNote}</p>}
    </>
  );
}

/* ---------- the list ---------- */

/** A simple browser window around a screenshot. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="frame">
      <div className="frame-bar" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      {children}
    </div>
  );
}

/* Pictures are already small and sized for their place, so plain <img> is fine. */
/* eslint-disable @next/next/no-img-element */

function Cover({ project: p, framed }: { project: Project; framed: boolean }) {
  if (!p.image) return null;
  const picture = (
    <>
      <img className={p.imageNight && "by-day"} src={p.image} alt={p.imageAlt ?? ""} width={1200} height={framed ? 621 : 750} loading="lazy" />
      {p.imageNight && (
        <img className="by-night" src={p.imageNight} alt={p.imageAlt ?? ""} width={1200} height={750} loading="lazy" />
      )}
    </>
  );
  return framed ? <Frame>{picture}</Frame> : picture;
}

/**
 * All projects as cards, the first one large. In the village the cards open
 * inside the same room; in the classic portfolio they are ordinary links.
 */
export function ProjectCards({
  onOpen,
  onVillage,
}: {
  onOpen?: (slug: string) => void;
  onVillage?: () => void;
}) {
  const Title = onOpen ? "h2" : "h3";
  return (
    <div className="projects">
      {projects.map((p, i) => {
        const button = `btn ${i === 0 ? "btn-main" : ""}`;
        const label = `${p.title}: view case study`;
        const text = (
          <>
            View case study <span aria-hidden>→</span>
          </>
        );
        return (
          <article key={p.slug} className={`card project ${i === 0 ? "is-featured" : ""}`}>
            <div className="project-cover">
              <Cover project={p} framed={i === 0} />
            </div>
            <div className="project-text">
              <Title className="project-title">{p.title}</Title>
              <p className="meta">{p.meta.join(" · ")}</p>
              <p>{p.blurb}</p>
              <Tags list={p.tags} label="Made with" />
              <Links project={p} brief={!!p.study}>
                {p.study &&
                  (onOpen ? (
                    <a
                      className={button}
                      href={`#projects/${p.slug}`}
                      data-study={p.slug}
                      aria-label={label}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
                        e.preventDefault();
                        onOpen(p.slug);
                      }}
                    >
                      {text}
                    </a>
                  ) : (
                    <Link className={button} href={`/classic/projects/${p.slug}`} aria-label={label}>
                      {text}
                    </Link>
                  ))}
                {p.slug === "village" &&
                  (onVillage ? (
                    <button className="btn" onClick={onVillage}>
                      Explore the village
                    </button>
                  ) : (
                    <VillageLink className="btn">
                      Visit the village
                    </VillageLink>
                  ))}
              </Links>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function CreativeWork() {
  const w = creativeWork;
  return (
    <section className="block" id="creative">
      <h2>Creative work</h2>
      <div className="card creative">
        <img src={w.image} alt={w.imageAlt} width={720} height={540} loading="lazy" />
        <div>
          <h3>{w.title}</h3>
          <p>{w.text}</p>
          {w.shop && (
            <div className="actions">
              <a className="btn" href={w.shop} target="_blank" rel="noreferrer">
                Visit the shop
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Back to the list: a step up in the village's room, or a link in the classic portfolio. */
function AllProjects({ className, onClose }: { className: string; onClose?: () => void }) {
  const text = (
    <>
      <span aria-hidden>←</span> All projects
    </>
  );
  return onClose ? (
    <button className={className} onClick={onClose}>
      {text}
    </button>
  ) : (
    <Link className={className} href="/classic#projects">
      {text}
    </Link>
  );
}

/* ---------- a case study ---------- */

function ShotButton({ shot, first, onOpen }: { shot: Shot; first?: boolean; onOpen: () => void }) {
  return (
    <figure className="shot">
      <button onClick={onOpen} aria-label={`Enlarge picture: ${shot.caption}`}>
        <Frame>
          <img
            src={first ? (shot.large ?? shot.src) : shot.src}
            alt={shot.alt}
            width={shot.width}
            height={shot.height}
            loading={first ? "eager" : "lazy"}
          />
        </Frame>
      </button>
      <figcaption>{shot.caption}</figcaption>
    </figure>
  );
}

/** Plays by itself like a GIF, but can be paused, and stays still for anyone who prefers that. */
function Demo({ demo, still }: { demo: NonNullable<CaseStudy["demo"]>; still?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
    else ref.current?.play().catch(() => {}); // blocked by the browser: the button still works
  }, [still]);
  return (
    <figure className="shot demo">
      <Frame>
        <video
          ref={ref}
          src={demo.src}
          poster={demo.poster}
          width={demo.width}
          height={demo.height}
          aria-label={demo.alt}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        <button
          className="round"
          onClick={() => (playing ? ref.current?.pause() : ref.current?.play().catch(() => {}))}
          aria-label={playing ? "Pause the demo" : "Play the demo"}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d={playing ? "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" : "M8 5l11 7-11 7z"} fill="currentColor" />
          </svg>
        </button>
      </Frame>
      <figcaption>{demo.caption}</figcaption>
    </figure>
  );
}

/** One picture at a time, over the page. Escape and focus are handled by <dialog>. */
function Viewer({ shots, index, onMove, onClose }: { shots: Shot[]; index: number; onMove: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  const shot = shots[index];
  const go = (by: number) => onMove((index + by + shots.length) % shots.length);
  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={shot.caption}
      onClose={onClose}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("img, button, p")) ref.current?.close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <button className="btn viewer-close" onClick={() => ref.current?.close()}>
        Close
      </button>
      <img key={shot.src} src={shot.large ?? shot.src} alt={shot.alt} width={shot.width} height={shot.height} />
      <div className="viewer-bar">
        <button className="round" onClick={() => go(-1)} aria-label="Previous picture">
          ←
        </button>
        <p aria-live="polite">
          {shot.caption} <span>({index + 1} of {shots.length})</span>
        </p>
        <button className="round" onClick={() => go(1)} aria-label="Next picture">
          →
        </button>
      </div>
    </dialog>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="block">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const List = ({ items }: { items: string[] }) => (
  <ul className="ticks">
    {items.map((c) => (
      <li key={c}>{c}</li>
    ))}
  </ul>
);

export function CaseStudyPage({ slug, still, onClose }: { slug: string; still?: boolean; onClose?: () => void }) {
  const project = projects.find((p) => p.slug === slug)!;
  const s: CaseStudy = project.study!;
  const shots = s.shots ?? [];
  const [open, setOpen] = useState<number | null>(null);

  return (
    <article className="view study">
      <AllProjects className="up" onClose={onClose} />
      <h1 id="room-title">
        {project.title}
        <span className="dot">.</span>
      </h1>
      {s.overview.map((p) => (
        <p key={p} className="lead">
          {p}
        </p>
      ))}
      <Links project={project} />

      <dl className="facts">
        {s.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      {s.credit && <p className="credit-note">{s.credit}</p>}

      {s.demo && <Demo demo={s.demo} still={still} />}
      {!s.demo && shots[0] && <ShotButton shot={shots[0]} first onOpen={() => setOpen(0)} />}

      {s.problem && (
        <div className="pair block">
          {s.problem.map((p) => (
            <section key={p.title}>
              <h2>{p.title}</h2>
              <p>{p.text}</p>
            </section>
          ))}
          {s.constraints && (
            <section>
              <h2>Constraints</h2>
              <List items={s.constraints} />
            </section>
          )}
        </div>
      )}

      {s.process && (
        <Block title="How I built it">
          <p className="prose-width">{s.process}</p>
        </Block>
      )}

      {s.contributions && (
        <Block title="What I did">
          <div className="card">
            <List items={s.contributions} />
          </div>
        </Block>
      )}

      {s.features && (
        <Block title="Key features">
          {s.features.map((f) => (
            <div key={f.title} className="feature">
              <div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
              <ShotButton shot={shots[f.shot]} onOpen={() => setOpen(f.shot)} />
            </div>
          ))}
          {s.alsoIncludes && (
            <div className="also">
              <h3>Also included</h3>
              <Tags list={s.alsoIncludes} label="Also included" />
            </div>
          )}
        </Block>
      )}

      {s.decisions && (
        <Block title="Design decisions">
          <div className="decisions">
            {s.decisions.map((d) => (
              <div key={d.title} className="card">
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </div>
            ))}
          </div>
        </Block>
      )}

      {s.challenges && (
        <Block title="Challenges">
          <div className="challenges">
            {s.challenges.map((c) => (
              <div key={c.title} className="card">
                <h3>{c.title}</h3>
                <dl>
                  {c.steps.map((x) => (
                    <div key={x.label}>
                      <dt>{x.label}</dt>
                      <dd>{x.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </Block>
      )}

      {s.results && (
        <Block title="Results">
          <ul className="results">
            {s.results.map((r) => (
              <li key={r.value} className="card">
                <strong>{r.value}</strong> {r.text}
              </li>
            ))}
          </ul>
        </Block>
      )}

      {s.stack && (
        <Block title="Tech stack">
          <dl className="card stack">
            {s.stack.map((r) => (
              <div key={r.layer}>
                <dt>{r.layer}</dt>
                <dd>{r.tools}</dd>
              </div>
            ))}
          </dl>
        </Block>
      )}

      {(s.technical || s.next) && (
        <div className="pair block">
          {s.technical && (
            <section>
              <h2>{s.pipeline ? "Architecture" : "How it's built"}</h2>
              {s.pipeline && (
                <ol className="pipeline">
                  {s.pipeline.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
              )}
              {s.technical.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </section>
          )}
          {s.next && (
            <section>
              <h2>What&apos;s next</h2>
              <List items={s.next} />
            </section>
          )}
        </div>
      )}

      {shots.length > 1 && (
        <Block title="All screens">
          <div className="gallery">
            {shots.map((shot, i) => (
              <button key={shot.src} onClick={() => setOpen(i)} aria-label={`Enlarge picture: ${shot.caption}`}>
                <img src={shot.src} alt="" width={shot.width} height={shot.height} loading="lazy" />
              </button>
            ))}
          </div>
        </Block>
      )}

      {s.note && <p className="fine note">{s.note}</p>}
      <div className="study-end">
        <Links project={project}>
          <AllProjects className="btn btn-main" onClose={onClose} />
        </Links>
      </div>

      {open !== null && <Viewer shots={shots} index={open} onMove={setOpen} onClose={() => setOpen(null)} />}
    </article>
  );
}
