"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  HOUSES,
  PATH_STONES,
  PLANET_RADIUS,
  POND,
  placeOnPlanet,
  seeded,
  type HouseSpec,
} from "./world";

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

export function Planet() {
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
      uv.setXY(i, pos.getX(i) / TILE, pos.getZ(i) / TILE);
    }
    uv.needsUpdate = true;
    return g;
  }, []);

  return (
    <mesh geometry={geometry} position={[0, -PLANET_RADIUS, 0]} receiveShadow>
      <meshStandardMaterial map={grass} roughness={1} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Pond                                                                */
/* ------------------------------------------------------------------ */

export function Pond() {
  const water = useRef<THREE.MeshStandardMaterial>(null);
  const stones = useMemo(() => {
    const rand = seeded(3);
    const out: { x: number; z: number; s: number; c: string }[] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.1;
      out.push({
        x: POND.x + Math.cos(a) * (POND.r + 0.15),
        z: POND.z + Math.sin(a) * (POND.r + 0.15),
        s: 0.28 + rand() * 0.16,
        c: rand() > 0.5 ? "#e9e3ef" : "#d9d3e2",
      });
    }
    return out;
  }, []);

  useFrame(({ clock }) => {
    if (water.current) {
      water.current.emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 1.3) * 0.04;
    }
  });

  return (
    <group>
      <OnPlanet x={POND.x} z={POND.z} lift={0.02}>
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[POND.r, 48]} />
          <meshStandardMaterial
            ref={water}
            color="#8fd3e8"
            emissive="#bff0ff"
            emissiveIntensity={0.12}
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>
        {/* lily pads */}
        {[
          [-0.9, 0.4, 0.35],
          [1.1, -0.5, 0.28],
          [0.3, 1.2, 0.3],
        ].map(([x, z, r], i) => (
          <group key={i} position={[x, 0.03, z]}>
            <mesh rotation-x={-Math.PI / 2}>
              <circleGeometry args={[r, 16, 0.4, Math.PI * 2 - 0.4]} />
              <meshStandardMaterial color="#8ccf7e" roughness={0.8} />
            </mesh>
            {i === 0 && (
              <mesh position={[0.05, 0.08, 0]}>
                <sphereGeometry args={[0.1, 12, 8]} />
                <meshStandardMaterial color="#ffb3c7" />
              </mesh>
            )}
          </group>
        ))}
      </OnPlanet>
      {stones.map((s, i) => (
        <OnPlanet key={i} x={s.x} z={s.z} yaw={i}>
          <mesh scale={[s.s, s.s * 0.55, s.s]} receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={s.c} roughness={0.9} flatShading />
          </mesh>
        </OnPlanet>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Houses                                                              */
/* ------------------------------------------------------------------ */

function House({
  spec,
  onOpen,
}: {
  spec: HouseSpec;
  onOpen?: (id: string) => void;
}) {
  const sign = useRef<THREE.Group>(null);
  const hovered = useRef(false);

  useFrame(({ clock }, dt) => {
    if (!sign.current) return;
    const target = hovered.current ? 1.15 : 1;
    const s = THREE.MathUtils.damp(sign.current.scale.x, target, 10, dt);
    sign.current.scale.setScalar(s);
    sign.current.position.y = 3.55 + Math.sin(clock.elapsedTime * 2 + spec.x) * 0.06;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onOpen?.(spec.id);
  };

  return (
    <OnPlanet x={spec.x} z={spec.z} yaw={spec.yaw}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "";
        }}
      >
        {/* walls */}
        <RoundedBox args={[2.6, 1.9, 2.3]} radius={0.18} position={[0, 0.95, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={spec.wall} roughness={0.9} />
        </RoundedBox>
        {/* roof */}
        <mesh position={[0, 2.45, 0]} rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[2.25, 1.35, 4]} />
          <meshStandardMaterial color={spec.roof} roughness={0.8} flatShading />
        </mesh>
        {/* chimney */}
        <mesh position={[0.7, 2.6, -0.4]} castShadow>
          <boxGeometry args={[0.3, 0.7, 0.3]} />
          <meshStandardMaterial color="#c9a6a0" />
        </mesh>
        {/* door */}
        <RoundedBox args={[0.6, 0.95, 0.1]} radius={0.05} position={[0, 0.5, 1.16]}>
          <meshStandardMaterial color="#b98a6d" />
        </RoundedBox>
        <mesh position={[0.18, 0.5, 1.23]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#ffd970" metalness={0.4} roughness={0.3} />
        </mesh>
        {/* windows */}
        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, 1.15, 1.16]}>
            <RoundedBox args={[0.55, 0.55, 0.08]} radius={0.04}>
              <meshStandardMaterial color="#fff6c9" emissive="#ffe9a3" emissiveIntensity={0.25} />
            </RoundedBox>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[0.04, 0.55, 0.02]} />
              <meshStandardMaterial color={spec.roof} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[0.55, 0.04, 0.02]} />
              <meshStandardMaterial color={spec.roof} />
            </mesh>
          </group>
        ))}
        {/* doorstep */}
        <mesh position={[0, 0.04, 1.55]} receiveShadow>
          <cylinderGeometry args={[0.45, 0.5, 0.08, 20]} />
          <meshStandardMaterial color="#e6dfee" />
        </mesh>
        {/* floating sign */}
        <group ref={sign} position={[0, 3.55, 0]}>
          <RoundedBox args={[0.7, 0.7, 0.14]} radius={0.12}>
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.15} />
          </RoundedBox>
          <mesh position={[0, 0, 0.08]}>
            <circleGeometry args={[0.22, 24]} />
            <meshStandardMaterial color={spec.roof} />
          </mesh>
        </group>
      </group>
    </OnPlanet>
  );
}

export function Houses({ onOpen }: { onOpen?: (id: string) => void }) {
  return (
    <>
      {HOUSES.map((h) => (
        <House key={h.id} spec={h} onOpen={onOpen} />
      ))}
    </>
  );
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

/* ------------------------------------------------------------------ */
/* Clouds                                                              */
/* ------------------------------------------------------------------ */

export function Clouds() {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo(() => {
    const rand = seeded(11);
    return Array.from({ length: 7 }, (_, i) => ({
      a: (i / 7) * Math.PI * 2 + rand() * 0.5,
      d: 20 + rand() * 10,
      y: 9 + rand() * 5,
      s: 0.9 + rand() * 0.8,
    }));
  }, []);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.012;
  });

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group
          key={i}
          position={[Math.cos(c.a) * c.d, c.y, Math.sin(c.a) * c.d]}
          scale={c.s}
        >
          {[
            [0, 0, 0, 1.2],
            [1.2, -0.2, 0.1, 0.9],
            [-1.2, -0.25, 0, 0.85],
            [0.4, 0.5, -0.2, 0.8],
          ].map(([x, y, z, r], j) => (
            <mesh key={j} position={[x, y, z]}>
              <sphereGeometry args={[r, 16, 12]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
