"use client";

/* Facts about me, shared by the village's pages and the classic portfolio. */

import { useEffect, useState } from "react";
import { about, contact } from "@/content/site";
import { Tags } from "./Projects";

export function Resume() {
  return (
    <a className="btn btn-main" href="/resume.pdf" target="_blank" rel="noreferrer">
      View my resume <span aria-hidden>→</span>
    </a>
  );
}

export function Skills() {
  if (!about.skills.length) return null;
  return (
    <section className="block" id="skills">
      <h2>Skills</h2>
      <div className="card skills">
        {about.skills.map((s) => (
          <div key={s.group}>
            <h3>{s.group}</h3>
            <Tags list={s.items} label={s.group} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Education() {
  const { education } = about;
  if (!education.school) return null;
  return (
    <section className="block" id="education">
      <h2>Education</h2>
      <div className="card education">
        <div>
          <h3>{education.degree}</h3>
          <p>{education.school}</p>
          <p>{education.when}</p>
        </div>
        {education.courses.length > 0 && (
          <div>
            <h3>Relevant coursework</h3>
            <ul className="ticks">
              {education.courses.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function Awards() {
  if (!about.awards.length) return null;
  return (
    <section className="block" id="awards">
      <h2>Awards</h2>
      <ul className="card awards">
        {about.awards.map((a) => (
          <li key={a.title}>
            <span className="star" aria-hidden>
              ★
            </span>
            <div>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Portrait() {
  const { src, alt, width, height } = about.photo;
  // eslint-disable-next-line @next/next/no-img-element -- already small
  return <img className="portrait" src={src} alt={alt} width={width} height={height} />;
}

const ICONS = {
  brush: "M20.5 3.5c-1-1-2.600-.8-3.600.2L9.500 11.500l3 3 7.800-7.400c1-1 1.200-2.600.2-3.600ZM8 13c-2 0-3.300 1.400-3.500 3.200-.1 1.500-.8 2.500-2 3 2.500 1.600 8.300 1.500 8.500-2.700C11 14.500 9.700 13 8 13Z",
  cube: "M12 2.500 20.500 7v10L12 21.500 3.500 17V7L12 2.500ZM3.500 7 12 11.500 20.500 7M12 11.500v10",
  waves: "M2 7.500c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2M2 12.500c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2M2 17.500c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2",
};

export function BeyondCode() {
  if (!about.beyondCode.length) return null;
  return (
    <section className="block">
      <h2>Beyond the code</h2>
      <ul className="beyond">
        {about.beyondCode.map((b) => (
          <li key={b.title} className="card">
            <div className="beyond-top" aria-hidden>
              {b.image && (
                // eslint-disable-next-line @next/next/no-img-element -- already small
                <img src={b.image} alt="" width={720} height={540} loading="lazy" />
              )}
              {b.icon && (
                <svg viewBox="0 0 24 24">
                  <path d={ICONS[b.icon]} />
                </svg>
              )}
            </div>
            <h3>{b.title}</h3>
            <p>{b.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      className="btn"
      onClick={() => navigator.clipboard.writeText(contact.email).then(() => setCopied(true), () => {})}
    >
      <span aria-live="polite">{copied ? "Copied!" : "Copy email"}</span>
    </button>
  );
}

const shortLink = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Every way to reach me that has been filled in. */
export const contactLinks = [
  { label: "Email", href: contact.email && `mailto:${contact.email}`, text: contact.email },
  { label: "GitHub", href: contact.github, text: shortLink(contact.github) },
  { label: "LinkedIn", href: contact.linkedin, text: shortLink(contact.linkedin) },
].filter((l) => l.href);

export function ContactCards({ hasResume }: { hasResume: boolean }) {
  return (
    <>
      <div className="links">
        {contactLinks.map((l) => (
          <a
            key={l.label}
            href={l.href}
            className="card card-link"
            {...(l.label !== "Email" && { target: "_blank", rel: "noreferrer" })}
          >
            <span>
              <strong>{l.label}</strong>
              {l.text}
            </span>
            <span className="go" aria-hidden>
              →
            </span>
          </a>
        ))}
      </div>
      {(contact.email || hasResume) && (
        <div className="actions">
          {contact.email && <CopyEmail />}
          {hasResume && <Resume />}
        </div>
      )}
    </>
  );
}

export function OpenTo() {
  if (!contact.availability && !contact.location) return null;
  return (
    <div className="card open-to">
      {contact.availability && (
        <div>
          <h2>What I&apos;m looking for</h2>
          <p>{contact.availability}</p>
        </div>
      )}
      {contact.location && (
        <div>
          <h2>Where I am</h2>
          <p>{contact.location}</p>
        </div>
      )}
    </div>
  );
}
