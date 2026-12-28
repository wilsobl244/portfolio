"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CaseStudyPage } from "@/components/Projects";

/** Opens a case study over the page. It stays an ordinary link, so new tabs, sharing and reloading all work. */
export function StudyLink({ slug, title, className, children }: { slug: string; title: string; className: string; children: ReactNode }) {
  const href = `/classic/projects/${slug}`;
  return (
    <a
      className={className}
      href={href}
      aria-label={`${title}: view case study`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        history.pushState(null, "", href);
      }}
    >
      {children}
    </a>
  );
}

const LEAVE_MS = 320;

/** The open case study. The address decides what shows, so the Back button closes it. */
export function StudySheet({ slugs }: { slugs: string[] }) {
  const path = usePathname();
  const wanted = slugs.find((s) => path === `/classic/projects/${s}`) ?? null;
  const [shown, setShown] = useState<string | null>(null);
  if (wanted && wanted !== shown) setShown(wanted);
  const ref = useRef<HTMLDialogElement>(null);
  const leaving = shown !== null && !wanted;

  useEffect(() => {
    if (!wanted) return;
    const root = document.documentElement;
    if (!ref.current?.open) ref.current?.showModal();
    ref.current?.scrollTo(0, 0);
    root.style.overflow = "hidden"; // the page behind stays where it was
    return () => {
      root.style.overflow = "";
    };
  }, [wanted]);

  useEffect(() => {
    if (!leaving) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(
      () => {
        ref.current?.close(); // gives the focus back to the link
        setShown(null);
      },
      still ? 0 : LEAVE_MS,
    );
    return () => clearTimeout(t);
  }, [leaving]);

  if (!shown) return null;
  const back = () => {
    if (wanted) history.back();
  };
  return (
    <dialog
      ref={ref}
      className={`sheet ${leaving ? "is-leaving" : ""}`}
      aria-labelledby="room-title"
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return; // Escape in the picture viewer
        e.preventDefault();
        back();
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget) back();
      }}
    >
      <div className="sheet-bar">
        <div className="classic-inner">
          <button className="sheet-close" onClick={back}>
            <span aria-hidden>←</span> Back to projects
          </button>
        </div>
      </div>
      <div className="classic-inner">
        <CaseStudyPage key={shown} slug={shown} classic onClose={back} />
      </div>
    </dialog>
  );
}
