import * as THREE from "three";
import { ease, hop, Spring } from "./beePose";
import { VILLAGER_SCALE } from "./world";

/**
 * How Gubby moves. Gubby has a big head and short, stiff legs, so every step is a small, springy hop
 * from one foot to the other. Like Bee's (beePose.ts), it is all worked out each frame, so any move can start or stop.
 */

/* ---------- things to tweak ---------- */

/** Ground covered by one step. */
export const STEP = 0.5;
/** How high each step bounces, and how much Gubby squashes on landing. */
const BOUNCE = 0.11;
const SQUASH = 0.12;
/** How far the arms swing and the legs kick, in radians. Big, because both are short. */
const ARM_SWING = 1.45;
/** The shoulders slide forward and back with the arms (in the model's units). */
const SHOULDER = 0.24;
const LEG_KICK = 1.25;
/** The legs reach this much further out of the dress while walking (in the model's units). */
const LEG_OUT = 0.3;
/** Rocking from side to side, and leaning into the walk. */
const WADDLE = 0.1;
const LEAN = 0.09;
/** [strength, damping]: lower damping wobbles for longer. */
const SQUASH_SPRING = [330, 15];
const LEAN_SPRING = [95, 7];
const HEAD_SPRING = [130, 8];

/* ------------------------------------- */

/** Part of each step spent on the ground. */
const PLANTED = 0.45;
/** Hip to sole, while walking. */
const LEG = 0.33 + LEG_OUT * VILLAGER_SCALE;
const REACH = Math.asin((STEP * PLANTED) / 2 / LEG);
/** Idle moves repeat after this many seconds. */
const IDLE = 13;
const { lerp } = THREE.MathUtils;

export type GubbyMood = {
  /** Clock for breathing and looking around; it stops when the village is paused. */
  time: number;
  /** 1 = lively, 0 = paused. */
  flow: number;
  /** Steps taken so far. */
  steps: number;
  /** 0 = standing, 1 = walking. */
  walk: number;
  /** Seconds since the last click. */
  clicked: number;
  /** 0..1 waving hello. */
  wave: number;
};

/** A leg's angle: planted feet go back as fast as the ground does, then swing round to the front. */
function legAngle(steps: number) {
  const p = ((steps % 2) + 2) % 2;
  if (p < PLANTED) return REACH * (1 - (2 * p) / PLANTED);
  const s = (p - PLANTED) / (2 - PLANTED);
  // a little kick behind, then a good reach forward
  return lerp(-REACH, REACH, s * s * (3 - 2 * s)) - Math.sin(2 * Math.PI * s) * Math.sin(Math.PI * s) * LEG_KICK;
}

export function makeGubby(model: THREE.Object3D) {
  const get = (name: string) => model.getObjectByName(name)!;
  const legs = [get("LeftHip"), get("RightHip")];
  const arms = [get("LeftShoulder"), get("RightShoulder")];
  const hips = legs.map((leg) => leg.position.y);
  const shoulders = arms.map((arm) => arm.position.clone());
  const neck = get("Neck");
  const waist = get("Waist");
  const squash = new Spring(SQUASH_SPRING[0], SQUASH_SPRING[1]);
  const lean = new Spring(LEAN_SPRING[0], LEAN_SPRING[1]);
  const nod = new Spring(HEAD_SPRING[0], HEAD_SPRING[1]);
  const tilt = new Spring(HEAD_SPRING[0], HEAD_SPRING[1]);

  /** Poses the bones and the group around the model, and returns how high Gubby is off the ground. */
  return (body: THREE.Object3D, m: GubbyMood, dt: number) => {
    const w = m.walk;
    const idle = (1 - w) * (1 - m.wave);

    // each step: land and squash, then spring off
    const u = ((m.steps % 1) + 1) % 1;
    const fly = Math.max(0, (u - PLANTED) / (1 - PLANTED));
    const stepAir = BOUNCE * 4 * fly * (1 - fly) * w;
    const land = u < PLANTED ? Math.sin((u / PLANTED) * Math.PI) : 0;

    // standing around: a happy bounce now and then, and some impatient foot tapping
    const act = m.time % IDLE;
    const skip = hop(act - 9, 0.24);
    const skip2 = hop(act - 9.62, 0.14);
    const tapping = ease(act, 3.6, 3.9) * (1 - ease(act, 5.7, 6)) * idle * m.flow;
    const tap = Math.max(0, Math.sin(act * 15)) * tapping;
    const play = idle * m.flow;

    // a click: one big jump and a little one after it
    const big = hop(m.clicked, 0.95);
    const small = hop(m.clicked - 0.72, 0.3);

    const air = big.air + small.air + stepAir + (skip.air + skip2.air) * play;
    const crouch = Math.max(big.crouch, small.crouch * 0.6, (skip.crouch * 0.6 + skip2.crouch * 0.4) * play);
    const stretch = big.stretch + small.stretch * 0.5 + (skip.stretch + skip2.stretch) * 0.4 * play;
    const breathe = Math.sin(m.time * 3.1) * 0.026 * idle;
    const s = squash.to(
      breathe + stretch * 0.09 - crouch * 0.18 - land * SQUASH * w + (fly > 0 ? Math.abs(1 - 2 * fly) * 0.05 * w : 0),
      dt,
    );

    // over the foot that is on the ground, and gently from side to side when standing
    const rock = Math.cos(Math.PI * (m.steps - PLANTED / 2));
    const sway = Math.sin(m.time * 0.9);
    const roll = -rock * WADDLE * w - sway * 0.028 * idle;
    const forward = lean.to(LEAN * w - tapping * 0.03, dt);
    body.position.y = air + LEG_OUT * VILLAGER_SCALE * w;
    body.rotation.set(forward, 0, roll);
    body.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6);

    legs[0].rotation.x = -legAngle(m.steps) * w - air * 0.25 * (1 - w);
    legs[1].rotation.x = -legAngle(m.steps + 1) * w - tap * 0.42 + air * 0.35 * (1 - w);

    legs.forEach((leg, i) => (leg.position.y = hips[i] - LEG_OUT * w));

    // arms swing against the legs and float up in the air
    const swing = Math.cos(Math.PI * (m.steps - 0.12)) * ARM_SWING * w;
    const float = air * 0.95 + s * 0.8;
    const out = 0.14 + 0.2 * w + Math.sin(m.time * 3.1 - 0.6) * 0.05 * idle + tapping * 0.35 + float;
    const flap = Math.sin(m.time * 12);
    arms[0].rotation.set(lerp(swing, -0.55, m.wave), 0, lerp(out, 1.02 + flap * 0.5, m.wave));
    arms[1].rotation.set(-swing, 0, -out - m.wave * 0.12);

    const slide = (Math.sin(-swing) / Math.sin(ARM_SWING)) * SHOULDER;
    arms.forEach((arm, i) => {
      const side = i ? -1 : 1;
      arm.position.set(shoulders[i].x + side * 0.1 * w, shoulders[i].y - 0.06 * w, shoulders[i].z + side * slide);
    });

    // the heavy head arrives a moment later than the body
    waist.rotation.y = -rock * 0.13 * w;
    const heavy = nod.to(-s * 0.75 - forward * 1.6 + air * 0.12, dt);
    const lag = tilt.to(-roll * 1.35 + sway * 0.05 * idle + m.wave * 0.17, dt);
    const look = (Math.sin(m.time * 0.5) * 0.3 + Math.sin(m.time * 0.21) * 0.12) * idle;
    neck.rotation.set(heavy + tapping * 0.05, rock * 0.1 * w + look, lag);
    return air;
  };
}
