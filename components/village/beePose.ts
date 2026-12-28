import * as THREE from "three";

/**
 * How Bee moves. Everything is worked out from a few numbers each frame rather
 * than played back, so her feet stay planted while she walks, and every move
 * can start, stop and blend at any moment.
 *
 * Lengths are in the model's own units (she is about 4.8 tall) and she faces +z.
 */

/* ---------- things to tweak ---------- */

/** Ground covered by one full walk cycle (two steps). */
export const STRIDE = 1.7;
/** Part of the cycle each foot spends on the ground. */
const PLANTED = 0.58;
const FOOT_LIFT = 0.25;
const WALK_BOUNCE = 0.045;
const IDLE_BOUNCE = 0.04;
/** Bobbing along while she waits for a fish. */
const FISHING_BOUNCE = 0.085;
/** The springs behind squash and stretch, and the hair: [strength, damping]. */
const SQUASH_SPRING = [230, 13];
const HAIR_SPRING = [75, 8];
const TIPS_SPRING = [48, 5.5];

/* ------------------------------------- */

const HIPS = 1.6;
const HIP_LIFT = 0.04;
const HIP_X = 0.295;
const THIGH = 0.68;
const SHIN = 0.57;
/** The ankle's height, and how far the ball of the foot and the heel are from it. */
const ANKLE = 0.39;
const BALL = 0.34;
const HEEL = 0.1;

const NAMES = [
  "Pelvis", "Spine", "Chest", "Neck", "Head", "Hair_Upper", "Hair_Tips",
  "ClavicleL", "UpperArmL", "ForearmL", "HandL", "ClavicleR", "UpperArmR", "ForearmR", "HandR",
  "ThighL", "ShinL", "FootL", "ToeL", "ThighR", "ShinR", "FootR", "ToeR",
] as const;
type Name = (typeof NAMES)[number];
type Bone = { bone: THREE.Object3D; rest: THREE.Quaternion; world: THREE.Quaternion; dir: THREE.Vector3 };

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const { clamp, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;
/** Eases from 0 to 1 while t goes from a to b, without a jerk at either end. */
export const ease = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);

/** A jump: crouch, fly, land softly. `t` is the time since it began. */
export function hop(t: number, height: number) {
  if (t <= 0 || t >= 1.05) return { air: 0, crouch: 0, stretch: 0 };
  if (t < 0.22) return { air: 0, crouch: Math.sin((t / 0.22) * Math.PI) * 0.8, stretch: 0 };
  if (t < 0.64) {
    const u = (t - 0.22) / 0.42;
    return { air: height * 4 * u * (1 - u), crouch: 0, stretch: Math.abs(1 - 2 * u) };
  }
  const u = (t - 0.64) / 0.41;
  return { air: 0, crouch: Math.sin(Math.PI * Math.sqrt(u)) * (1 - u * 0.4), stretch: 0 };
}

export class Spring {
  value = 0;
  speed = 0;
  constructor(private strength: number, private damping: number) {}
  to(target: number, dt: number) {
    for (let i = 0; i < 2; i++) {
      this.speed += ((target - this.value) * this.strength - this.speed * this.damping) * dt * 0.5;
      this.value += this.speed * dt * 0.5;
    }
    return this.value;
  }
}

export type Mood = {
  /** Never-ending clock for breathing and looking around. */
  time: number;
  /** Position in the walk cycle; 1 is one full cycle. */
  phase: number;
  /** 0 = standing, 1 = walking at full speed. */
  walk: number;
  /** How fast she turns on the spot, in radians per second. */
  turning: number;
  /** Little steps while turning on the spot, 0 to 1. */
  shuffle: number;
  air: number;
  crouch: number;
  stretch: number;
  /** Holding the fishing rod, and how far it is raised (0 = over the water). */
  rod: number;
  lift: number;
  /** Bobbing to the rhythm while she waits, 0 to 1. */
  groove: number;
  /** Leaning forward (above 0) or pulling back. */
  lean: number;
  /** Winding the reel, 0 to 1. */
  crank: number;
  wave: number;
  cheer: number;
  /** Extra turn of the head, to the side and down. */
  lookX: number;
  lookY: number;
};

