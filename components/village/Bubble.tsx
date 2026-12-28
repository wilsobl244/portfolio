"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { Spring } from "./beePose";

/** What someone is saying. A new id makes the bubble pop again, even for the same words. */
export type Say = { id: number; text: string };

/** Something to say that goes away by itself, after enough time to read it. */
export function useSay() {
  const [say, setSay] = useState<Say | null>(null);
  useEffect(() => {
    if (!say) return;
    const t = setTimeout(() => setSay(null), 2300 + say.text.length * 45);
    return () => clearTimeout(t);
  }, [say]);
  const speak = useCallback((text: string) => setSay((last) => ({ id: (last?.id ?? 0) + 1, text })), []);
  return [say, speak] as const;
}

/** Kept clear at the sides of the window, in pixels. */
const MARGIN = 12;

/**
 * A speech bubble. Its tail stays just above the head: `y` is the top of the head and `air` is how high
 * the speaker has jumped, so the bubble is carried up and bounces after them.
 *
 * It runs after its speaker has moved (they use priority -2) and before <Html> is placed (priority 0).
 */
export function Bubble({
  say,
  name,
  tone,
  y,
  air,
  still,
}: {
  say: Say | null;
  name?: string;
  tone: "berry" | "honey";
  y: number;
  air?: RefObject<number>;
  still: boolean;
}) {
  // keeps the last words while the bubble closes
  const [shown, setShown] = useState(say);
  if (say && say !== shown) setShown(say);

  const phone = useThree((s) => s.size.width < 700); // the camera is farther away there, so the words need to be bigger
  const holder = useRef<THREE.Group>(null);
  const box = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const spring = useRef(new Spring(210, 11));
  const shift = useRef(0);

  useFrame((_, delta) => {
    if (!holder.current) return;
    const up = air?.current ?? 0;
    const lift = spring.current.to(up, Math.min(delta, 0.04));
    holder.current.position.y = y + Math.max(lift, up); // never lower than the head
    const el = box.current;
    if (!el || !bubble.current) return;
    const stretch = THREE.MathUtils.clamp(spring.current.speed * 0.028, -0.09, 0.12);
    bubble.current.style.scale = `${1 - stretch * 0.7} ${1 + stretch}`;
    // slides sideways rather than off the edge of the window; the tail stays with the speaker
    const rect = el.getBoundingClientRect();
    const zoom = rect.width / el.offsetWidth || 1;
    const left = rect.left - shift.current * zoom;
    const wanted = Math.max(MARGIN - left, 0) - Math.max(left + rect.width - (window.innerWidth - MARGIN), 0);
    shift.current = wanted / zoom;
    el.style.setProperty("--shift", `${shift.current}px`);
    const most = Math.max(el.offsetWidth / 2 - 34, 0); // the tail stays on the bubble
    el.style.setProperty("--tail", `${THREE.MathUtils.clamp(-shift.current, -most, most)}px`);
  }, -1);

  if (!shown) return null;
  return (
    <group ref={holder} position-y={y}>
      <Html distanceFactor={phone ? 14 : 9} zIndexRange={[20, 0]} pointerEvents="none">
        <div ref={box} className={`speech speech-${tone} ${say ? "" : "is-leaving"} ${still ? "is-still" : ""}`}>
          <div
            key={shown.id}
            ref={bubble}
            className="speech-bubble"
            onAnimationEnd={(e) => e.animationName === "speech-out" && setShown(null)}
          >
            {name && <span className="speech-name">{name}</span>}
            {shown.text.split(" ").map((word, i) => (
              <span key={i}>
                <span className="speech-word" style={{ animationDelay: `${0.16 + i * 0.055}s` }}>
                  {word}
                </span>{" "}
              </span>
            ))}
            <svg className="speech-tail" viewBox="0 0 30 24" aria-hidden>
              <path d="M4 0C9 9 10 17 5 22 16 20 24 11 26 0" />
            </svg>
          </div>
        </div>
      </Html>
    </group>
  );
}
