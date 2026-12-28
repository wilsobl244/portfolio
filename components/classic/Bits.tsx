"use client";

import { useEffect, useState } from "react";

/** Copies my address, and says so with a little check mark. */
export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(""), 2400);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button
      className={`copy ${state === "done" ? "is-done" : ""}`}
      onClick={() => {
        if (!navigator.clipboard) return setState("failed");
        navigator.clipboard.writeText(email).then(() => setState("done"), () => setState("failed"));
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path className="copy-pages" d="M9 9h10v11H9zM5 15V4h10" />
        <path className="copy-check" pathLength={1} d="M5 12.500l4.500 4.500L19 7.500" />
      </svg>
      <span aria-live="polite">{state === "done" ? "Copied!" : state === "failed" ? "Couldn’t copy" : "Copy email"}</span>
    </button>
  );
}

/** The rubber duck hops when you say hello. */
export function HelloDuck() {
  const [hops, setHops] = useState(0);
  return (
    <button className="hello-duck" onClick={() => setHops((n) => n + 1)} aria-label="Say hello to the duck">
      <span className="hello-bubble" key={`b${hops}`} aria-live="polite">
        {hops ? "quack!" : "say hello!"}
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
      <img key={hops} className={hops ? "is-hopping" : ""} src="/village-duck.webp" alt="" width={507} height={440} loading="lazy" />
    </button>
  );
}
