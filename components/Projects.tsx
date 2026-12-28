"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { creativeWork, projects, type CaseStudy, type Demo, type Project, type Shot } from "@/content/site";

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

export const Arrow = () => (
  <svg className="out" viewBox="0 0 24 24" aria-hidden>
    <path d="M6 18 18 6M8.500 6H18v9.500" />
  </svg>
);

function Code({ project: p }: { project: Project }) {
  if (!p.code) return null;
  return (
    <a className="btn btn-code" href={p.code} target="_blank" rel="noreferrer" aria-label={`${p.title}: code on GitHub`}>
      GitHub <Arrow />
    </a>
  );
}

export function Live({ project: p, className = "btn btn-code" }: { project: Project; className?: string }) {
  if (!p.live) return null;
  return (
    <a className={className} href={p.live} target="_blank" rel="noreferrer" aria-label={`${p.title}: open the live app`}>
      Live app <Arrow />
    </a>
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

function Cover({ project: p }: { project: Project }) {
  if (!p.image) return null;
  return (
    <div className="project-cover">
      <img className={p.imageNight && "by-day"} src={p.image} alt={p.imageAlt ?? ""} width={1200} height={620} loading="lazy" />
      {p.imageNight && (
        <img className="by-night" src={p.imageNight} alt={p.imageAlt ?? ""} width={1200} height={620} loading="lazy" />
      )}
    </div>
  );
}

/** Below the big project sections on the village's Projects page. */
export function MoreProjects({ onVillage }: { onVillage: () => void }) {
  return (
    <>
      <h2 className="more-title">More to explore</h2>
      <div className="more">
        {projects
          .filter((p) => !p.study)
          .map((p) => (
            <article key={p.slug} className="project is-wide">
              <Cover project={p} />
              <div className="project-text">
                <h3 className="project-title">{p.title}</h3>
                <p className="meta">{p.meta.join(" · ")}</p>
                <p>{p.blurb}</p>
                <Tags list={p.tags} label="Made with" />
                <div className="project-links">
                  <button className="text-link" onClick={onVillage}>
                    Explore village <Arrow />
                  </button>
                </div>
              </div>
            </article>
          ))}
        <article className="project is-wide">
          <div className="project-cover is-art">
            <img src={creativeWork.image} alt={creativeWork.imageAlt} width={720} height={540} loading="lazy" />
          </div>
          <div className="project-text">
            <h3 className="project-title">{creativeWork.title}</h3>
            <p className="meta">{creativeWork.meta}</p>
            <p>{creativeWork.text}</p>
            {creativeWork.shop && (
              <div className="project-links">
                <a className="text-link" href={creativeWork.shop} target="_blank" rel="noreferrer">
                  Visit the shop <Arrow />
                </a>
              </div>
            )}
          </div>
        </article>
      </div>
    </>
  );
}

/** Back to the list: a step up in the village's room, or a link in the classic portfolio. */
export function AllProjects({ className, onClose }: { className: string; onClose?: () => void }) {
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
            loading={first ? "eager" : "lazy"} style={{ aspectRatio: Math.max(1.6, shot.width / shot.height) }}
          />
        </Frame>
      </button>
      <figcaption>{shot.caption}</figcaption>
    </figure>
  );
}

/** Plays by itself like a GIF, but can be paused, and stays still for anyone who prefers that. */
function Clip({ demo, still }: { demo: Demo; still?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
    else ref.current?.play().catch(() => {}); // blocked by the browser: the button still works
  }, [still]);
  return (
    <figure className="shot demo" style={{ "--clip": `${demo.width}px` } as CSSProperties}>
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
          aria-label={playing ? `Pause: ${demo.caption}` : `Play: ${demo.caption}`}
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

/** `classic` is the version for the classic portfolio, which also links to live apps. */
export function CaseStudyPage({
  slug,
  still,
  classic,
  onClose,
}: {
  slug: string;
  still?: boolean;
  classic?: boolean;
  onClose?: () => void;
}) {
  const project = projects.find((p) => p.slug === slug)!;
  const s: CaseStudy = project.study!;
  const shots = s.shots ?? [];
  const demos = s.demos ?? [];
  const [open, setOpen] = useState<number | null>(null);

  return (
    <article className="view study">
      {!onClose && <AllProjects className="up" />}
      <header className="study-head">
        <div>
          <h1 id="room-title">
            {project.title}
            <span className="dot">.</span>
          </h1>
          {s.overview.map((p) => (
            <p key={p} className="lead">
              {p}
            </p>
          ))}
          {s.credit && <p className="credit-note">{s.credit}</p>}
          {(project.code || (classic && project.live)) && (
            <div className="actions">
              {classic && <Live project={project} className="btn btn-main" />}
              <Code project={project} />
            </div>
          )}
        </div>
        <dl className={`facts tint-${project.tint}`}>
          {s.facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {demos[0] && <Clip demo={demos[0]} still={still} />}
      {!demos[0] && shots[0] && <ShotButton shot={shots[0]} first onOpen={() => setOpen(0)} />}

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
              {f.demo !== undefined ? (
                <Clip demo={demos[f.demo]} still={still} />
              ) : (
                <ShotButton shot={shots[f.shot]} onOpen={() => setOpen(f.shot)} />
              )}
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
              <h2>{s.pipeline ? "Architecture" : "How it’s built"}</h2>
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
              <h2>What’s next</h2>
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
        <AllProjects className="btn btn-main" onClose={onClose} />
        <Code project={project} />
      </div>

      {open !== null && <Viewer shots={shots} index={open} onMove={setOpen} onClose={() => setOpen(null)} />}
    </article>
  );
}
