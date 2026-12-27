"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Instances } from "./Instances";
import { NIGHT, WHEN, phase } from "./night";
import { setAll, useNight } from "./useNight";
import { CHIMNEY, HOUSES, placeOnPlanet } from "./world";

const PUFFS = 4; // per chimney
const RISE = 1.15; // how high they float before they are gone
const SPEED = 0.085; // trips per second
const DAY_COLOR = new THREE.Color("#fffafc");
const NIGHT_COLOR = new THREE.Color(NIGHT.smoke);

/** Slow little puffs of smoke from every chimney. */
export function Smoke({ still }: { still: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const time = useRef(3);
  const flow = useRef(0);
  const dummy = useRef(new THREE.Object3D());

  const look = useMemo(() => {
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0); // until the first frame
    const chimneys = HOUSES.map((h) => {
      const o = new THREE.Object3D();
      placeOnPlanet(o, h.x, h.z, h.yaw);
      o.scale.setScalar(h.size);
      o.updateMatrixWorld();
      return { at: o.localToWorld(new THREE.Vector3(CHIMNEY.x, CHIMNEY.y, CHIMNEY.z)), size: h.size };
    });
    return {
      chimneys,
      geometry: new THREE.SphereGeometry(1, 18, 14),
      material: new THREE.MeshBasicMaterial({ color: "#fffafc", transparent: true, opacity: 0.7, fog: false }),
      matrices: Array.from({ length: HOUSES.length * PUFFS }, () => hidden),
    };
  }, []);

  useNight(() => {
    const n = phase(WHEN.sky);
    look.material.color.lerpColors(DAY_COLOR, NIGHT_COLOR, n);
    setAll([look.material], "opacity", 0.7 - 0.2 * n);
  }, look);

  useFrame((_, rawDt) => {
    if (!mesh.current) return;
    const dt = Math.min(rawDt, 0.05);
    flow.current = THREE.MathUtils.damp(flow.current, still ? 0 : 1, 3, dt);
    if (still && flow.current < 0.005) flow.current = 0;
    time.current += dt * flow.current;
    const o = dummy.current;
    look.chimneys.forEach(({ at, size }, c) => {
      for (let i = 0; i < PUFFS; i++) {
        const life = (time.current * SPEED + i / PUFFS + c * 0.31) % 1;
        // swells as it leaves the chimney, then melts away
        const grow = THREE.MathUtils.smoothstep(life, 0, 0.35);
        const melt = 1 - THREE.MathUtils.smoothstep(life, 0.55, 1);
        const r = (0.07 + 0.09 * grow) * melt * grow * size;
        o.position.set(
          at.x + (life * life * 0.5 + Math.sin(life * 5 + i * 2 + c) * 0.07) * size,
          at.y + life * RISE * size,
          at.z,
        );
        o.scale.set(r * 1.12, r, r);
        o.updateMatrix();
        mesh.current!.setMatrixAt(c * PUFFS + i, o.matrix);
      }
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <Instances ref={mesh} geometry={look.geometry} material={look.material} matrices={look.matrices} moving />;
}
