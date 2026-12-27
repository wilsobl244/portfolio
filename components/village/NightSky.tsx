"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type RootState } from "@react-three/fiber";
import * as THREE from "three";
import { restingView } from "./journey";
import { NIGHT, SHOOTING, WHEN, night, phase } from "./night";
import { seeded } from "./world";

/* ---------- things to tweak ---------- */

const STARS = 620;
/** Where the moon hangs, as part of the screen from the top left, and how wide it is. */
const MOON = { x: 0.9, y: 0.2, size: 0.15 };
const MOON_PHONE = { x: 0.83, y: 0.262, size: 0.18 };
/** The greeting, as [left, bottom, right, top] from -1 to 1: stars are faint here. */
const TEXT = [-1, 0.2, 0, 1];
const TEXT_PHONE = [-1, 0.35, 1, 1];
/** Where shooting stars may appear (middle of the streak, -1 to 1). Never over the greeting. */
const STREAKS = { x: [0.3, 0.82], y: [0.42, 0.82], half: 0.22 };
const STREAKS_PHONE = { x: [-0.35, 0.35], y: [0.16, 0.34], half: 0.4 };

/* Distances from the camera. The clouds are at about 45 to 52. */
const MOON_FAR = 62;
const STREAK_FAR = 66;
const STAR_FAR = 72;
const FOV = 42;

/* ------------------------------------- */

/** Colours for these shaders are written straight to the screen. */
const srgb = (hex: string) => {
  const c = new THREE.Color(hex).convertLinearToSRGB();
  return new THREE.Vector3(c.r, c.g, c.b);
};

const STAR_VERTEX = /* glsl */ `
attribute vec3 aLook; // size, seed, moment it lights up
attribute vec3 aTint;
uniform float uTime, uNight, uPlain, uPx, uAspect;
uniform vec4 uText;
uniform vec3 uMoon;
varying float vAlpha;
varying float vBig;
varying vec3 vTint;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec2 at = gl_Position.xy / gl_Position.w;
  float shown = mix(smoothstep(aLook.z, aLook.z + 0.14, uNight), uNight, uPlain);
  // a little flash as it lights up
  float pop = (1.0 - uPlain) * shown * (1.0 - shown) * 2.4;
  float twinkle = 0.72 + 0.28 * sin(uTime * (0.7 + fract(aLook.y * 7.0) * 1.5) + aLook.y * 40.0);
  vec2 inText = smoothstep(uText.xy - 0.04, uText.xy + 0.04, at) * (1.0 - smoothstep(uText.zw - 0.04, uText.zw + 0.04, at));
  float moon = smoothstep(uMoon.z * 0.85, uMoon.z * 1.25, length((at - uMoon.xy) * vec2(uAspect, 1.0)));
  // melts into the glow just above the hills
  float low = smoothstep(-0.05, 0.3, at.y);
  vAlpha = shown * twinkle * (1.0 - 0.72 * inText.x * inText.y) * moon * (0.35 + 0.65 * low);
  vBig = step(2.6, aLook.x);
  vTint = aTint;
  gl_PointSize = aLook.x * uPx * (vBig > 0.5 ? 5.4 : 1.9) * (1.0 + pop);
}
`;
const STAR_FRAGMENT = /* glsl */ `
varying float vAlpha;
varying float vBig;
varying vec3 vTint;
void main() {
  vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
  float r = length(p);
  float dot_ = 1.0 - smoothstep(0.55, 1.0, r);
  // the biggest ones are soft four-point sparkles
  float cross_ = (1.0 - smoothstep(0.12, 0.62, sqrt(p.x) + sqrt(p.y) - 0.35)) + 0.16 * pow(max(0.0, 1.0 - r), 2.0);
  gl_FragColor = vec4(vTint, vAlpha * clamp(mix(dot_, cross_, vBig), 0.0, 1.0));
}
`;

