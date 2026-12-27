import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { THEME_SCRIPT } from "@/components/village/night";
import { sections, site } from "@/content/site";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const TITLE = `${site.name} · ${site.tagline.join(" ")}`;

export const metadata: Metadata = {
  title: TITLE,
  description: site.description,
  metadataBase: site.url ? new URL(site.url) : undefined,
  openGraph: { title: TITLE, description: site.description, type: "website" },
  twitter: { card: "summary_large_image" },
};

/**
 * Runs before anything is painted, together with the theme script: a direct link such as /#about must not
 * flash the village first. globals.css hides the hero while this is set.
 */
const HIDE_HERO = `if(${JSON.stringify(sections.map((s) => "#" + s.id))}.includes(location.hash.split("/")[0]))document.documentElement.setAttribute("data-inside","")`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${nunito.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full">
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${HIDE_HERO}` }} />
        {children}
      </body>
    </html>
  );
}
