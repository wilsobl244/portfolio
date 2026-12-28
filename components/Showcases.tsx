import type { ReactNode } from "react";
import { classic, projects, type Project, type Showcase } from "@/content/site";
import { GitHub } from "./Profile";
import { Live, Tags } from "./Projects";

function Picture({ picture, className }: { picture: Showcase["main"]; className: string }) {
  return (
    <div className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized for its place */}
      <img src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} loading="lazy" />
    </div>
  );
}

/** The big project sections, one after the other: in the classic portfolio and behind the
    village's Projects door. `study` draws the button that opens a project's case study. */
export function Showcases({
  study,
  live,
  headings: [Title, Small],
}: {
  study: (project: Project) => ReactNode;
  /** Also link to live apps. */
  live?: boolean;
  /** Heading levels, so they follow on from the title above. */
  headings: ["h2", "h3"] | ["h3", "h4"];
}) {
  return classic.showcases.map((item) => {
    const project = projects.find((p) => p.slug === item.slug)!;
    return (
      <article key={item.slug} className={`showcase is-${item.look}`}>
        <div className="classic-inner">
          <div className="showcase-top">
            <div className="showcase-text" data-reveal-group>
              <p className="kicker">{item.kicker}</p>
              <Title>{project.title}</Title>
              <p className="showcase-about">{item.text}</p>
              <Tags list={item.tags} label="Made with" />
              <div className="showcase-links">
                {study(project)}
                {live && <Live project={project} className="line-link" />}
                {project.code && (
                  <a className="line-link" href={project.code} target="_blank" rel="noreferrer" aria-label={`${project.title}: code on GitHub`}>
                    <GitHub /> GitHub
                  </a>
                )}
              </div>
            </div>
            <div className={`stage ${item.second ? "has-second" : ""}`} data-reveal="picture">
              <Picture picture={item.main} className="stage-main" />
              {item.second && <Picture picture={item.second} className="stage-second" />}
            </div>
          </div>
          <div className="showcase-columns" data-reveal-group>
            {item.columns.map((c) => (
              <div key={c.title}>
                <Small>{c.title}</Small>
                <ul>
                  {c.items.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </article>
    );
  });
}