const QUAD_VERTEX = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** A chunky crescent with round tips, a sleepy face and a soft halo. */
const MOON_FRAGMENT = /* glsl */ `
uniform vec3 uColor, uShade, uHalo, uEye, uCheek;
uniform float uAlpha;
varying vec2 vAt;
float crescent(vec2 p, float d, float ra, float rb) {
  p.y = abs(p.y);
  float a = (ra * ra - rb * rb + d * d) / (2.0 * d);
  float b = sqrt(max(ra * ra - a * a, 0.0));
  if (d * (p.x * b - p.y * a) > d * d * max(b - p.y, 0.0)) return length(p - vec2(a, b));
  return max(length(p) - ra, -(length(p - vec2(d, 0.0)) - rb));
}
// a closed eye: the lower half of a ring
float eye(vec2 p) {
  float ring = abs(length(p) - 0.072);
  float ends = length(vec2(abs(p.x) - 0.072, p.y));
  return (p.y < 0.0 ? ring : ends) - 0.018;
}
void main() {
  vec2 p = vAt * 2.6;             // the moon itself is about 1 across from its middle
  float t = 0.42;                 // tilted back, dozing
  p = mat2(cos(t), -sin(t), sin(t), cos(t)) * p;
  vec2 m = vec2(-p.x, p.y);       // open to the left
  float d = crescent(m, 0.52, 0.88, 0.72) - 0.11;
  float px = fwidth(d);
  float body = 1.0 - smoothstep(-px, px, d);
  // rounder: lighter towards the upper right, warmer along the inner edge
  float light = clamp(0.5 + dot(p, vec2(0.35, 0.45)) + min(-d, 0.3) * 0.6, 0.0, 1.0);
  vec3 color = mix(uShade, uColor, smoothstep(0.1, 0.75, light));
  vec2 f = p - vec2(0.53, -0.02);
  float back = -0.3;              // the face leans less than the moon
  f = mat2(cos(back), -sin(back), sin(back), cos(back)) * f;
  float eyes = min(eye(f - vec2(-0.2, 0.0)), eye(f - vec2(0.2, 0.0)));
  float cheeks = min(length((f - vec2(-0.31, -0.13)) * vec2(0.75, 1.15)), length((f - vec2(0.31, -0.13)) * vec2(0.75, 1.15))) - 0.065;
  color = mix(color, uCheek, 0.8 * (1.0 - smoothstep(-0.02, 0.025, cheeks)));
  color = mix(color, uEye, 1.0 - smoothstep(-px, px, eyes - 0.004));
  float halo = 0.42 * exp(-max(d, 0.0) * 2.6) * (1.0 - smoothstep(0.6, 1.0, length(vAt)));
  gl_FragColor = vec4(mix(uHalo, color, body), max(body, halo) * uAlpha);
}
`;

/** Bright head on the right, sparkly tail tapering to the left. */
const STREAK_FRAGMENT = /* glsl */ `
uniform float uAlpha, uSeed, uTime;
varying vec2 vAt;
float hash(float n) { return fract(sin(n * 91.7 + uSeed) * 4375.5); }
void main() {
  float along = clamp(vAt.x * 0.5 + 0.5, 0.0, 1.0);
  float width = mix(0.03, 0.2, along * along);
  float tail = exp(-pow(vAt.y / width, 2.0)) * along * along * 0.85 * (1.0 - smoothstep(0.78, 0.86, vAt.x));
  float head = exp(-dot((vAt - vec2(0.8, 0.0)) * vec2(14.0, 2.6), (vAt - vec2(0.8, 0.0)) * vec2(14.0, 2.6)));
  float glitter = 0.0;
  for (int i = 0; i < 12; i++) {
    float n = float(i);
    vec2 at = vec2(hash(n) * 1.7 - 0.95, (hash(n + 20.0) - 0.5) * 0.9 * (0.35 + hash(n) * 0.6));
    vec2 d = (vAt - at) * vec2(22.0, 2.6);
    glitter += exp(-dot(d, d) * 5.0) * (0.45 + 0.55 * sin(uTime * 13.0 + n * 2.4)) * hash(n);
  }
  vec3 color = mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.99, 0.94), along);
  gl_FragColor = vec4(color, clamp(tail + head * 1.4 + glitter, 0.0, 1.0) * uAlpha);
}
`;

const shader = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false });

/** Overshoots a little at the end, then settles. */
const bounce = (t: number) => {
  const k = t - 1;
  return 1 + 2.1 * k * k * k + 1.1 * k * k;
};

type Streak = { from: THREE.Vector3; to: THREE.Vector3; age: number };