export function makeBee(model: THREE.Object3D) {
  const b = {} as Record<Name, Bone>;
  model.updateWorldMatrix(true, true);
  const base = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  for (const name of NAMES) {
    const bone = model.getObjectByName(name)!;
    const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(base);
    b[name] = { bone, rest: bone.quaternion.clone(), world, dir: Y.clone().applyQuaternion(world) };
  }
  const q = new THREE.Quaternion();
  const r = new THREE.Quaternion();
  const pelvis = new THREE.Quaternion();
  const chest = new THREE.Quaternion();
  const parent = new THREE.Quaternion();
  const upper = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const d = new THREE.Vector3();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const squash = new Spring(SQUASH_SPRING[0], SQUASH_SPRING[1]);
  const hairX = new Spring(HAIR_SPRING[0], HAIR_SPRING[1]);
  const hairZ = new Spring(HAIR_SPRING[0], HAIR_SPRING[1]);
  const tipsX = new Spring(TIPS_SPRING[0], TIPS_SPRING[1]);
  const tipsZ = new Spring(TIPS_SPRING[0], TIPS_SPRING[1]);
  let lastHeight = NaN;

  const turn = (name: Name, x: number, y: number, z: number) =>
    b[name].bone.quaternion.copy(b[name].rest).multiply(q.setFromEuler(e.set(x, y, z)));

  /** Points an arm bone along (x, y, z) as seen from the chest. */
  const point = (name: Name, from: THREE.Quaternion, x: number, y: number, z: number, out: THREE.Quaternion) => {
    q.setFromUnitVectors(b[name].dir, d.set(x, y, z).normalize()).multiply(b[name].world);
    out.copy(chest).multiply(q);
    b[name].bone.quaternion.copy(r.copy(from).invert()).multiply(out);
  };

  function arm(side: 1 | -1, m: Mood) {
    const l = side === 1 ? "L" : "R";
    const w = m.walk;
    // arms swing against the legs; the forearm follows a moment later
    const swing = -side * Math.cos(m.phase * TAU) * 0.62 * w;
    const late = -side * Math.cos((m.phase - 0.07) * TAU) * 0.62 * w;
    const sway = Math.sin(m.time * 1.7 + side) * 0.05;
    const float = m.air * 0.7;
    const u = [side * (0.42 + sway + float), -Math.cos(swing) + float, Math.sin(swing) + 0.06];
    const bend = 0.32 + 0.5 * w + 0.2 * m.crouch;
    const f = [side * (0.2 + float), -Math.cos(late + bend) + float * 0.8, Math.sin(late + bend)];
    const mix = (a: number[], x: number, y: number, z: number, k: number) => {
      a[0] = lerp(a[0], x, k);
      a[1] = lerp(a[1], y, k);
      a[2] = lerp(a[2], z, k);
    };
    if (side === 1) {
      mix(u, 0.36, -0.8 + m.lift * 0.45, 0.78, m.rod);
      mix(f, -0.38, 0.03 + m.lift * 0.68, 1, m.rod);
    } else {
      const hold = m.rod * (1 - m.cheer) * (1 - m.wave);
      mix(u, -0.34, -0.85 + m.lift * 0.4, 0.68, hold);
      const wind = m.time * 15;
      mix(f, 0.5 + Math.cos(wind) * 0.16 * m.crank, -0.05 + m.lift * 0.6 + Math.sin(wind) * 0.2 * m.crank, 1, hold);
      mix(u, -0.7, 0.75 + Math.sin(m.time * 9) * 0.12, 0.2, m.cheer);
      mix(f, -0.3, 1, 0.15, m.cheer);
      const flap = Math.sin(m.time * 10.5);
      mix(u, -0.95, 0.25 + flap * 0.05, 0.25, m.wave);
      mix(f, -0.5 - flap * 0.4, 1, 0.25, m.wave);
    }
    parent.copy(chest).multiply(b[`Clavicle${l}`].rest);
    b[`Clavicle${l}`].bone.quaternion.copy(b[`Clavicle${l}`].rest);
    point(`UpperArm${l}`, parent, u[0], u[1], u[2], upper);
    point(`Forearm${l}`, upper, f[0], f[1], f[2], parent);
    turn(`Hand${l}`, 0, 0, side === -1 ? -Math.sin(m.time * 10.5 - 0.7) * 0.3 * m.wave : 0);
  }

  function leg(side: 1 | -1, m: Mood, shiftX: number, hipY: number) {
    const l = side === 1 ? "L" : "R";
    const p = (((m.phase + (side === 1 ? 0 : 0.5)) % 1) + 1) % 1;
    const step = STRIDE * PLANTED;
    let z: number;
    let y = 0;
    let tilt: number; // above 0 lifts the heel, below 0 lifts the toes
    if (p < PLANTED) {
      const u = p / PLANTED;
      z = step * (0.5 - u); // exactly as fast as the ground goes by
      tilt = -0.32 * (1 - ease(u, 0, 0.2)) + 0.62 * ease(u, 0.62, 1);
    } else {
      const u = (p - PLANTED) / (1 - PLANTED);
      // leaves and lands at ground speed, so the foot never jerks
      const k = (STRIDE * (1 - PLANTED)) / step;
      const s = u * u * (3 - 2 * u) - k * (u - 3 * u * u + 2 * u * u * u);
      z = step * (s - 0.5);
      y = FOOT_LIFT * Math.sin(Math.PI * u) ** 1.4;
      tilt = lerp(0.62, -0.32, ease(u, 0.1, 0.85));
    }
    const small = Math.max(m.walk, m.shuffle * 0.55);
    z *= m.walk;
    y = y * small + m.air;
    tilt = tilt * m.walk + Math.min(m.air * 1.6, 0.75);
    // the foot rolls over its ball or its heel
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    if (tilt > 0) v.set(0, ANKLE * c + BALL * s, BALL + ANKLE * s - BALL * c);
    else v.set(0, ANKLE * c - HEEL * s, -HEEL + ANKLE * s + HEEL * c);
    v.x = side * lerp(HIP_X + 0.03, HIP_X - 0.06, m.walk);
    v.y += y;
    v.z += z;

    // bend the knee so the ankle lands right there
    v.x -= shiftX;
    v.y -= hipY;
    v.applyQuaternion(r.copy(pelvis).invert());
    v.x -= side * HIP_X;
    v.y -= HIP_LIFT;
    const out = Math.atan2(v.x, -v.y);
    const down = -Math.hypot(v.x, v.y);
    const reach = clamp(Math.hypot(down, v.z), 0.35, THIGH + SHIN - 0.002);
    let aim = Math.atan2(v.z, down);
    if (aim < 0) aim += TAU;
    const hip = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1));
    const knee = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN), -1, 1));
    const thigh = b[`Thigh${l}`].bone.quaternion;
    const shin = b[`Shin${l}`].bone.quaternion;
    thigh.setFromAxisAngle(Z, out).multiply(q.setFromAxisAngle(X, aim - hip));
    shin.setFromAxisAngle(X, knee);
    parent.copy(pelvis).multiply(thigh).multiply(shin).invert();
    q.setFromEuler(e.set(tilt, side * 0.12, 0)).multiply(b[`Foot${l}`].world);
    b[`Foot${l}`].bone.quaternion.copy(parent).multiply(q);
    // toes stay flat while the heel comes up
    b[`Toe${l}`].bone.quaternion.copy(b[`Toe${l}`].rest).multiply(q.setFromAxisAngle(X, -Math.max(0, tilt) * 0.75 * (1 - m.air)));
  }

  return {
    hand: b.HandL.bone,
    /** Poses every bone, and returns how much to squash (below 0) or stretch her. */
    pose(m: Mood, dt: number) {
      const w = m.walk;
      const idle = 1 - w;
      const cycle = m.phase * TAU;
      const beat = m.time * 3.6;
      // lowest just after each foot lands, highest as the legs pass each other
      const walkBob = -Math.cos((m.phase - 0.07) * 2 * TAU) * WALK_BOUNCE * w;
      const idleBob = (Math.sin(beat) - 1) * lerp(IDLE_BOUNCE, FISHING_BOUNCE, m.groove) * idle * (1 - m.shuffle);
      const shuffleBob = Math.abs(Math.sin(cycle)) * 0.07 * m.shuffle * idle;
      const height = HIPS - 0.05 - 0.05 * w + walkBob + idleBob + shuffleBob - m.crouch * 0.34 + m.air;
      // side to side, once for every two bobs
      const weight = lerp(Math.sin(m.time * 0.85), Math.sin(beat / 2) * 1.5, m.groove) * idle * (1 - m.crank);
      const shiftX = weight * 0.06 + Math.sin(cycle + 0.4) * 0.04 * w;

      // hips, then the back and head working against them
      const sway = Math.cos(cycle);
      pelvis.setFromEuler(e.set(0.05 * w + m.crouch * 0.22, -sway * 0.13 * w, -weight * 0.035 + Math.sin(cycle + 0.3) * 0.045 * w));
      b.Pelvis.bone.quaternion.copy(pelvis);
      b.Pelvis.bone.position.set(shiftX, height, 0);
      const breath = Math.sin(beat - 0.5) * 0.022 * idle;
      const lean = 0.045 * w + breath + m.crouch * 0.16 + m.lean - m.cheer * 0.08;
      turn("Spine", lean, sway * 0.12 * w, weight * 0.03 - Math.sin(cycle + 0.3) * 0.05 * w);
      turn("Chest", lean * 0.6, sway * 0.13 * w, weight * 0.025 - Math.sin(cycle + 0.1) * 0.03 * w);
      chest.copy(pelvis).multiply(b.Spine.bone.quaternion).multiply(b.Chest.bone.quaternion);
      const nod = Math.sin((m.phase - 0.16) * 2 * TAU) * 0.02 * w - Math.sin(beat - 1.1) * lerp(0.022, 0.06, m.groove) * idle;
      const up = -lean * 1.1 - m.crouch * 0.15;
      turn("Neck", up * 0.5 + nod * 0.5, m.lookX * 0.4 - sway * 0.05 * w, 0);
      turn("Head", up * 0.5 + nod + m.lookY, m.lookX * 0.6 - sway * 0.06 * w,
        -weight * 0.05 + Math.sin(cycle - 0.4) * 0.045 * w + Math.sin(m.time * 5.2) * 0.09 * (m.wave + m.cheer));

      arm(1, m);
      arm(-1, m);
      leg(1, m, shiftX, height);
      leg(-1, m, shiftX, height);

      // hair trails behind every move, and the tips trail behind the hair
      const rising = dt > 0 && !Number.isNaN(lastHeight) ? (height - lastHeight) / dt : 0;
      lastHeight = height;
      const back = clamp(0.1 * w - rising * 0.1 - lean * 0.8, -0.12, 0.6);
      const side = clamp(m.turning * 0.1 + Math.sin(cycle - 0.6) * 0.07 * w + weight * 0.04, -0.4, 0.4);
      const hx = Math.max(-0.1, hairX.to(back, dt));
      const hz = hairZ.to(side, dt);
      turn("Hair_Upper", hx, 0, hz);
      turn("Hair_Tips", Math.max(-0.15, tipsX.to(hx * 1.4, dt) - hx * 0.4), 0, tipsZ.to(hz * 1.6, dt) - hz * 0.4);

      return squash.to(
        m.stretch * 0.085 - m.crouch * 0.12 + walkBob * 0.42 + idleBob * 0.45 + Math.cos(beat) * 0.008 * idle,
        dt,
      );
    },
  };
}
