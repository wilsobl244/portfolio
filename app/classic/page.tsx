import type { Metadata } from "next";
import { HeroArt } from "@/components/classic/HeroArt";
import { Reveal } from "@/components/classic/Reveal";
import { StudyLink, StudySheet } from "@/components/classic/Study";
import { Go } from "@/components/Go";
import { Facts, Hello, Portrait, Pursuits, Swash } from "@/components/Profile";
import { Showcases } from "@/components/Showcases";
import { VillageLink } from "@/components/VillageLink";
import { about, classic, projects, site } from "@/content/site";
import { hasResume } from "@/content/resume";

export const metadata: Metadata = {
  title: `${site.name} · Full-stack developer`,
  description: about.summary,
};

export default function Classic() {
  const resume = hasResume();
  return (
    <>
      <section className="hero-band" data-nav="">
        <div className="sky" aria-hidden>
          <i /><i /><i /><i /><i /><i /><i /><i /><i />
          <svg viewBox="0 0 24 24">
            <path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z" />
          </svg>
        </div>
        <div className="classic-inner">
          <div className="hero-words">
            <p className="status">{classic.status}</p>
            <h1>
              <span className="no-break">
                Thinking in systems.
                <svg className="sparkle" viewBox="0 0 24 24" aria-hidden>
                  <path d="M12 1c.8 7 3.500 10 11 11-7.500 1-10.200 4-11 11-.8-7-3.500-10-11-11 7.500-1 10.200-4 11-11Z" />
                </svg>
              </span>
              <br />
              <em>Dreaming in <span className="no-break">color.<Swash /></span></em>
            </h1>
            <p className="hero-intro">{classic.intro}</p>
            <div className="hero-links">
              <a className="cta-btn" href="#projects">
                <span>Explore my work</span> <Go />
              </a>
              {resume ? (
                <a className="line-link" href="/resume.pdf" target="_blank" rel="noreferrer">
                  View résumé
                </a>
              ) : (
                <a className="line-link" href="#contact">
                  Get in touch
                </a>
              )}
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <section className="about-band" id="about" data-nav="about">
        <div className="classic-inner">
          <div className="about-photo" data-reveal="picture">
            <Portrait />
          </div>
          <div className="about-words" data-reveal-group>
            <h2>
              An engineer’s mind.
              <br />
              An artist’s <em>heart</em>.
            </h2>
            <p className="about-lead">{classic.heart}</p>
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <Facts />

      <section id="projects" data-nav="projects" aria-labelledby="projects-title">
        <div className="classic-inner projects-title" data-reveal-group>
          <h2 id="projects-title">Featured projects</h2>
          <p>A client’s storefront, a workout planner and a desktop app.</p>
        </div>
        <Showcases
          live
          headings={["h3", "h4"]}
          study={(p) => (
            <StudyLink slug={p.slug} title={p.title} className="cta-btn">
              <span>View case study</span> <Go />
            </StudyLink>
          )}
        />
      </section>

      <Pursuits village={(text) => <VillageLink className="line-link">{text}</VillageLink>} />

      <Hello resume={resume} />

      <StudySheet slugs={projects.filter((p) => p.study).map((p) => p.slug)} />
      <Reveal />
    </>
  );
}
