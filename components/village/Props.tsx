"use client";

import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { Cottage } from "./Cottage";
import type { Journey } from "./journey";
import { NIGHT, WHEN, phase } from "./night";
import { Sign } from "./Signs";
import { useNight } from "./useNight";
import { HOUSES, PATH_STONES, PLANET_RADIUS, SIGNS, groundY, placeOnPlanet, type HouseSpec } from "./world";

/** Wraps children so they stand on the planet surface at (x, z). */
export function OnPlanet({
  x,
  z,
  yaw = 0,
  lift = 0,
  children,
}: {
  x: number;
  z: number;
  yaw?: number;
  lift?: number;
  children: ReactNode;
}) {
  const t = useMemo(() => {
    const o = new THREE.Object3D();
    placeOnPlanet(o, x, z, yaw, lift);
    return { p: o.position.clone(), q: o.quaternion.clone() };
  }, [x, z, yaw, lift]);
  return (
    <group position={t.p} quaternion={t.q}>
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Ground                                                              */
/* ------------------------------------------------------------------ */

const DAY_GRASS = new THREE.Color("#ffffff");
const NIGHT_GRASS = new THREE.Color(NIGHT.grass);

export function Planet() {
  const lawn = useRef<THREE.MeshStandardMaterial>(null);
  useNight(() => {
    lawn.current?.color.lerpColors(DAY_GRASS, NIGHT_GRASS, phase(WHEN.lights));
  });

  const grass = useTexture("/textures/grass.webp", (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
  });

  const geometry = useMemo(() => {
    // Only the top cap of the sphere is ever visible.
    const g = new THREE.SphereGeometry(PLANET_RADIUS, 160, 80, 0, Math.PI * 2, 0, Math.PI * 0.42);
    // Replace the sphere's lat/long UVs with a flat top-down projection, so the
    // grass tiles evenly instead of pinching at the top.
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const TILE = 7; // world units per texture repeat
    for (let i = 0; i < pos.count; i++) {
      // -z, so the top of the picture points away from the camera
      uv.setXY(i, pos.getX(i) / TILE, -pos.getZ(i) / TILE);
    }
    uv.needsUpdate = true;
    return g;
  }, []);

  return (
    <mesh geometry={geometry} position={[0, -PLANET_RADIUS, 0]} receiveShadow>
      <meshStandardMaterial ref={lawn} map={grass} roughness={1} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Houses                                                              */
/* ------------------------------------------------------------------ */

function House({
  spec,
  index,
  still,
  journeyRef,
  onOpen,
}: {
  spec: HouseSpec;
  index: number;
  still: boolean;
  journeyRef: RefObject<Journey>;
  onOpen: (id: string) => void;
}) {
  const hovered = useRef(false);
  const sign = SIGNS[index];

  // a tiny, springy bounce while someone points at it
  const bouncy = useRef<THREE.Group>(null);
  const spring = useRef({ at: 0, speed: 0 });
  useFrame((_, rawDt) => {
    if (!bouncy.current) return;
    const dt = Math.min(rawDt, 0.033);
    const s = spring.current;
    if (still) {
      s.at = s.speed = 0;
    } else {
      s.speed += ((hovered.current ? 1 : 0) - s.at) * 210 * dt - s.speed * 11 * dt;
      s.at += s.speed * dt;
    }
    bouncy.current.scale.set(1 + s.at * 0.012, 1 + s.at * 0.035, 1 + s.at * 0.012);
  });

  // the house and its signpost act as one button
  const button = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      hovered.current = false;
      document.body.style.cursor = "";
      onOpen(spec.id);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      hovered.current = true;
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      hovered.current = false;
      document.body.style.cursor = "";
    },
  };

  return (
    <>
      <OnPlanet x={spec.x} z={spec.z} yaw={spec.yaw}>
        <group scale={spec.size} {...button}>
          <group ref={bouncy}>
            <Cottage
              id={spec.id}
              index={index}
              roof={spec.repaint ? spec.roof : undefined}
              journeyRef={journeyRef}
              hovered={hovered}
            />
          </group>
        </group>
      </OnPlanet>
      {/* posts stand straight up, instead of leaning with the round ground */}
      <group position={[sign.x, groundY(sign.x, sign.z) - 0.06, sign.z]} rotation-y={sign.yaw}>
        <group {...button}>
          <Sign id={spec.id} size={sign.s} seed={index} still={still} hovered={hovered} />
        </group>
      </group>
    </>
  );
}

export function Houses({
  still,
  journeyRef,
  onOpen,
}: {
  still: boolean;
  journeyRef: RefObject<Journey>;
  onOpen: (id: string) => void;
}) {
  return HOUSES.map((h, i) => (
    <House key={h.id} spec={h} index={i} still={still} journeyRef={journeyRef} onOpen={onOpen} />
  ));
}

/* ------------------------------------------------------------------ */
/* Stepping-stone paths from the pond to each house                    */
/* ------------------------------------------------------------------ */

export function Paths() {
  return (
    <>
      {PATH_STONES.map((s, i) => (
        <OnPlanet key={i} x={s.x} z={s.z} yaw={s.yaw} lift={0.01}>
          <mesh scale={[1, 1, 0.8]} receiveShadow>
            <cylinderGeometry args={[0.26, 0.28, 0.05, 10]} />
            <meshStandardMaterial color="#f1ebe3" roughness={1} />
          </mesh>
        </OnPlanet>
      ))}
    </>
  );
}
