import * as THREE from "three";
import { NIGHT } from "./night";

/* ---------- things to tweak ---------- */

/** By day. The night colours are in night.ts. */
const COLORS = {
  shallow: "#b5eeee", // next to the stones
  deep: "#6cc9de", // middle of the pond
  ripple: "#f4ffff", // flowing white shapes and rings
  foam: "#ffffff", // line around the stones
  sky: "#d9ecff", // reflected sky
  horizon: "#ffdfec", // reflected pink horizon
};
/** Overall speed of the water. 1 = normal. */
const FLOW_SPEED = 1;
/** Height of the waves. Keep small: the lily pads float just above. */
const WAVE_HEIGHT = 0.012;
const RIPPLE_STRENGTH = 0.5;
const REFLECTION_STRENGTH = 0.75;
const SPARKLE_STRENGTH = 0.9;
const FOAM_WIDTH = 0.1;
/** How long a ripple ring lasts (seconds) and how fast it grows (units/s). */
const RING_LIFE = 2.8;
const RING_SPEED = 0.34;

/* ------------------------------------- */

const MAX_RINGS = 8;

/** Same formula as `wave` in the shader, so floating things can ride it. */
function waveAt(x: number, z: number, t: number) {
  return (
    (Math.sin(x * 2.1 + t * 1.1) * 0.5 + Math.sin(z * 2.7 - t * 0.9 + x) * 0.5) * WAVE_HEIGHT
  );
}

const VERTEX_HEAD = /* glsl */ `
attribute float aShore;
uniform mat4 uToPond;
uniform float uTime;
varying vec2 vPond;
varying float vShore;
float wave(vec2 p) {
  return (sin(p.x * 2.1 + uTime * 1.1) * 0.5 + sin(p.y * 2.7 - uTime * 0.9 + p.x) * 0.5)
    * ${WAVE_HEIGHT.toFixed(4)};
}
`;

const VERTEX_MOVE = /* glsl */ `
#include <begin_vertex>
vPond = (uToPond * vec4(position, 1.0)).xz;
vShore = aShore;
transformed.y += wave(vPond) / uToPond[1][1];
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform float uTime;
uniform float uNight;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uRipple;
uniform vec3 uFoam;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec4 uRings[${MAX_RINGS}]; // x, z, start time, strength
varying vec2 vPond;
varying float vShore;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// Rounded, slowly morphing cells. Returns the gap between the two closest
// cell centres, which is 0 on the lines between cells.
float cells(vec2 p) {
  vec2 id = floor(p);
  vec2 f = fract(p);
  float a = 8.0;
  float b = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = 0.5 + 0.38 * sin(uTime * 0.55 + 6.2831 * hash2(id + g));
      float d = length(g + o - f);
      if (d < a) { b = a; a = d; } else if (d < b) { b = d; }
    }
  }
  return b - a;
}
`;

