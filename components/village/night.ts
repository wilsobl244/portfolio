import type { Color } from "three";

/**
 * Day and night.
 *
 * One number, `night.v`, runs from 0 (day) to 1 (night). The sky, the lights,
 * the moon, the windows and the colours of the site all follow it, so the
 * change can turn around at any point. It is moved along here, outside the 3D
 * scene, so it also works while a page covers the village.
 */

/* ---------- things to tweak ---------- */

/** Seconds from day to night and back, and for the plain fade used when movement is paused or reduced. */
const NIGHTFALL = 2.5;
const SUNRISE = 2;
const FADE = 0.35;

/** When things happen, as [start, end] values of `night.v`. */
export const WHEN = {
  sky: [0.28, 0.92],
  sunsetIn: [0, 0.32],
  sunsetOut: [0.36, 0.85],
  text: [0.4, 0.6],
  lights: [0.15, 0.9],
  moon: [0.4, 1],
  butterflies: [0.1, 0.4],
  /** The first house; each next one follows a little later. */
  windows: [0.36, 0.52],
  nextWindow: 0.17,
  lantern: [0.6, 0.85],
  fireflies: [0.75, 1],
};

/** The bottom of the sky, and the fog. Keep in sync with --horizon in globals.css. */
export const HORIZON = { day: "#ecf2fe", sunset: "#ffd9cf", night: "#6a57a6" };

export const LIGHT = {
  day: { sky: "#fff6f6", ground: "#f3e6cf", soft: 2.2, sun: "#fff0d8", strength: 2, from: [4, 15, 13] },
  night: { sky: "#7a9df4", ground: "#4a5aa6", soft: 1.5, sun: "#b8ccff", strength: 1.25, from: [9, 14, 11] },
  sunset: "#ffc3b0",
};

/** Night colours of things that ignore the lights. */
export const NIGHT = {
  /** Pulls the lawn from grey-green to a deep, cool green. */
  grass: "#7fcfbe",
  cloud: "#a79fe0",
  cloudFar: "#7f78c4",
  cloudSunset: "#ffc4d0",
  bunnyEyes: "#5c4f94",
  bunnyCheeks: "#e08fc0",
  smoke: "#a99fdc",
  gubbyShadow: "#4b4a86",
  window: "#ffc768",
  doorway: [0.86, 0.66, 0.48] as const,
  signGlow: 0.5,
  signTint: "#ffe9c4",
  /** The duck and Gubby glow a tiny bit, so they keep their warm colours. */
  friendGlow: 0.2,
  water: {
    shallow: "#6aa3e0",
    deep: "#3a62b8",
    ripple: "#b9d2ff",
    foam: "#cfdcff",
    sky: "#6f6fd0",
    horizon: "#a083d8",
  },
  lamp: "#ffb35c",
  firefly: "#e4ff8a",
  stars: ["#ffffff", "#ffffff", "#ffffff", "#fff0b8", "#ffd3e6"],
  moon: "#fff3c4",
  moonShade: "#ffd98f",
  moonHalo: "#ffe9b8",
};

/** Seconds between shooting stars, and how often a second one follows. */
export const SHOOTING = { every: [6, 12], double: 0.22, lasts: 1.25 };

/** Colour of the browser's own bar. */
const BAR = { light: "#b4dafc", dark: "#1a1c4a" };

/* ------------------------------------- */

export type Theme = "light" | "dark";
/** Where the choice is remembered. */
export const THEME_KEY = "village-theme";

/** Runs in layout.tsx before the first paint, so the wrong theme never flashes. The browser bar's
 * tag is made here, not by React, so changing it can't clash with React loading the page. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t);var m=document.createElement("meta");m.name="theme-color";m.content=t==="dark"?"${BAR.dark}":"${BAR.light}";document.head.append(m)`;

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export const night = {
  v: typeof document !== "undefined" && currentTheme() === "dark" ? 1 : 0,
  /** True during the plain fade: everything just fades, nothing moves. */
  plain: false,
};

export function ramp([from, to]: readonly number[], v: number) {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** How far along something is (0 to 1), given its moment in WHEN. */
export const phase = (when: readonly number[]) => (night.plain ? night.v : ramp(when, night.v));
export const windowPhase = (house: number) =>
  phase(WHEN.windows.map((t) => t + house * WHEN.nextWindow));
/** How much of the sunset shows. */
export const sunset = () => (night.plain ? 0 : ramp(WHEN.sunsetIn, night.v) * (1 - ramp(WHEN.sunsetOut, night.v)));

const listeners = new Set<() => void>();
export function subscribeTheme(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** The same mixes as in globals.css, for the time between day and night. */
function paintSite(done: boolean) {
  const style = document.documentElement.style;
  const set = (name: string, k: number) =>
    done ? style.removeProperty(name) : style.setProperty(name, `${(k * 100).toFixed(2)}%`);
  set("--n-sky", phase(WHEN.sky));
  set("--n-sunset", sunset());
  set("--n-text", phase(WHEN.text));
}

function paintBrowserBar() {
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", BAR[currentTheme()]));
}

let running = 0;
/** Switches the theme. Pressing again halfway simply turns around. */
export function setTheme(theme: Theme, still: boolean) {
  // From here on the inline values above decide what shows.
  if (!running) night.plain = still;
  paintSite(false);
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // private browsing: the choice just isn't remembered
  }
  paintBrowserBar();
  listeners.forEach((cb) => cb());

  const goal = theme === "dark" ? 1 : 0;
  const seconds = still ? FADE : goal ? NIGHTFALL : SUNRISE;
  cancelAnimationFrame(running);
  let last = 0;
  const step = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    night.v += Math.sign(goal - night.v) * Math.min(Math.abs(goal - night.v), dt / seconds);
    const done = night.v === goal;
    if (done) night.plain = false;
    running = done ? 0 : requestAnimationFrame(step);
    paintSite(done);
  };
  running = requestAnimationFrame(step);
}

/** Mixes the way CSS does, so the fog and the sky behind it always match. */
const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const horizon = { day: parts(HORIZON.day), sunset: parts(HORIZON.sunset), night: parts(HORIZON.night) };
export function horizonColor(out: Color) {
  const n = phase(WHEN.sky);
  const s = sunset();
  const [r, g, b] = [0, 1, 2].map((i) => {
    const base = horizon.day[i] + (horizon.night[i] - horizon.day[i]) * n;
    return base + (horizon.sunset[i] - base) * s;
  });
  return out.setRGB(r, g, b, "srgb");
}
