import type { Metadata } from "next";
import { DM_Sans, Nunito, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { THEME_SCRIPT } from "@/components/village/night";
import { address } from "@/content/address";
import { sections, site } from "@/content/site";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const TITLE = `${site.name} · ${site.tagline.join(" ")}`;

/* Nunito is for speech bubbles, like the village signs. Everything else uses these two. */
const sans = DM_Sans({ variable: "--font-dm", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: TITLE,
  description: site.description,
  metadataBase: new URL(address),
  alternates: { canonical: "./" },
  openGraph: { title: TITLE, description: site.description, type: "website", siteName: site.name },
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
      className={`${nunito.variable} ${sans.variable} ${serif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full">
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${HIDE_HERO}` }} />
        {children}
      </body>
    </html>
  );
}
