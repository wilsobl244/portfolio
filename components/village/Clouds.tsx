"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NIGHT, WHEN, phase, sunset } from "./night";
import { useNight } from "./useNight";

/* ---------- things to tweak ---------- */
/** The clouds sway from side to side: how far (units) and how fast. */
const SWAY = 2.2;
const SWAY_SPEED = 0.07;
const TOP = "#ffffff";
const SIDE = "#fff7fb";
const BASE = "#f1e2f5"; // soft pink-lavender underside
/** Far clouds are tinted towards this, so overlapping ones stay easy to tell apart. */
const FAR_TINT = "#e9f2ff";

type Puff = [x: number, y: number, z: number, r: number];

/** A smooth, tapering row of puffs from one puff to another. */
function row(a: Puff, b: Puff, steps = 9): Puff[] {
  return Array.from({ length: steps + 1 }, (_, i) =>
    a.map((v, k) => THREE.MathUtils.lerp(v, b[k], i / steps)) as Puff,
  );
}

/**
 * Storybook clouds: a few big round puffs in a row, sitting on a soft pillow
 * that fills the gaps underneath.
 */
const SHAPES: Record<string, { puffs: Puff[]; melt: number }> = {
  big: {
    melt: 0.05,
    puffs: [
      [-2.35, 0.5, 0, 0.62], [-1.2, 1, 0, 1.08], [0.4, 1.4, 0, 1.42], [1.85, 0.8, 0, 0.92], [2.85, 0.42, 0, 0.5],
      ...row([-2.2, 0.36, 0.1, 0.45], [2.7, 0.36, 0.1, 0.42], 10),
    ],
  },
  long: {
    melt: 0.05,
    puffs: [
      [-2.1, 0.45, 0, 0.56], [-1.1, 0.85, 0, 0.88], [0.15, 0.7, 0, 0.8], [1.3, 1.05, 0, 1.05], [2.4, 0.45, 0, 0.56],
      ...row([-2, 0.33, 0.1, 0.42], [2.3, 0.33, 0.1, 0.42], 9),
    ],
  },
  round: {
    melt: 0.05,
    puffs: [
      [-1.15, 0.55, 0, 0.68], [0.05, 1, 0, 1.05], [1.2, 0.48, 0, 0.6],
      ...row([-1, 0.32, 0.1, 0.42], [1.1, 0.32, 0.1, 0.42], 6),
    ],
  },
  mini: { melt: 0.04, puffs: [[-0.6, 0.3, 0, 0.36], [0.05, 0.46, 0, 0.52], [0.66, 0.27, 0, 0.32]] },
  // a sleepy loaf: one ear up, one leaning back, and a round tail
  bunny: {
    melt: 0.13,
    puffs: [
      ...row([-0.7, 0.62, 0, 0.72], [0.95, 0.72, 0, 0.92], 5),
      [-1.35, 1.2, 0.1, 0.78],
      [-1.8, 1.02, 0.15, 0.5],
      ...row([-1.45, 1.8, 0, 0.24], [-1.5, 2.95, 0, 0.27], 7),
      ...row([-1.05, 1.75, -0.1, 0.24], [-0.55, 2.7, -0.1, 0.27], 7),
      [2.02, 0.78, 0, 0.38],
      [-1.1, 0.2, 0.3, 0.32],
      [1.15, 0.14, 0.3, 0.36],
    ],
  },
  heart: {
    melt: 0.05,
    puffs: [
      ...row([-0.72, 1.9, 0, 0.85], [0, 0.35, 0, 0.3], 12),
      ...row([0.72, 1.9, 0, 0.85], [0, 0.35, 0, 0.3], 12),
      [0, 1.4, 0, 0.7],
    ],
  },
};

type Cloud = { shape: string; x: number; y: number; z: number; s: number; flip?: boolean };
/**
 * `phoneX` replaces `x` on phones, where only the middle of the sky is visible.
 * `nightX` is how far it moves over at night, to leave room for the moon.
 */
type CloudGroup = { x: number; phoneX?: number; nightX?: number; clouds: Cloud[] };

/**
 * `x` of a cloud is measured from its group.
 * z is depth: more negative is further away.
 */
const GROUPS: CloudGroup[] = [
  // the main group, in the open sky right of the greeting
  {
    x: 2.4,
    phoneX: -22,
    clouds: [
      { shape: "big", x: 0, y: 3.6, z: -34, s: 1.3 },
      { shape: "round", x: 3.7, y: 3.2, z: -28, s: 0.85 },
    ],
  },
  // low on the right, under the menu
  {
    x: 23.5,
    clouds: [
      { shape: "long", x: 0, y: 4, z: -35, s: 1.6 },
      { shape: "round", x: -3.4, y: 3, z: -28, s: 0.95, flip: true },
    ],
  },
  { x: 19, nightX: -2.4, clouds: [{ shape: "heart", x: 0, y: 8.7, z: -27, s: 0.6 }] },
  // only seen on wide screens
  { x: 41, clouds: [{ shape: "big", x: 0, y: 5.4, z: -34, s: 1.3, flip: true }] },
];

/** The bunny has its own patch of sky. On phones it makes way for the moon at night. */
const BUNNY: CloudGroup = { x: 10, clouds: [{ shape: "bunny", x: 0, y: 6.6, z: -26, s: 1.2 }] };
const BUNNY_PHONE: CloudGroup = { x: 6.6, nightX: 9, clouds: [{ shape: "bunny", x: 0, y: 4.5, z: -30, s: 0.8 }] };

