import type { Metadata } from "next";
import { Go } from "@/components/Go";
import { site } from "@/content/site";
import "./classic/classic.css";

export const metadata: Metadata = { title: `Page not found · ${site.name}` };

export default function NotFound() {
  return (
    <main className="classic lost">
      <div className="classic-inner">
        {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
        <img src="/village-duck.webp" alt="" width={507} height={440} />
        <h1>This path doesn’t lead anywhere.</h1>
        <p>The duck looked too. Let’s get you back to the village.</p>
        <div className="hero-links">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a fresh start */}
          <a className="cta-btn" href="/">
            <span>Back to the village</span> <Go />
          </a>
          { }
          <a className="line-link" href="/classic">
            Classic view
          </a>
        </div>
      </div>
    </main>
  );
}