function makeSky() {
  const rand = seeded(31);
  const at: number[] = [];
  const look: number[] = [];
  const tint: number[] = [];
  const tints = NIGHT.stars.map(srgb);
  for (let i = 0; i < STARS; i++) {
    const side = (rand() - 0.5) * 2.3;
    const up = -0.02 + rand() * 0.56;
    at.push(
      Math.sin(side) * Math.cos(up) * STAR_FAR,
      5.6 + Math.sin(up) * STAR_FAR,
      16.5 - Math.cos(side) * Math.cos(up) * STAR_FAR,
    );
    const kind = rand();
    look.push(kind > 0.94 ? 2.7 + rand() * 1.2 : 1.25 + rand() * rand() * 1.5, rand() * 10, 0.42 + rand() * 0.44);
    tint.push(...tints[Math.floor(rand() * tints.length)].toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute("aLook", new THREE.Float32BufferAttribute(look, 3));
  geometry.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 3));
  const stars = new THREE.Points(
    geometry,
    shader(STAR_VERTEX, STAR_FRAGMENT, {
      uTime: { value: 0 },
      uNight: { value: 0 },
      uPlain: { value: 0 },
      uPx: { value: 1 },
      uAspect: { value: 1 },
      uText: { value: new THREE.Vector4() },
      uMoon: { value: new THREE.Vector3() },
    }),
  );
  stars.renderOrder = -4;

  const quad = new THREE.PlaneGeometry(1, 1);
  const moon = new THREE.Mesh(
    quad,
    shader(QUAD_VERTEX, MOON_FRAGMENT, {
      uColor: { value: srgb(NIGHT.moon) },
      uShade: { value: srgb(NIGHT.moonShade) },
      uHalo: { value: srgb(NIGHT.moonHalo) },
      uEye: { value: srgb("#8a6a86") },
      uCheek: { value: srgb("#ffb3a8") },
      uAlpha: { value: 0 },
    }),
  );
  moon.renderOrder = -2;

  const streaks = [0, 1].map((i) => {
    const m = new THREE.Mesh(
      quad,
      shader(QUAD_VERTEX, STREAK_FRAGMENT, {
        uAlpha: { value: 0 },
        uSeed: { value: i },
        uTime: { value: 0 },
      }),
    );
    m.renderOrder = -3;
    m.visible = false;
    return m;
  });
  for (const o of [stars, moon, ...streaks]) {
    o.frustumCulled = false;
    o.raycast = () => {};
  }
  return { stars, moon, streaks };
}
type Sky = ReturnType<typeof makeSky>;

/**
 * The sky is arranged for the camera's resting place, so the moon stays clear
 * of the words on every screen and holds still on trips to a house.
 */
