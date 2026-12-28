import { clearance, isBlocked } from "./world";

/** How Gubby strolls around: picks an open spot with a clear way there, turns, then walks. */

const WALK_SPEED = 1.1; // units per second
const TURN_SPEED = 5;
const CAMERA_Z = 16.5;
/** Room kept from bushes, rocks and houses. */
const ROOM = 0.38;

export type Wanderer = {
  rand: () => number;
  x: number;
  z: number;
  yaw: number;
  tx: number;
  tz: number;
  walking: boolean;
  /** 0..1, easing in and out of a walk. */
  pace: number;
  wait: number;
  /** Seconds spent not getting anywhere. */
  stuck: number;
  /** Direction to turn to while standing still. */
  faceYaw: number | null;
};

function clearWay(b: Wanderer, tx: number, tz: number) {
  const steps = Math.ceil(Math.hypot(tx - b.x, tz - b.z) / 0.15);
  let last = clearance(b.x, b.z);
  for (let i = 1; i <= steps; i++) {
    const room = clearance(b.x + ((tx - b.x) * i) / steps, b.z + ((tz - b.z) * i) / steps);
    // walking out of a tight spot is fine, walking into one is not
    if (room < ROOM && room <= last) return false;
    last = room;
  }
  return true;
}

export function wander(b: Wanderer, dt: number) {
  const r = b.rand;
  if (!b.walking) {
    b.wait -= dt;
    if (b.wait > 0) return;
    // of a few open spots, the farthest makes the nicest stroll
    let best = 0;
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2;
      const d = 1.2 + r() * 6.5;
      const tx = b.x + Math.sin(a) * d;
      const tz = b.z + Math.cos(a) * d;
      if (d <= best || isBlocked(tx, tz) || !clearWay(b, tx, tz)) continue;
      best = d;
      Object.assign(b, { tx, tz });
    }
    if (best) Object.assign(b, { walking: true, pace: 0, faceYaw: null, stuck: 0 });
    else b.wait = 0.5;
    return;
  }

  const dx = b.tx - b.x;
  const dz = b.tz - b.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.15) {
    b.walking = false;
    b.wait = 0.8 + r() * 2.4;
    // sometimes stop and look at the visitor
    b.faceYaw = r() < 0.5 ? Math.atan2(-b.x, CAMERA_Z - b.z) : null;
    return;
  }
  // always turn first, even with something in the way
  const want = Math.atan2(dx, dz) - b.yaw;
  const off = Math.atan2(Math.sin(want), Math.cos(want));
  b.yaw += off * Math.min(1, TURN_SPEED * dt);
  b.pace = Math.min(1, b.pace + dt * 2.8);
  const speed = WALK_SPEED * b.pace * Math.min(1, 0.3 + dist);
  const step = Math.min(dist, speed * dt * Math.max(0, 1 - Math.abs(off) / 0.7));
  const nx = b.x + Math.sin(b.yaw) * step;
  const nz = b.z + Math.cos(b.yaw) * step;
  const room = clearance(nx, nz);
  if (room >= ROOM - 0.1 || room > clearance(b.x, b.z)) {
    b.x = nx;
    b.z = nz;
    b.stuck = step > 0 ? 0 : b.stuck + dt;
  } else b.stuck += dt;
  if (b.stuck > 1.2) {
    b.walking = false; // choose another way
    b.wait = 0.1;
  }
}
