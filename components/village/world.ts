import * as THREE from "three";

/**
 * The village sits on top of a big sphere ("tiny planet"), which gives the
 * curved horizon. Everything is laid out with flat (x, z) coordinates and
 * then dropped onto the sphere with `placeOnPlanet`.
 */
/**
 * Upright screens get their own layout: the cottages climb a hill in a zigzag,
 * so all three fit. It is chosen once, when the village loads.
 */
export const TALL = typeof window !== "undefined" && window.innerWidth < window.innerHeight;

export const PLANET_RADIUS = TALL ? 300 : 75;

/**
 * Where villagers may wander. The front edge matters most: any closer to the
 * camera and the bottom of the screen cuts them off.
 */
export const WANDER = TALL
  ? { left: -3.4, right: 3.4, back: 1, front: 7.3 }
  : { left: -7, right: 7, back: -4, front: 4.2 };

/** Where Gubby starts on upright screens: in front of the pond. */
export const TALL_START = { x: 0.4, z: 6.1 };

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
  /** 1 is about 3.1 units tall. Everything around the house moves along with it. */
  size: number;
  roof: string;
  /** False keeps the cottage's own pink roof. */
  repaint: boolean;
};

/** Each house doubles as a link to a section of the portfolio. */
const WIDE_HOUSES: HouseSpec[] = [
  { id: "about", label: "About me", x: -7, z: -4.8, yaw: 0.45, size: 1.3, roof: "#ec9fb0", repaint: false },
  { id: "projects", label: "Projects", x: -0.4, z: -8.2, yaw: 0.02, size: 1.42, roof: "#8fc4f0", repaint: true },
  { id: "contact", label: "Contact", x: 7.6, z: -4.6, yaw: -0.5, size: 1.3, roof: "#b39cf0", repaint: true },
];

/** The same cottages on upright screens. */
const TALL_SPOTS: Record<string, Partial<HouseSpec>> = {
  about: { x: -2.7, z: -13.4, yaw: 0.2 },
  projects: { x: 2.2, z: -22.5, yaw: -0.12, size: 1.5 },
  contact: { x: 2.8, z: -4.4, yaw: -0.2 },
};

export const HOUSES = WIDE_HOUSES.map((h) => (TALL ? { ...h, ...TALL_SPOTS[h.id] } : h));

/* Measured on the cottage at size 1, as seen from the house itself:
   x is sideways, y is up, z is out of the front door. */
/** Half the width of the walls and of the roof, and where the front wall is. */
const WALL = 1.45;
const ROOF = 1.66;
const FRONT = 1.4;
/** Middle of the front step. */
const STEP = { x: 0.43, z: 2 };
/** Top of the chimney. */
export const CHIMNEY = { x: 0.82, y: 3.02, z: -0.62 };

/** Roblox studs → scene units. Same for every Roblox model so sizes stay consistent. */
export const STUD = 0.3;

export type Placement = {
  x: number;
  z: number;
  yaw: number;
  s: number;
  /** Extra height stretch: below 1 is squat, above 1 is tall. */
  tall?: number;
  color?: string;
  /** Second colour: the flowers on a bush. */
  accent?: string;
};

/* --- stepping-stone paths from the pond to each house's door --- */

