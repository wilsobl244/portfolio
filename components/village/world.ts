import * as THREE from "three";

/**
 * The village sits on top of a big sphere ("tiny planet"), which gives the
 * curved horizon. Everything is laid out with flat (x, z) coordinates and
 * then dropped onto the sphere with `placeOnPlanet`.
 */
export const PLANET_RADIUS = 75;

/** How far from the centre villagers are allowed to wander. */
export const WANDER_RADIUS = 13;

/** Gubby is ~6 studs tall in Roblox; this makes villagers ~1.8 units tall. */
export const VILLAGER_SCALE = 0.3; // keep equal to STUD below

const UP = new THREE.Vector3(0, 1, 0);
const tmpNormal = new THREE.Vector3();
const tmpAlign = new THREE.Quaternion();
const tmpYaw = new THREE.Quaternion();

/** Height of the ground at (x, z). The top of the planet is y = 0. */
export function groundY(x: number, z: number) {
  const r2 = PLANET_RADIUS * PLANET_RADIUS - x * x - z * z;
  return Math.sqrt(Math.max(r2, 0)) - PLANET_RADIUS;
}

/**
 * Puts an object on the planet surface at (x, z), standing upright along the
 * surface normal and turned by `yaw` around it.
 */
export function placeOnPlanet(
  obj: THREE.Object3D,
  x: number,
  z: number,
  yaw = 0,
  lift = 0,
) {
  const y = groundY(x, z);
  tmpNormal.set(x, y + PLANET_RADIUS, z).normalize();
  obj.position.set(x, y, z).addScaledVector(tmpNormal, lift);
  tmpAlign.setFromUnitVectors(UP, tmpNormal);
  tmpYaw.setFromAxisAngle(UP, yaw);
  obj.quaternion.copy(tmpAlign).multiply(tmpYaw);
}

/** Small deterministic random generator so the village looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Obstacle = { x: number; z: number; r: number };

/* ------------------------------------------------------------------ */
/* Village layout                                                      */
/* ------------------------------------------------------------------ */

export const POND = { x: 0, z: 1.5, r: 2.6 };

export type HouseSpec = {
  id: string;
  label: string;
  x: number;
  z: number;
  yaw: number;
  wall: string;
  roof: string;
};

/** Each house doubles as a link to a section of the portfolio. */
export const HOUSES: HouseSpec[] = [
  { id: "about", label: "About me", x: -7.5, z: -4.5, yaw: 0.5, wall: "#fff4e4", roof: "#f28b9b" },
  { id: "projects", label: "Projects", x: 0.5, z: -9, yaw: 0, wall: "#fdf0f3", roof: "#9cc7e8" },
  { id: "contact", label: "Contact", x: 8, z: -4, yaw: -0.55, wall: "#fff8df", roof: "#b7a6e6" },
];

/** Roblox studs → scene units. Same for every Roblox model so sizes stay consistent. */
export const STUD = 0.3;

export type Placement = { x: number; z: number; yaw: number; s: number };

/* --- stepping-stone paths from the pond to each house's door --- */

export const PATH_STONES: Placement[] = (() => {
  const out: Placement[] = [];
  for (const h of HOUSES) {
    const door = { x: h.x + Math.sin(h.yaw) * 1.9, z: h.z + Math.cos(h.yaw) * 1.9 };
    const dx = door.x - POND.x;
    const dz = door.z - POND.z;
    const len = Math.hypot(dx, dz);
    for (let d = POND.r + 0.9; d < len; d += 0.75) {
      const k = d / len;
      const wobble = Math.sin(d * 1.7) * 0.15;
      out.push({
        x: POND.x + dx * k + (-dz / len) * wobble,
        z: POND.z + dz * k + (dx / len) * wobble,
        yaw: d,
        s: 1,
      });
    }
  }
  return out;
})();

/* --- scatter helper --- */

function near(list: { x: number; z: number }[], x: number, z: number, d: number) {
  return list.some((o) => Math.hypot(o.x - x, o.z - z) < d);
}