function arrange(size: { width: number; height: number }) {
  const { home, look } = restingView(size.width, size.height);
  const eye = new THREE.PerspectiveCamera(FOV, size.width / size.height, 0.1, 120);
  eye.position.copy(home);
  eye.lookAt(look.x, look.y, look.z);
  eye.updateMatrixWorld();
  const phone = size.width < size.height;
  const shape = size.width / size.height;
  const spot = phone ? MOON_PHONE : MOON;
  // The clouds keep their distance from the middle, so on wide screens the moon
  // does too; on squarer ones it moves out, away from the heart.
  const x = phone ? spot.x : Math.min(spot.x + THREE.MathUtils.clamp((1.75 - shape) * 0.09, 0, 0.035), 0.5 + 0.72 / shape);
  const across = spot.size * (phone ? size.width : Math.min(size.height, size.width / 1.8)); // pixels
  const far = (x: number, y: number, distance: number) => {
    const v = new THREE.Vector3(x, y, 0.5).unproject(eye).sub(eye.position).normalize();
    return v.multiplyScalar(distance).add(eye.position);
  };
  const ndc = { x: x * 2 - 1, y: 1 - spot.y * 2 };
  const unit = (2 * MOON_FAR * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / size.height;
  return {
    phone,
    far,
    turn: eye.quaternion.clone(),
    moonAt: far(ndc.x, ndc.y, MOON_FAR),
    moonSize: across * unit * 2.6, // the square around it also holds the halo
    moonNdc: new THREE.Vector3(ndc.x, ndc.y, across / size.height),
    text: new THREE.Vector4().fromArray(phone ? TEXT_PHONE : TEXT),
  };
}
type View = ReturnType<typeof arrange>;

const newState = () => ({
  time: 0,
  flow: 0,
  /** Seconds until the next shooting star, and until its companion. */
  wait: 3.5,
  next: -1,
  rand: seeded(8),
  live: [null, null] as (Streak | null)[],
});

/** Moves the whole sky on by one frame. */
function animate(
  { stars, moon, streaks }: Sky,
  view: View,
  s: ReturnType<typeof newState>,
  { gl, camera, size: { width, height } }: Pick<RootState, "gl" | "camera" | "size">,
  still: boolean,
  rawDt: number,
) {
  const dt = Math.min(rawDt, 0.05);
  s.flow = THREE.MathUtils.damp(s.flow, still ? 0 : 1, 3, dt);
  if (still && s.flow < 0.005) s.flow = 0;
  const step = dt * s.flow;
  s.time += step;

  const u = (stars.material as THREE.ShaderMaterial).uniforms;
  u.uTime.value = s.time;
  u.uNight.value = night.v;
  u.uPlain.value = night.plain ? 1 : 0;
  u.uPx.value = gl.getPixelRatio() * THREE.MathUtils.clamp(height / 832, 0.85, 1.4);
  u.uAspect.value = width / height;
  u.uText.value = view.text;
  u.uMoon.value = view.moonNdc;

  // the moon rises in an arc from behind the hills
  const t = night.plain ? 1 : THREE.MathUtils.clamp((night.v - WHEN.moon[0]) / (WHEN.moon[1] - WHEN.moon[0]), 0, 1);
  const up = bounce(t);
  const climb = view.moonAt.y + 14;
  moon.position.copy(view.moonAt);
  moon.position.y += (up - 1) * climb + Math.sin(s.time * 0.35) * 0.18;
  moon.position.x += (1 - up) * 6 * (view.phone ? 0.4 : 1);
  moon.quaternion.copy(view.turn);
  moon.rotateZ((1 - up) * -0.7 + Math.sin(s.time * 0.5) * 0.025);
  moon.scale.setScalar(view.moonSize);
  (moon.material as THREE.ShaderMaterial).uniforms.uAlpha.value = night.plain ? night.v : Math.min(1, t * 6);

  // shooting stars
  const between = ([a, b]: number[]) => a + s.rand() * (b - a);
  const launch = () => {
    const slot = s.live.indexOf(null);
    if (slot < 0) return;
    const area = view.phone ? STREAKS_PHONE : STREAKS;
    const x = between(area.x);
    const y = between(area.y);
    const way = s.rand() < 0.7 ? -1 : 1;
    const drop = area.half * between([0.45, 0.75]) * (view.phone ? 0.35 : 1);
    s.live[slot] = {
      from: view.far(x - way * area.half, y + drop, STREAK_FAR),
      to: view.far(x + way * area.half, y - drop, STREAK_FAR),
      age: 0,
    };
  };
  if (night.v === 1) {
    s.wait -= step;
    if (s.next > 0 && (s.next -= step) <= 0) launch();
    if (s.wait <= 0) {
      launch();
      if (s.rand() < SHOOTING.double) s.next = 0.55;
      s.wait = between(SHOOTING.every);
    }
  }
  streaks.forEach((m, i) => {
    const live = s.live[i];
    m.visible = !!live;
    if (!live) return;
    live.age += step / SHOOTING.lasts;
    if (live.age >= 1) {
      s.live[i] = null;
      m.visible = false;
      return;
    }
    const a = live.age;
    const way = live.to.clone().sub(live.from);
    const whole = way.length();
    const gone = 1 - (1 - a) * (1 - a); // quick, then slowing down
    const length = whole * 0.7 * Math.min(1, a * 4);
    way.normalize();
    const toEye = camera.position.clone().sub(live.from).normalize();
    const across = toEye.clone().cross(way).normalize();
    m.position.copy(live.from).addScaledVector(way, whole * gone - length / 2);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(way, across, way.clone().cross(across)));
    m.scale.set(length, 1.9, 1);
    const { uniforms } = m.material as THREE.ShaderMaterial;
    uniforms.uAlpha.value = Math.min(1, a * 6) * (1 - THREE.MathUtils.smoothstep(a, 0.55, 1)) * phase(WHEN.fireflies);
    uniforms.uTime.value = s.time;
  });
}

/** The moon, the stars and now and then a shooting star. */
export function NightSky({ still }: { still: boolean }) {
  const root = useRef<THREE.Group>(null);
  const { width, height } = useThree((s) => s.size);
  const { gl, camera, scene } = useThree();
  const sky = useMemo(() => makeSky(), []);
  const view = useMemo(() => arrange({ width, height }), [width, height]);
  const state = useRef(newState());

  // Get the shaders ready now, so the first nightfall doesn't stutter.
  useEffect(() => {
    if (root.current) gl.compile(root.current, camera, scene);
  }, [gl, camera, scene]);

  useFrame((frame, rawDt) => {
    if (!root.current) return;
    root.current.visible = night.v > 0;
    if (night.v) animate(sky, view, state.current, frame, still, rawDt);
  });

  return (
    <group ref={root} visible={false}>
      <primitive object={sky.stars} />
      <primitive object={sky.moon} />
      {sky.streaks.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}