export const PATH_STONES: Placement[] = (() => {
  const out: Placement[] = [];
  for (const h of HOUSES) {
    const door = atHouse(h, STEP.x, STEP.z, 0, 0.2);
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

/**
 * Turns a spot described from a house's own point of view (+z = out of the
 * door) into world x, z. The first pair grows with the house; the second is a
 * plain distance in world units, for things that keep their own size.
 */
function atHouse(h: HouseSpec, x: number, z: number, dx = 0, dz = 0) {
  const c = Math.cos(h.yaw);
  const s = Math.sin(h.yaw);
  const lx = x * h.size + dx;
  const lz = z * h.size + dz;
  return { x: h.x + c * lx + s * lz, z: h.z - s * lx + c * lz };
}

/* --- trees (~4 units tall, canopy ~3.5 wide at size 1) ---
   Placed by hand, like decorating an island: each stands on its own, tall
   ones at the back and small ones in front. The gaps are judged from the
   camera, so canopies don't pile up behind each other. */

const PINK = ["#ffbdd3", "#ffcfdf", "#ffaac6"];

export type Tree = Placement & { cherry?: boolean; apples?: boolean; mushrooms?: string };

const WIDE_TREES: Tree[] = [
  // back row, in the gaps between the houses
  { x: -4.9, z: -12.6, yaw: 0.4, s: 1.38, cherry: true, color: PINK[0] },
  { x: 7, z: -12.6, yaw: -0.3, s: 1.36, tall: 1.05, color: "#a9dc84", apples: true, mushrooms: "#ff9aa8" },
  { x: -10.5, z: -18.5, yaw: 1.2, s: 0.85, color: "#cbe68c" },
  // sides
  { x: -12.2, z: -11, yaw: 0.3, s: 1.08, color: "#93d494", apples: true },
  { x: 13.4, z: -11, yaw: -0.2, s: 1.12, cherry: true, color: PINK[1] },
  { x: -21, z: -10, yaw: 1, s: 1.2, cherry: true, color: PINK[2] },
  { x: -17.5, z: -1.6, yaw: 0.2, s: 0.95, cherry: true, color: PINK[0] },
  { x: 18, z: -1.2, yaw: 2.8, s: 0.92, color: "#9bd8a8" },
  // nearest: small, so they frame the view without filling it
  { x: -10.9, z: 2.6, yaw: 0.2, s: 0.62, color: "#bbe187", mushrooms: "#ffc08f" },
  { x: 11, z: 2.4, yaw: -0.4, s: 0.64, tall: 0.95, color: "#93d494" },
];

const TALL_TREES: Tree[] = [
  { x: -4.2, z: -23, yaw: 0.4, s: 1.3, cherry: true, color: PINK[0] },
  { x: 8, z: -25, yaw: -0.2, s: 1.1, cherry: true, color: PINK[1] },
  { x: 7.4, z: -15, yaw: -0.3, s: 1.2, tall: 1.05, color: "#a9dc84", apples: true, mushrooms: "#ff9aa8" },
  { x: -10, z: -20, yaw: 1.2, s: 1.1, color: "#93d494" },
  { x: -5, z: -4.6, yaw: 0.2, s: 0.8, color: "#bbe187", mushrooms: "#ffc08f" },
  { x: 9.5, z: -7, yaw: 0.2, s: 0.95, cherry: true, color: PINK[2] },
];

export const TREES = TALL ? TALL_TREES : WIDE_TREES;

export const CHERRY_TREES = TREES.filter((t) => t.cherry);
export const APPLE_TREES = TREES.filter((t) => t.apples);

/* --- props --- */

export const BENCH = { x: 6.75, z: 1.75, yaw: -1.05 };

/** A small lantern beside the bench, only there at night. */
export const LANTERN = { x: 5.75, z: 0.75 };

/** In front of each door, where light falls out at night. */
export const DOORSTEPS = HOUSES.map((h) => ({ ...atHouse(h, STEP.x, STEP.z, 0, 0.65), yaw: h.yaw, s: h.size }));

/** Air between a roof and its sign. */
const SIGN_GAP = 0.25;

/**
 * One signpost per house (2.5 units tall at size 1), turned to face the camera.
 * The boards of the outer two hang towards their house, and the middle one's
 * hangs to the left.
 */
const SIGN_SPOTS: Record<string, { side: -1 | 1; size: number }> = TALL
  ? { about: { side: 1, size: 1.4 }, projects: { side: -1, size: 1.6 }, contact: { side: -1, size: 1.25 } }
  : { about: { side: -1, size: 1.32 }, projects: { side: 1, size: 1.55 }, contact: { side: 1, size: 1.32 } };
/** From the post to the tip of the beam, at size 1. */
const BEAM = 1.86;
export const SIGNS = HOUSES.map((h) => {
  const { side, size } = SIGN_SPOTS[h.id];
  // the beam ends just short of the roof
  const at = atHouse(h, side * ROOF, FRONT, side * (BEAM * size + SIGN_GAP), TALL && h.id === "about" ? -1.8 : 0.5);
  return { id: h.id, ...at, side, s: size, yaw: Math.atan2(-at.x, 16.5 - at.z) };
});

/** Distance between two pickets. */
export const FENCE_STEP = 0.27;
const FENCE_LENGTH = 2.43;
export const FENCE_POSTS = [-1, 1].flatMap((side) => {
  // one line either side of the middle house, turned forward a little
  const h = HOUSES[1];
  const { x: x0, z: z0 } = atHouse(h, side * ROOF, 0, side * 1.25, -0.4);
  const { x: x1, z: z1 } = atHouse(h, side * ROOF, 0, side * (1.25 + FENCE_LENGTH), 0.1);
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.round(len / FENCE_STEP);
  return Array.from({ length: n + 1 }, (_, i) => ({
    x: x0 + ((x1 - x0) * i * FENCE_STEP) / len,
    z: z0 + ((z1 - z0) * i * FENCE_STEP) / len,
    yaw: -Math.atan2(z1 - z0, x1 - x0),
  }));
});

/** Two little families of mushrooms at the foot of a tree, on the camera's side. */
export const MUSHROOMS: Placement[] = (() => {
  const rand = seeded(5);
  return TREES.filter((t) => t.mushrooms).flatMap((tree) => {
    return [0, 1, 2].map((i) => {
      const a = 0.5 + i * 0.75 + rand() * 0.3;
      const d = 0.55 * tree.s + 0.45 + rand() * 0.25;
      return {
        x: tree.x + Math.cos(a) * d,
        z: tree.z + Math.sin(a) * d,
        yaw: rand() * 6.28,
        s: [0.5, 0.36, 0.28][i],
        color: tree.mushrooms,
      };
    });
  });
})();

/* --- bushes (~2 units wide at size 1) --- */

/** One flower colour per house, shared by its bushes and its flower bed. */
const HOUSE_BLOOM: Record<string, string> = {
  about: "#ffadc9", // pink
  projects: "#ffe48f", // butter
  contact: "#cdb5fb", // lavender
};
const WHITE = "#fffaf3";
const LEAF = "#aadd92";

export const BUSHES: Placement[] = [
  ...HOUSES.flatMap((h) => {
    const look = { color: LEAF, accent: HOUSE_BLOOM[h.id] };
    const outer = h.x < 0 ? -1 : 1;
    // the middle house has its sign on the right, so its hedge goes left
    const hedge = TALL ? -SIGN_SPOTS[h.id].side : h.id === "projects" ? -1 : outer;
    return [
      // a matching pair at the front corners, clear of the flower pots
      { ...atHouse(h, -WALL, FRONT, -0.75, 0.2), yaw: h.yaw, s: 0.5, ...look },
      { ...atHouse(h, WALL, FRONT, 0.75, 0.2), yaw: h.yaw, s: 0.5, ...look },
      // one short hedge along the side
      { ...atHouse(h, hedge * WALL, FRONT, hedge * 0.8, -0.95), yaw: h.yaw + Math.PI / 2, s: 0.54, ...look },
      { ...atHouse(h, hedge * WALL, FRONT, hedge * 0.8, -2.1), yaw: h.yaw + Math.PI / 2, s: 0.54, ...look },
    ];
  }),
  // a white pair framing the pond
  { x: -4.7, z: 2.3, yaw: 0.35, s: 0.52, color: LEAF, accent: WHITE },
  { x: 4.7, z: TALL ? 5.2 : 2.3, yaw: -0.35, s: 0.52, color: LEAF, accent: WHITE },
];

/* --- rocks: two small groups --- */

/** `kind` picks the shape in Rocks.tsx; kinds 1 and 3 are mossy. */
export type Rock = Placement & { kind: number };

export const ROCKS: Rock[] = [
  // across the path from the bench
  { x: -1.75, z: -2.9, yaw: 0.6, s: 0.46, tall: 0.95, kind: 3 },
  { x: -1.05, z: -2.6, yaw: 2, s: 0.22, tall: 0.85, kind: 2 },
  // in front, on the right
  { x: 8.3, z: 2.9, yaw: 0.4, s: 0.5, tall: 0.95, color: "#fff6ec", kind: 1 },
  { x: 7.5, z: 3.3, yaw: 1.1, s: 0.23, tall: 0.85, color: "#fff6ec", kind: 2 },
];

/**
 * The ring of rocks around the pond, measured from the pond's centre.
 * Sizes go big, small, medium... so the ring looks gathered by hand, and each
 * rock gets as much room as its size needs, so they always sit snugly.
 */
export const POND_ROCKS: Rock[] = (() => {
  const rand = seeded(17);
  const sizes = [0.52, 0.4, 0.47, 0.43, 0.51, 0.39, 0.45, 0.49, 0.41];
  const kinds = [1, 0, 2, 0, 3, 2, 0, 1, 2];
  const tints = ["#ffffff", "#fff6ec", "#f6f0ff"];
  const count = 27;
  const ring = Array.from({ length: count }, (_, i) => sizes[i % sizes.length]);
  const total = ring.reduce((a, b) => a + b, 0);

  // walk around the oval in small steps, so spacing is even along the edge
  const at = (a: number) => ({ x: 0.09 + Math.cos(a) * 3, z: 0.05 + Math.sin(a) * 2.5 });
  const STEPS = 720;
  const walked = [0];
  for (let i = 1; i <= STEPS; i++) {
    const p = at(((i - 1) / STEPS) * Math.PI * 2);
    const q = at((i / STEPS) * Math.PI * 2);
    walked.push(walked[i - 1] + Math.hypot(q.x - p.x, q.z - p.z));
  }
  let used = 0;
  return ring.map((s, i) => {
    const target = ((used + s / 2) / total) * walked[STEPS];
    used += s;
    const step = walked.findIndex((w) => w >= target);
    return {
      ...at((step / STEPS) * Math.PI * 2),
      yaw: rand() * Math.PI * 2,
      s,
      tall: 0.84 + rand() * 0.12,
      kind: kinds[i % kinds.length],
      color: tints[Math.floor(rand() * tints.length)],
    };
  });
})();

/** Everything solid, with its size. */
const SOLID: Obstacle[] = [
  ...TREES.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })),
  ...BUSHES.map((b) => ({ x: b.x, z: b.z, r: b.s })),
  ...ROCKS.map((r) => ({ x: r.x, z: r.z, r: 1.1 * r.s })),
  { x: BENCH.x, z: BENCH.z, r: 0.95 },
  { x: LANTERN.x, z: LANTERN.z, r: 0.25 },
  ...SIGNS.map((s) => ({ x: s.x, z: s.z, r: 0.25 })),
  ...FENCE_POSTS.map((f) => ({ x: f.x, z: f.z, r: 0.18 })),
];

