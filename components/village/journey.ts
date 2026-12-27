/**
 * The trip from the village through a front door and back.
 *
 * One number, `p`, runs from 0 (in the village) to 1 (inside). The camera, the
 * door and the cream fade all follow it, so they can never get out of step and
 * the trip can turn around at any point.
 */

/* ---------- things to tweak ---------- */

/** Top speed (trips per second) and how gently it speeds up and slows down.
    A full trip takes 1 / TOP_SPEED + TOP_SPEED / EASE seconds: about 1.8. */
export const TOP_SPEED = 0.85;
export const EASE = 1.36;
/** Length of the plain fade used when movement is paused or reduced. */
export const FADE_SECONDS = 0.35;

/** Where the camera rests, and the point it looks at. */
export const HOME = { x: 0, y: 5.6, z: 16.5 };
export const LOOK = { x: 0, y: 3, z: -1.5 };
/** The same for upright screens: the middle house with its sign, under more sky. */
const HOME_PHONE = { x: 0.75, y: 5.9, z: 18.6 };
const LOOK_PHONE = { x: 0.75, y: 3.9, z: -1.5 };
/** Screens narrower than this (width / height) step back, so no sign is cut off. */
const FULL_VIEW = 1.82;
const MAX_STEP_BACK = 1.4;

export function restingView(width: number, height: number) {
  const shape = width / height;
  if (shape < 1) return { home: HOME_PHONE, look: LOOK_PHONE };
  const back = Math.min(MAX_STEP_BACK, Math.max(1, FULL_VIEW / shape));
  // measured from the outer houses, which must stay in view
  return { home: { ...HOME, z: HOME.z + (HOME.z + 4) * (back - 1) }, look: LOOK };
}
/** How far the camera drifts with the mouse. */
export const DRIFT = { x: 2.2, y: 0.7 };

/* Seen from a house at size 1 (bigger houses scale these along): x is sideways, y is up, z is out of the front door. */
/** Middle of the doorway. */
export const DOOR = { x: 0.43, y: 0.87, z: 1.39 };
/** The camera swings around to face the door from about this far out. */
export const APPROACH = { y: 0.95, z: 5.2 };
/** The trip ends here, right in front of the glow inside the doorway. */
export const INSIDE_Z = 1.34;

/** When things happen, as [start, end] values of `p`. */
export const TURN_TO_DOOR = [0, 0.6];
export const DOOR_OPENS = [0.36, 0.78];
export const CREAM_FADES_IN = [0.88, 0.99];
export const LAMP_DIMS = [0.94, 1];

/* ------------------------------------- */

export type Journey = {
  /** The house being visited (or the last one). */
  id: string | null;
  p: number;
  speed: number;
  /** The plain fade: 0 = clear, 1 = all cream. */
  fade: number;
  /** True from leaving the village until being back in it. */
  away: boolean;
};

export const newJourney = (): Journey => ({ id: null, p: 0, speed: 0, fade: 0, away: false });

/** Moves `p` towards `goal` with a soft start and stop, also when turning around. */
export function advance(j: Journey, goal: number, dt: number) {
  const left = goal - j.p;
  const want = Math.sign(left) * Math.min(TOP_SPEED, Math.sqrt(2 * EASE * Math.abs(left)));
  // braking may be a little firmer than speeding up, so it never overshoots
  const change = EASE * dt * (Math.abs(want) < Math.abs(j.speed) ? 1.6 : 1);
  j.speed += Math.min(change, Math.max(-change, want - j.speed));
  j.p += j.speed * dt;
  if (Math.abs(goal - j.p) < 0.002 || (goal - j.p) * left <= 0) {
    j.p = goal;
    j.speed = 0;
  }
}

export function ramp([from, to]: number[], p: number) {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
