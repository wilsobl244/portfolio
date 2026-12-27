import Link from "next/link";
import { ThemeButton } from "@/components/ThemeButton";
import { VillageLink } from "@/components/VillageLink";
import { site } from "@/content/site";

/* The classic portfolio: the same facts as the village on ordinary, fast pages.
   Links to the village use VillageLink, so nothing
   3D is ever fetched here. */
export default function ClassicLayout({ children }: LayoutProps<"/classic">) {
  return (
    <div className="classic">
      <header className="classic-bar">
        <div className="classic-inner">
          <Link className="wordmark" href="/classic" aria-label={`${site.name}, start of the page`}>
            {site.wordmark}
            <span className="dot">.</span>
          </Link>
          <nav aria-label="Sections">
            <Link href="/classic#projects">Projects</Link>
            <Link href="/classic#skills">Skills</Link>
            <Link href="/classic#education">Education</Link>
            <Link href="/classic#contact">Contact</Link>
          </nav>
          <div className="classic-tools">
            <VillageLink className="btn">
              Visit the village
            </VillageLink>
            <ThemeButton still />
          </div>
        </div>
      </header>
      <main className="classic-inner">{children}</main>
      <footer className="classic-foot">
        <div className="classic-inner">
          <p>
            {site.name}. {site.tagline.join(" ")}
          </p>
          <VillageLink>Visit the 3D village</VillageLink>
        </div>
      </footer>
    </div>
  );
}
