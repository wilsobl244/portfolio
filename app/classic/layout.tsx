import { Nav } from "@/components/classic/Nav";
import { site } from "@/content/site";
import "./classic.css";

/* The classic portfolio: one scrolling page, plus a page of its own for every case study.
   The village itself is never fetched here. */
export default function ClassicLayout({ children }: LayoutProps<"/classic">) {
  return (
    <div className="classic" id="top">
      <Nav />
      <main>{children}</main>
      <footer className="classic-foot">
        <div className="classic-inner">
          <p className="wordmark">
            {site.wordmark}
            <span className="dot">.</span>
          </p>
          <p>Full-stack developer · Creative technologist · Corpus Christi, TX</p>
        </div>
      </footer>
    </div>
  );
}
