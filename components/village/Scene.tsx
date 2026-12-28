"use client";

import { Suspense, useState, type RefObject } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { CameraRig } from "./CameraRig";
import { Clouds } from "./Clouds";
import { Decor } from "./Decor";
import { GrassTufts, Petals } from "./Details";
import { Houses, Paths, Planet } from "./Props";
import { Plants } from "./Plants";
import { Lights, NightLights } from "./NightLights";
import { NightSky } from "./NightSky";
import { Pond } from "./Pond";
import { PondAngler } from "./PondAngler";
import { Rocks } from "./Rocks";
import { Smoke } from "./Smoke";
import { Villager } from "./Villager";
import { HOME, type Journey } from "./journey";
import { villagers } from "@/content/site";

export default function Scene({
  target,
  atHome,
  covered,
  still,
  journeyRef,
  veilRef,
  onOpenSection,
  onReady,
  onArrive,
  onLeave,
  onHome,
}: {
  /** The section to be in, or null for the village. */
  target: string | null;
  atHome: boolean;
  /** True while a page hides the village completely: nothing is drawn then. */
  covered: boolean;
  still: boolean;
  journeyRef: RefObject<Journey>;
  veilRef: RefObject<HTMLDivElement | null>;
  onOpenSection: (id: string) => void;
  onReady: () => void;
  onArrive: (id: string) => void;
  onLeave: () => void;
  onHome: () => void;
}) {
  // Start fully sharp, and step down if the frame rate struggles.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 2));
  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      flat
      frameloop={covered ? "never" : "always"}
      camera={{ position: [HOME.x, HOME.y, HOME.z], fov: 42, near: 0.1, far: 120 }}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      {atHome && <PerformanceMonitor onDecline={() => setDpr((d) => (d > 1.5 ? 1.5 : 1))} />}
      <Lights />

      <Suspense fallback={null}>
        <Planet />
        <Pond still={still} />
        <Suspense fallback={null}>
          <PondAngler still={still} />
        </Suspense>
        <Paths />
        <Plants />
        <Houses still={still} journeyRef={journeyRef} onOpen={onOpenSection} />
        <Smoke still={still} />
        <Rocks />
        <Decor still={still} />
        <GrassTufts />
        <Petals still={still} />
        <Clouds still={still} />
        <NightSky still={still} />
        <NightLights still={still} />
        {villagers.map((v, i) => (
          <Villager key={i} spec={v} still={still} />
        ))}
        <CameraRig
          target={target}
          still={still}
          journeyRef={journeyRef}
          veilRef={veilRef}
          onReady={onReady}
          onArrive={onArrive}
          onLeave={onLeave}
          onHome={onHome}
        />
      </Suspense>
    </Canvas>
  );
}