/* --- flowers: one neat bed beside each front path --- */

export const FLOWERS: Placement[] = HOUSES.flatMap((h) => {
  // on the other side of the path from the sign
  const side = TALL ? -SIGN_SPOTS[h.id].side : h.x < 0 ? 1 : -1;
  const out: Placement[] = [];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3; i++) {
      // two short rows that bend gently away from the door
      const x = 0.15 + row * 0.55 + i * i * 0.05;
      const z = 0.95 + i * 0.55 + row * 0.12;
      out.push({
        ...atHouse(h, side * WALL, FRONT, side * x, z),
        yaw: side * 0.25,
        s: 1.1 + ((i + row) % 2) * 0.12,
        // one white flower in the middle of each row
        color: i === 1 ? WHITE : HOUSE_BLOOM[h.id],
      });
    }
  }
  return out;
});

/* --- small grass tufts, gathered around trees, rocks and fences --- */

export const GRASS_TUFTS: Placement[] = (() => {
  const rand = seeded(64);
  const out: Placement[] = [];
  const greens = ["#a5d47c", "#97cb74", "#b7dd8a"];
  const anchors: Obstacle[] = [
    ...TREES.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })),
    ...ROCKS.filter((r) => r.s > 0.4).map((r) => ({ x: r.x, z: r.z, r: 1.1 * r.s })),
    ...FENCE_POSTS.filter((_, i) => i % 5 === 2).map((f) => ({ x: f.x, z: f.z, r: 0.15 })),
  ];
  for (let tries = 0; out.length < 35 && tries < 2000; tries++) {
    const at = anchors[tries % anchors.length];
    const a = rand() * Math.PI; // on the side facing the camera
    const d = at.r + 0.15 + rand() * 0.4;
    const x = at.x + Math.cos(a) * d;
    const z = at.z + Math.sin(a) * d;
    const free =
      !near(PATH_STONES, x, z, 0.45) &&
      !near(MUSHROOMS, x, z, 0.35) &&
      !near(FLOWERS, x, z, 0.4) &&
      !near(out, x, z, 0.5) &&
      !SOLID.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.08);
    if (!free) continue;
    out.push({ x, z, yaw: rand() * 6.28, s: 0.7 + rand() * 0.5, color: greens[out.length % 3] });
  }
  return out;
})();