const FRAGMENT_COLOR = /* glsl */ `
#include <color_fragment>
vec2 wp = vPond;

// base: light at the edge, deeper in the middle
vec3 water = mix(uShallow, uDeep, smoothstep(0.05, 1.5, vShore));

// flowing white shapes, bent by slow swirls and broken up into patches
vec2 bend = vec2(sin(wp.y * 2.3 + uTime * 0.5), cos(wp.x * 2.0 - uTime * 0.4)) * 0.16;
bend += vec2(sin(wp.y * 6.5 - uTime * 0.6 + wp.x * 2.0), sin(wp.x * 6.0 + uTime * 0.5 - wp.y * 2.0)) * 0.085;
float gap = cells((wp + bend) * 1.55 + vec2(uTime * 0.07, uTime * 0.04));
float soft = fwidth(gap);
float lines = 1.0 - smoothstep(0.02 - soft, 0.15 + soft, gap);
float patches = smoothstep(-0.7, 0.9, sin(wp.x * 1.3 + uTime * 0.23) + sin(wp.y * 1.7 - uTime * 0.19 + wp.x * 0.6));
water = mix(water, uRipple, lines * mix(0.25, 1.0, patches) * ${RIPPLE_STRENGTH.toFixed(3)});

// pretend reflection: sky tint, stronger the flatter you look at the water
vec2 slope = vec2(
  cos(wp.x * 3.1 + wp.y * 1.2 + uTime * 0.9),
  cos(wp.y * 4.3 - wp.x * 0.8 - uTime * 0.7)
) * 0.07;
vec3 waterUp = normalize((viewMatrix * vec4(-slope.x, 1.0, -slope.y, 0.0)).xyz);
float facing = clamp(dot(normalize(vViewPosition), waterUp), 0.0, 1.0);
float fresnel = pow(1.0 - facing, 2.5);
float band = 0.5 + 0.5 * sin(wp.y * 1.6 + slope.x * 9.0 + uTime * 0.15);
water = mix(water, mix(uSky, uHorizon, band * 0.6), clamp(fresnel * ${REFLECTION_STRENGTH.toFixed(3)}, 0.0, 0.8));

// the moon, broken up by the waves into a shimmering path
if (uNight > 0.0) {
  float row = floor(wp.y * 5.5);
  vec2 any = hash2(vec2(row, 4.0));
  float sway = sin(uTime * (0.5 + any.x * 0.5) + any.y * 6.3);
  float across = wp.x - 0.8 - (any.y - 0.5) * 0.22 - sway * 0.05;
  float wide = mix(0.13, 0.36, any.x) * (0.85 + 0.2 * sway);
  float dash = length(vec2(across / wide, (fract(wp.y * 5.5) - 0.5) / 0.3));
  float shine = 0.75 * (1.0 - smoothstep(0.55, 1.0, dash)) + 0.22 * exp(-across * across * 5.0);
  water = mix(water, vec3(1.0, 0.9, 0.68), shine * uNight * smoothstep(0.15, 0.6, vShore));
}

// expanding rings from the duck and from clicked lily pads
float rings = 0.0;
for (int i = 0; i < ${MAX_RINGS}; i++) {
  float age = (uTime - uRings[i].z) / ${RING_LIFE.toFixed(3)};
  if (age > 0.0 && age < 1.0) {
    float edge = abs(length(wp - uRings[i].xy) - 0.12 - age * ${(RING_LIFE * RING_SPEED).toFixed(3)});
    float fade = (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.12, age);
    rings += (1.0 - smoothstep(0.012, 0.05, edge)) * fade * uRings[i].w;
  }
}
water = mix(water, uRipple, clamp(rings, 0.0, 0.9));

// foam hugging the stones, gently breathing, with a thin second line
float lap = vShore + sin(wp.x * 5.0 + uTime * 0.8) * 0.018 + sin(wp.y * 6.0 - uTime * 0.7) * 0.018;
float foam = 1.0 - smoothstep(${FOAM_WIDTH.toFixed(3)}, ${(FOAM_WIDTH + 0.04).toFixed(3)}, lap);
float echo = 1.0 - smoothstep(0.01, 0.035, abs(lap - ${(FOAM_WIDTH * 2.3).toFixed(3)} - sin(uTime * 0.6) * 0.03));
water = mix(water, uFoam, clamp(foam * 0.85 + echo * 0.35, 0.0, 1.0));

diffuseColor.rgb = water;
`;

const FRAGMENT_GLOW = /* glsl */ `
#include <emissivemap_fragment>
{
  // a few twinkling four-point stars, stretched so they look upright-ish
  vec2 sp = vec2(vPond.x + sin(uTime * 0.2) * 0.12, vPond.y * 0.5) * 2.4;
  vec2 id = floor(sp);
  vec2 rnd = hash2(id + 17.0);
  vec2 d = abs(fract(sp) - 0.3 - rnd * 0.4);
  float twinkle = pow(max(0.0, sin(uTime * (0.7 + rnd.x * 0.6) + rnd.y * 40.0)), 6.0);
  float star = 1.0 - smoothstep(0.0, 0.34 * (0.4 + 0.6 * twinkle), sqrt(d.x) * sqrt(d.y) * 2.0 + length(d));
  totalEmissiveRadiance += vec3(star * twinkle * step(0.45, rnd.x) * ${SPARKLE_STRENGTH.toFixed(3)});
}
`;

