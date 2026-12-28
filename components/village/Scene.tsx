"use client";

import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { WebGLRenderer } from "three";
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
import { drawsSlowly } from "./graphics";
import { HOME, type Journey } from "./journey";
import { TALL, TALL_START } from "./world";
import { villagers } from "@/content/site";

const RESIDENTS = villagers.map((v) => (TALL ? { ...v, ...TALL_START } : v));

/** Sharpness steps, best first. The village moves down one when it struggles. */
const SHARPNESS = [1.5, 1.25, 1, 0.8];
/** Without a graphics chip: no shadows and no edge smoothing. Fewer pixels would hardly help. */
const SLOW_SHARPNESS = [1];
/** Shadows are redrawn on every second frame. Nothing that casts one is fast. */
const SHADOW_EVERY = 2;

function refreshShadows(gl: WebGLRenderer, now: boolean) {
  gl.shadowMap.autoUpdate = false;
  if (now) gl.shadowMap.needsUpdate = true;
}

function Shadows() {
  const frame = useRef(0);
  useFrame(({ gl }) => refreshShadows(gl, frame.current++ % SHADOW_EVERY === 0));
  return null;
}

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
  const [slow] = useState(drawsSlowly);
  const steps = slow ? SLOW_SHARPNESS : SHARPNESS;
  // Start sharp, and step down if the frame rate struggles.
  const [step, setStep] = useState(0);
  const [screen] = useState(() => window.devicePixelRatio);
  // turning a phone needs the other layout, so load the village again
  useEffect(() => {
    if (!atHome || !matchMedia("(hover: none)").matches) return;
    const check = () => {
      if (window.innerWidth < window.innerHeight !== TALL) window.location.reload();
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [atHome]);
  return (
    <Canvas
      shadows={slow ? false : "percentage"}
      dpr={Math.min(screen, steps[step])}
      flat
      frameloop={covered ? "never" : "always"}
      camera={{ position: [HOME.x, HOME.y, HOME.z], fov: 42, near: 0.1, far: 120 }}
      gl={{ antialias: !slow, alpha: true }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      {atHome && !slow && <PerformanceMonitor onDecline={() => setStep((s) => Math.min(s + 1, steps.length - 1))} />}
      {!slow && <Shadows />}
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
        {RESIDENTS.map((v, i) => (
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