function cloudGeometry({ puffs, melt }: { puffs: Puff[]; melt: number }) {
  const merged = mergeGeometries(
    puffs.map(([x, y, z, r]) => new THREE.SphereGeometry(r, r > 0.5 ? 26 : 16, r > 0.5 ? 18 : 12).translate(x, y, z)),
  )!;
  const pos = merged.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const height = Math.max(...puffs.map((p) => p[1] + p[3]));
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const d = new THREE.Vector3();
  const top = new THREE.Color(TOP);
  const side = new THREE.Color(SIDE);
  const base = new THREE.Color(BASE);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    // Slide every point onto one surface that blends all puffs, so there are
    // no hard creases where two of them meet.
    for (let step = 0; step < 4; step++) {
      let sum = 0;
      n.set(0, 0, 0);
      for (const [x, y, z, r] of puffs) {
        d.set(p.x - x, p.y - y, p.z - z);
        const len = Math.max(d.length(), 1e-4);
        const w = Math.exp(-(len - r) / melt);
        sum += w;
        n.addScaledVector(d, w / len);
      }
      n.normalize();
      p.addScaledVector(n, melt * Math.log(sum));
    }
    pos.setXYZ(i, p.x, p.y, p.z);
    const light = THREE.MathUtils.clamp(0.5 + n.y * 0.3 + (p.y / height) * 0.4, 0, 1);
    if (light < 0.5) c.lerpColors(base, side, light * 2);
    else c.lerpColors(side, top, light * 2 - 1);
    c.toArray(colors, i * 3);
  }
  merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return merged;
}

/** Colours by day and by night. */
type Paint = { material: THREE.MeshBasicMaterial; day: THREE.Color; night: THREE.Color };
function paint(day: THREE.ColorRepresentation, night: THREE.ColorRepresentation, vertexColors = false): Paint {
  return {
    // no fog: otherwise far clouds melt into the sky
    material: new THREE.MeshBasicMaterial({ vertexColors, fog: false }),
    day: new THREE.Color(day),
    night: new THREE.Color(night),
  };
}

/** White up close, a little bluer with distance. */
function cloudPaint(z: number) {
  const far = THREE.MathUtils.smoothstep(-z, 26, 36);
  return paint(
    new THREE.Color("#ffffff").lerp(new THREE.Color(FAR_TINT), far),
    // at night the far ones sink into the sky
    new THREE.Color(NIGHT.cloud).lerp(new THREE.Color(NIGHT.cloudFar), far),
    true,
  );
}

const SUNSET = new THREE.Color(NIGHT.cloudSunset);
const EYES = paint("#b58fa8", NIGHT.bunnyEyes);
const CHEEKS = paint("#ffc3d6", NIGHT.bunnyCheeks);

/** Closed, happy eyes and rosy cheeks. */
function BunnyFace() {
  return (
    <group position={[-1.42, 1.2, 1.04]} rotation-y={-0.12}>
      {[-0.27, 0.27].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation-z={Math.PI} position={[0, 0.06, 0]} material={EYES.material}>
            <torusGeometry args={[0.09, 0.024, 8, 18, Math.PI]} />
          </mesh>
          <mesh position={[x * 0.55, -0.15, 0]} scale={[1.35, 0.85, 1]} material={CHEEKS.material}>
            <circleGeometry args={[0.085, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Clouds({ still }: { still: boolean }) {
  const phone = useThree((state) => state.size.width < state.size.height);
  const all = useMemo(() => [...GROUPS, phone ? BUNNY_PHONE : BUNNY], [phone]);
  const groups = useRef<THREE.Group>(null);
  const time = useRef(0);
  const flow = useRef(0);
  const shapes = useMemo(
    () => Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, cloudGeometry(s)])),
    [],
  );

  const paints = useMemo(() => all.map((g) => g.clouds.map((c) => cloudPaint(c.z))), [all]);
  useNight(() => {
    const n = phase(WHEN.sky);
    const warm = sunset() * 0.55;
    for (const p of [EYES, CHEEKS, ...paints.flat()]) {
      p.material.color.lerpColors(p.day, p.night, n);
      if (p !== EYES && p !== CHEEKS) p.material.color.lerp(SUNSET, warm);
    }
  }, paints);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    flow.current = THREE.MathUtils.damp(flow.current, still ? 0 : 1, 3, dt);
    time.current += dt * flow.current;
    const t = time.current;
    groups.current?.children.forEach((g, i) => {
      // Everything sways together, with a small lag per group, so the clouds
      // always stay where they look best.
      const x = ((phone && all[i].phoneX) || all[i].x) + (all[i].nightX ?? 0) * phase(WHEN.sky);
      g.position.x = x + Math.sin(t * SWAY_SPEED - i * 0.25) * SWAY * (phone ? 0.4 : 1);
      all[i].clouds.forEach((c, k) => {
        const o = g.children[k];
        o.position.y = c.y + Math.sin(t * 0.3 + i * 2 + k * 1.3) * 0.12;
        const puff = Math.sin(t * 0.5 + i * 1.7 + k) * 0.02; // slow, squishy breathing
        const s = c.s;
        o.scale.set((c.flip ? -s : s) * (1 + puff), s * (1 - puff), s);
      });
    });
  });

  return (
    <group ref={groups}>
      {all.map((g, i) => (
        <group key={i} position={[g.x, 0, 0]}>
          {g.clouds.map((c, k) => (
            <mesh
              key={k}
              geometry={shapes[c.shape]}
              material={paints[i][k].material}
              position={[c.x, c.y, c.z]}
              scale={[c.flip ? -c.s : c.s, c.s, c.s]}
            >
              {c.shape === "bunny" && <BunnyFace />}
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