const HOUSE_ZONE: Obstacle[] = HOUSES.map((h) => ({ x: h.x, z: h.z, r: 2.4 }));
/** True if (x, z) is inside the foreground strip the camera looks across. */
const inForeground = (x: number, z: number) => z > 4 && Math.abs(x) < 13;

/* --- trees (your Roblox tree: ~4 units tall, canopy ~3.5 wide) --- */

export const TREES: Placement[] = (() => {
  const rand = seeded(7);
  const out: Placement[] = [];
  for (let tries = 0; out.length < 18 && tries < 3000; tries++) {
    const a = rand() * Math.PI * 2;
    const d = 8 + rand() * 15;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (HOUSE_ZONE.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2)) continue;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3) continue;
    if (inForeground(x, z)) continue;
    if (near(PATH_STONES, x, z, 1.8)) continue;
    if (near(out, x, z, 3.6)) continue;
    out.push({ x, z, yaw: rand() * Math.PI * 2, s: 0.85 + rand() * 0.35 });
  }
  return out;
})();

/* --- bushes (~2 units wide): beside houses, plus a loose ring at the edge --- */

export const BUSHES: Placement[] = (() => {
  const rand = seeded(21);
  const out: Placement[] = [];
  for (const h of HOUSES) {
    // one on each side of the house, slightly in front
    for (const side of [-1, 1]) {
      const sx = Math.cos(h.yaw) * side * 2.3 + Math.sin(h.yaw) * 0.6;
      const sz = -Math.sin(h.yaw) * side * 2.3 + Math.cos(h.yaw) * 0.6;
      out.push({ x: h.x + sx, z: h.z + sz, yaw: rand() * 6.28, s: 0.6 + rand() * 0.15 });
    }
  }
  for (let tries = 0; out.length < 16 && tries < 2000; tries++) {
    const a = rand() * Math.PI * 2;
    const d = 11 + rand() * 6;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (inForeground(x, z) && Math.abs(x) < 6) continue;
    if (near(TREES, x, z, 2.5) || near(out, x, z, 2.6)) continue;
    if (HOUSE_ZONE.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1)) continue;
    if (near(PATH_STONES, x, z, 1.4)) continue;
    out.push({ x, z, yaw: rand() * 6.28, s: 0.75 + rand() * 0.3 });
  }
  return out;
})();

/* --- flowers (drawn ~1.6x their Roblox size so they read on screen), in a few small patches --- */

export const FLOWERS: Placement[] = (() => {
  const rand = seeded(42);
  const out: Placement[] = [];
  const blocked = (x: number, z: number) =>
    Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.7 ||
    HOUSE_ZONE.some((o) => Math.hypot(o.x - x, o.z - z) < o.r) ||
    near(PATH_STONES, x, z, 0.45) ||
    near(TREES, x, z, 0.6) ||
    near(BUSHES, x, z, 1.1) ||
    near(out, x, z, 0.45);
  for (let patch = 0, tries = 0; patch < 8 && tries < 800; tries++) {
    const a = rand() * Math.PI * 2;
    const d = 3.5 + rand() * 12;
    const cx = Math.cos(a) * d;
    const cz = Math.sin(a) * d;
    if (blocked(cx, cz)) continue;
    patch++;
    const n = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const x = cx + (rand() - 0.5) * 2;
      const z = cz + (rand() - 0.5) * 2;
      if (!blocked(x, z)) out.push({ x, z, yaw: rand() * 6.28, s: 1.4 + rand() * 0.5 });
    }
  }
  return out;
})();

/** Things villagers walk around. Flowers are small enough to walk through. */
export const OBSTACLES: Obstacle[] = [
  { ...POND, r: POND.r + 0.6 },
  ...HOUSES.map((h) => ({ x: h.x, z: h.z, r: 2.2 })),
  ...TREES.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })),
  ...BUSHES.map((b) => ({ x: b.x, z: b.z, r: 1.1 * b.s })),
];

export function isBlocked(x: number, z: number, pad = 0.4) {
  if (Math.hypot(x, z) > WANDER_RADIUS) return true;
  return OBSTACLES.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + pad);
}
