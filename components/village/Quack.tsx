"use client";

import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/** The duck's big, bouncy QUACK! Letters pop out of its beak one after another, wobble, and float away. */
export function Quack({ count, y }: { count: number; y: number }) {
  const phone = useThree((s) => s.size.width < 700);
  return (
    <Html position-y={y} distanceFactor={phone ? 14 : 9} zIndexRange={[20, 0]} pointerEvents="none">
      {/* a new key starts it over on every click, tipping the other way each time */}
      <div key={count} className={`quack ${count % 2 ? "" : "is-left"}`} role="img" aria-label="Quack!">
        {[..."QUACK!"].map((letter, i) => (
          <span key={i} style={{ "--i": i, "--arc": Math.abs(i - 2.5) } as React.CSSProperties} aria-hidden>
            <b>{letter}</b>
          </span>
        ))}
      </div>
    </Html>
  );
}