/** Things villagers walk around. Flowers are small enough to walk through. */
/** Bee strolls along this line, from her spot by the flowers to the pond. */
export const BEE_PATH = TALL ? [
  { x: 3.9, z: 3.9 },
  { x: 4.15, z: 2.9 },
  { x: 4.1, z: 1.9 },
  { x: 3.84, z: 1.02 },
] : [
  { x: 4.55, z: -2.45 },
  { x: 4.4, z: -0.7 },
  { x: 4.12, z: 0.36 },
  { x: 3.84, z: 1.02 },
];

export const OBSTACLES: Obstacle[] = [
  ...BEE_PATH.map((p) => ({ ...p, r: 0.7 })),
  { ...POND, r: POND.r + 0.8 },
  ...HOUSES.map((h) => ({ x: h.x, z: h.z, r: 2 * h.size })),
  // nobody stands on a front path, where the camera flies in
  ...HOUSES.map((h) => ({ ...atHouse(h, STEP.x, STEP.z, 0, 1.6), r: 1.2 })),
  // nor in front of a sign
  ...SIGNS.map((s) => ({ x: s.x - s.side * s.s, z: s.z + 1.2, r: 1.3 })),
  ...SOLID,
];

/** How far a spot is from the nearest solid thing or the edge of the walking area. Below 0 is inside. */
export function clearance(x: number, z: number) {
  let room = Math.min(x - WANDER.left, WANDER.right - x, z - WANDER.back, WANDER.front - z);
  for (const o of OBSTACLES) room = Math.min(room, Math.hypot(o.x - x, o.z - z) - o.r);
  return room;
}

export function isBlocked(x: number, z: number, pad = 0.4) {
  if (x < WANDER.left || x > WANDER.right || z < WANDER.back || z > WANDER.front) return true;
  return OBSTACLES.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + pad);
}
