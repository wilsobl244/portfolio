/* The parts of my portfolio that the classic page and the pages behind the village's doors share. */

import type { ReactNode } from "react";
import { about, classic, contact } from "@/content/site";
import { CopyEmail, HelloDuck } from "./classic/Bits";
import { ContactForm } from "./ContactForm";
import { Arrow } from "./Projects";


export const Swash = () => (
  <svg className="swash" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden>
    <path d="M3 10C45 3 120 2 197 6" />
  </svg>
);

export const GitHub = () => (
  <svg className="github" viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2a10 10 0 0 0-3.200 19.500c.5.1.7-.2.7-.5v-1.700c-2.800.6-3.400-1.300-3.400-1.300-.5-1.200-1.100-1.500-1.100-1.500-.9-.6.1-.6.1-.6 1 .1 1.500 1 1.500 1 .9 1.500 2.300 1.100 2.900.8.1-.6.3-1.100.6-1.300-2.200-.3-4.600-1.100-4.600-5 0-1.100.4-2 1-2.700-.1-.2-.4-1.300.1-2.600 0 0 .8-.3 2.800 1a9.600 9.600 0 0 1 5 0c1.900-1.300 2.800-1 2.800-1 .5 1.300.2 2.400.1 2.600.6.7 1 1.600 1 2.700 0 3.900-2.300 4.700-4.600 5 .4.3.7.9.7 1.900V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
  </svg>
);

export function Portrait() {
  const { src, alt, width, height } = about.photo;
  // eslint-disable-next-line @next/next/no-img-element -- already small
  return <img className="portrait" src={src} alt={alt} width={width} height={height} />;
}

/* These are drawn in pale colours for a dark page, so light mode deepens them. */
const LINE_ICONS = new Set(["react", "rest-api", "agile-scrum", ...about.skills.at(-1)!.items.map((i) => i.icon)]);
const WHITE_ICONS = new Set(["github", "render", "express", "threejs"]);

/** My skills, one card for each group. */
export function SkillCards({ reveal }: { reveal?: boolean }) {
  return (
    <div className="skill-cards" data-reveal-group={reveal ? "" : undefined}>
      {about.skills.map((s) => (
        <div key={s.group} className="skill-card">
          <h3>{s.group}</h3>
          <ul className="skill-list" aria-label={s.group}>
            {s.items.map((i) => (
              <li key={i.name}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
                <img className={LINE_ICONS.has(i.icon) ? "is-line" : WHITE_ICONS.has(i.icon) ? "is-white" : undefined} src={`/icons/${i.icon}.webp`} alt="" width={96} height={96} loading="lazy" />
                <span>{i.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Each award, with its photo or a link to read more if there is one. */
export function AwardList({ className }: { className: string }) {
  return (
    <ul className={className}>
      {about.awards.map((a) => (
        <li key={a.title}>
          {a.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- already small
            <img className="award-photo" src={a.photo.src} alt={a.photo.alt} width={a.photo.width} height={a.photo.height} loading="lazy" />
          )}
          <div>
            <h3>{a.title}</h3>
            <p>{a.text}</p>
            {a.link && (
              <a className="award-link" href={a.link.href} target="_blank" rel="noreferrer">
                {a.link.label} <Arrow />
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Education, awards and skills. */
export function Facts() {
  const { education } = about;
  return (
    <section className="facts-band" id="education" data-nav="about">
      <div className="classic-inner">
        <div className="learned" data-reveal-group>
          <h2>Education</h2>
          <h3>{education.school}</h3>
          <p>{education.degree}</p>
          <p className="quiet">{education.when}</p>
          <h3 className="learned-courses">Relevant coursework</h3>
          <ul>
            {education.courses.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <h3 className="learned-courses">{education.highSchool.name}</h3>
          <p>{education.highSchool.text}</p>
        </div>
        <div data-reveal-group>
          <h2>Scholarships</h2>
          <AwardList className="award-rows" />
        </div>
        <div id="skills">
          <h2 data-reveal>Technical skills</h2>
          <SkillCards reveal />
        </div>
      </div>
    </section>
  );
}

/** `village` makes the link to the 3D village, which works differently inside it. */
export function Pursuits({ village }: { village: (text: ReactNode) => ReactNode }) {
  return (
    <section className="pursuits" id="beyond" data-nav="">
      <div className="classic-inner">
        <div className="pursuits-title" data-reveal-group>
          <p className="kicker is-sage">Beyond the code</p>
          <h2>
            Other creative{" "}
            <span className="no-break">
              pursuits.
              <Swash />
            </span>
          </h2>
          <p>{classic.alsoMe}</p>
        </div>
        <ul data-reveal-group>
          {classic.pursuits.map((p) => (
            <li key={p.title}>
              <div className="pursuit-picture">
                {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
                <img src={p.image} alt={p.imageAlt} width={720} height={540} loading="lazy" />
              </div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              {p.link &&
                village(
                  <>
                    {p.link.label} <Arrow />
                  </>,
                )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** `kicker` turns it into a page of its own, with the main heading. */
export function Hello({ resume, kicker }: { resume: boolean; kicker?: ReactNode }) {
  const Heading = kicker ? "h1" : "h2";
  return (
    <section className="hello" id={kicker ? undefined : "contact"} data-nav="contact">
      <div className="classic-inner">
        <div data-reveal-group>
          {kicker}
          <Heading id={kicker ? "room-title" : undefined}>
            Let’s{" "}
            <span className="no-break">
              connect.
              <Swash />
            </span>
          </Heading>
          <p className="hello-text">{classic.contact}</p>
          <div className="hello-email">
            <a className="line-link" href={`mailto:${contact.email}`}>{contact.email}</a>
            <CopyEmail email={contact.email} />
          </div>
          <div className="hello-facts">
          <p className="status">{classic.available}</p>
          <ul>
            {classic.roles.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p>
            <a className="line-link" href={contact.github} target="_blank" rel="noreferrer">
              <GitHub /> {contact.github.replace("https://", "")}
            </a>
          </p>
          {contact.linkedin && (
            <p>
              <a className="line-link" href={contact.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <Arrow />
              </a>
            </p>
          )}
          {resume && (
            <p>
              <a className="line-link" href="/resume.pdf" target="_blank" rel="noreferrer">
                Résumé <Arrow />
              </a>
            </p>
          )}
          <p className="quiet">{contact.location}</p>
          </div>
        </div>
        <div className="hello-letter" data-reveal="picture">
          <HelloDuck />
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