/**
 * For every water vertex, stores the distance to the nearest stone so the
 * shader can draw foam around them and tint the water by depth.
 */
function addShoreDistance(water: THREE.Mesh, stones: number[]) {
  const v = new THREE.Vector3();
  const wp = water.geometry.getAttribute("position");
  const shore = new Float32Array(wp.count);
  for (let i = 0; i < wp.count; i++) {
    v.fromBufferAttribute(wp, i).applyMatrix4(water.matrix);
    let best = Infinity;
    for (let j = 0; j < stones.length; j += 2) {
      const dx = stones[j] - v.x;
      const dz = stones[j + 1] - v.z;
      best = Math.min(best, dx * dx + dz * dz);
    }
    shore[i] = Math.sqrt(best);
  }
  water.geometry.setAttribute("aShore", new THREE.BufferAttribute(shore, 1));
}

export type Water = ReturnType<typeof createWater>;

/**
 * Animated pond water for the Water_Surface mesh of pond2.glb.
 * `shore` lists the points (x, z, x, z...) where stones meet the water.
 */
export function createWater(pond: THREE.Object3D, shore: number[]) {
  const mesh = pond.getObjectByName("Water_Surface") as THREE.Mesh;
  mesh.updateMatrix();
  addShoreDistance(mesh, shore);

  const rings = Array.from({ length: MAX_RINGS }, () => new THREE.Vector4(0, 0, -100, 0));
  const color = (c: string) => ({ value: new THREE.Color(c) });
  const uniforms = {
    uTime: { value: 20 },
    uNight: { value: 0 },
    uToPond: { value: mesh.matrix.clone() },
    uRings: { value: rings },
    uShallow: color(COLORS.shallow),
    uDeep: color(COLORS.deep),
    uRipple: color(COLORS.ripple),
    uFoam: color(COLORS.foam),
    uSky: color(COLORS.sky),
    uHorizon: color(COLORS.horizon),
  };

  // Built on a normal three material, so lights, shadows and fog still work.
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      VERTEX_HEAD + shader.vertexShader.replace("#include <begin_vertex>", VERTEX_MOVE);
    shader.fragmentShader =
      FRAGMENT_HEAD +
      shader.fragmentShader
        .replace("#include <color_fragment>", FRAGMENT_COLOR)
        .replace("#include <emissivemap_fragment>", FRAGMENT_GLOW);
  };
  material.customProgramCacheKey = () => "pond-water";

  const tinted = (["shallow", "deep", "ripple", "foam", "sky", "horizon"] as const).map((name) => ({
    now: uniforms[`u${name[0].toUpperCase()}${name.slice(1)}` as "uShallow"].value,
    day: new THREE.Color(COLORS[name]),
    night: new THREE.Color(NIGHT.water[name]),
  }));

  let next = 0;
  let flow = 0; // eases between 0 (paused) and 1

  return {
    attach() {
      mesh.material = material;
      mesh.receiveShadow = true;
    },
    /** Moves the water on and returns the pond's own clock, which stops when paused. */
    update(dt: number, still: boolean) {
      flow = THREE.MathUtils.damp(flow, still ? 0 : 1, 3, dt);
      if (still && flow < 0.005) flow = 0;
      uniforms.uTime.value += dt * flow * FLOW_SPEED;
      return uniforms.uTime.value;
    },
    /** 0 = day, 1 = night. */
    setNight(n: number) {
      uniforms.uNight.value = n;
      for (const c of tinted) c.now.lerpColors(c.day, c.night, n);
    },
    heightAt: (x: number, z: number) => waveAt(x, z, uniforms.uTime.value),
    addRing(x: number, z: number, strength: number) {
      rings[next].set(x, z, uniforms.uTime.value, strength);
      next = (next + 1) % MAX_RINGS;
    },
  };
}
