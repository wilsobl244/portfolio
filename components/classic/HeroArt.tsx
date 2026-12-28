"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type DioramaType from "./Diorama";

/**
 * The cottage. Everyone gets a picture of it right away; computers then swap in the real 3D
 * version once the page has settled. Phones, slow connections and reduced motion keep the picture.
 */
export function HeroArt() {
  const box = useRef<HTMLDivElement>(null);
  const covered = usePathname() !== "/classic"; // a case study is open
  const [Diorama, setDiorama] = useState<typeof DioramaType | null>(null);
  const [ready, setReady] = useState(false);
  const [awake, setAwake] = useState(true);

  useEffect(() => {
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || !matchMedia("(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    let timer = 0;
    let gone = false;
    // a plain import, so phones never download any of the 3D code
    const start = () =>
      (timer = window.setTimeout(() => {
        import("./Diorama").then((m) => gone || setDiorama(() => m.default), () => {}); // offline: the picture stays
      }, 400));
    if (document.readyState === "complete") start();
    else addEventListener("load", start, { once: true });
    // nothing is drawn while the cottage is out of sight
    const seen = new IntersectionObserver(([e]) => setAwake(e.isIntersecting));
    seen.observe(box.current!);
    return () => {
      gone = true;
      clearTimeout(timer);
      removeEventListener("load", start);
      seen.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={`cottage ${ready ? "is-live" : ""}`}>
      <div className="cottage-shadow" />
      {/* eslint-disable @next/next/no-img-element -- already sized for their place */}
      <img className="by-day" src="/classic/cottage-daisy-day.webp" width={1240} height={860} alt="A little pink-roofed cottage with a cherry tree, and Bee standing in the garden" fetchPriority="high" />
      <img className="by-night" loading="lazy" src="/classic/cottage-daisy-night.webp" width={1240} height={860} alt="A little cottage at night with glowing windows, and Bee standing in the garden" />
      {/* eslint-enable @next/next/no-img-element */}
      {Diorama && (
        <div className="cottage-3d" aria-hidden>
          <Diorama awake={awake && !covered} still={false} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
