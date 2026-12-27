"use client";

import { Suspense, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Clouds, Houses, Paths, Planet, Pond } from "./Props";
import { Plants } from "./Plants";
import { Villager } from "./Villager";
import { villagers } from "@/content/site";

export const HORIZON = "#fde7ef";

/** Camera drifts gently towards the mouse, like looking around the village. */
function CameraRig({ still }: { still: boolean }) {
  const look = useRef(new THREE.Vector3(0, 1, -1.5));
  useFrame(({ camera, pointer }, dt) => {
    const px = still ? 0 : pointer.x;
    const py = still ? 0 : pointer.y;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, px * 2.2, 2.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 5.6 + py * 0.7, 2.5, dt);
    camera.lookAt(look.current);
  });
  return null;
}

export default function Scene({
  still,
  onOpenSection,
}: {
  still: boolean;
  onOpenSection: (id: string) => void;
}) {
  // Start a bit sharper than 1x on high-res screens, and drop to 1x if the
  // frame rate struggles.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 1.5));
  return (
    <Canvas
      shadows
      dpr={dpr}
      flat
      camera={{ position: [0, 5.6, 16.5], fov: 42, near: 0.1, far: 120 }}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <fog attach="fog" args={[HORIZON, 26, 60]} />

      <hemisphereLight args={["#fff3fa", "#b6e3a6", 1.6]} />
      <directionalLight
        position={[9, 16, 8]}
        intensity={2.2}
        color="#fff4e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      <Suspense fallback={null}>
        <Planet />
        <Pond />
        <Paths />
        <Plants />
        <Houses onOpen={onOpenSection} />
        <Clouds />
        {villagers.map((v, i) => (
          <Villager key={i} spec={v} still={still} />
        ))}
      </Suspense>

      <CameraRig still={still} />
    </Canvas>
  );
}
