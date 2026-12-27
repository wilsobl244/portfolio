import type { Metadata } from "next";
import { Awards, ContactCards, Education, Portrait, Resume, Skills } from "@/components/Profile";
import { CreativeWork, ProjectCards } from "@/components/Projects";
import { about, contact, projectsIntro, site } from "@/content/site";
import { hasResume } from "@/content/resume";

export const metadata: Metadata = {
  title: `${site.name} · Portfolio`,
  description: about.summary,
};

export default function Classic() {
  const resume = hasResume();
  return (
    <div className="view">
      <header className="classic-hero">
        <Portrait />
        <h1>
          Hi, I’m {site.name}
          <span className="dot">.</span>
        </h1>
        <p className="brand">{site.tagline.join(" ")}</p>
        <p className="classic-focus">{site.focus}</p>
        <p className="classic-summary">{about.summary}</p>
        <div className="actions">
          <a className="btn btn-main" href="#projects">
            View my projects <span aria-hidden>→</span>
          </a>
          {resume && <Resume />}
          <a className="btn" href="#contact">
            Contact me
          </a>
        </div>
        <dl className="facts">
          <div>
            <dt>Location</dt>
            <dd>{contact.location}</dd>
          </div>
          <div>
            <dt>Education</dt>
            <dd>
              {about.education.degree}, {about.education.when}
            </dd>
          </div>
          <div>
            <dt>Looking for</dt>
            <dd>{contact.availability}</dd>
          </div>
        </dl>
      </header>

      <section className="block" id="projects">
        <h2>Projects</h2>
        <p className="section-intro">{projectsIntro}</p>
        <ProjectCards />
      </section>
      <CreativeWork />
      <Skills />
      <Education />
      <Awards />
      <section className="block" id="contact">
        <h2>Contact</h2>
        <p className="section-intro">{contact.message}</p>
        <ContactCards hasResume={resume} />
      </section>
    </div>
  );
}
