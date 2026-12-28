"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LIGHT, NIGHT, WHEN, horizonColor, night, phase, sunset, windowPhase } from "./night";
import { OnPlanet } from "./Props";
import { setAll, useNight } from "./useNight";
import { DOORSTEPS, LANTERN, TALL, groundY, seeded } from "./world";

const DAY_SKY = new THREE.Color(LIGHT.day.sky);
const NIGHT_SKY = new THREE.Color(LIGHT.night.sky);
const DAY_GROUND = new THREE.Color(LIGHT.day.ground);
const NIGHT_GROUND = new THREE.Color(LIGHT.night.ground);
const DAY_SUN = new THREE.Color(LIGHT.day.sun);
const NIGHT_SUN = new THREE.Color(LIGHT.night.sun);
const SUNSET = new THREE.Color(LIGHT.sunset);
const DAY_FROM = new THREE.Vector3().fromArray(LIGHT.day.from);
const NIGHT_FROM = new THREE.Vector3().fromArray(LIGHT.night.from);

/** Sun and moon light, and the fog. One pair of lights that changes colour. */
export function Lights() {
  const sky = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);

  useNight(() => {
    const n = phase(WHEN.lights);
    const warm = sunset();
    if (scene.fog) horizonColor(scene.fog.color);
    if (sky.current) {
      sky.current.color.lerpColors(DAY_SKY, NIGHT_SKY, n).lerp(SUNSET, warm * 0.3);
      sky.current.groundColor.lerpColors(DAY_GROUND, NIGHT_GROUND, n);
      sky.current.intensity = THREE.MathUtils.lerp(LIGHT.day.soft, LIGHT.night.soft, n);
    }
    if (sun.current) {
      sun.current.color.lerpColors(DAY_SUN, NIGHT_SUN, n).lerp(SUNSET, warm * 0.7);
      sun.current.intensity = THREE.MathUtils.lerp(LIGHT.day.strength, LIGHT.night.strength, n);
      sun.current.position.lerpVectors(DAY_FROM, NIGHT_FROM, night.plain ? Math.round(n) : n);
    }
  });

  return (
    <>
      <fog attach="fog" args={TALL ? ["#ffffff", 46, 100] : ["#ffffff", 26, 60]} />
      <hemisphereLight ref={sky} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-radius={2.5}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      />
    </>
  );
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    g.addColorStop(k, `rgba(255, 255, 255, ${(1 - k) ** 2 * (1 + 2 * k)})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const FIREFLY_VERTEX = /* glsl */ `
attribute float aSeed;
uniform float uTime, uPx, uShown;
varying float vAlpha;
void main() {
  float t = uTime * (0.8 + fract(aSeed * 3.7) * 0.4) + aSeed * 20.0;
  vec3 p = position + vec3(
    sin(t * 0.31) * 0.8 + sin(t * 0.73) * 0.25,
    sin(t * 0.47 + 1.0) * 0.3,
    cos(t * 0.37) * 0.6
  );
  vec4 seen = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * seen;
  // slowly on, slowly off, never quite in step
  vAlpha = uShown * (0.12 + 0.88 * smoothstep(-0.35, 0.65, sin(t * 0.95)));
  gl_PointSize = uPx * 0.85 / -seen.z;
}
`;
const FIREFLY_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float core = 1.0 - smoothstep(0.1, 0.2, r);
  float glow = 0.5 * pow(max(0.0, 1.0 - r), 2.0);
  gl_FragColor = vec4(mix(uColor, vec3(1.0, 1.0, 0.88), core), (core + glow * (1.0 - core)) * vAlpha);
}
`;

/** Around the pond and at the foot of the trees: [x, height, z]. */
const FIREFLIES = [
  [-3.6, 1.1, 0.2], [-1.6, 1.7, -1.6], [1.4, 1.3, -1.4], [3.7, 1.5, 0.4], [2.6, 1, 4.4], [-2.4, 0.9, 5],
  [-9.6, 1.5, 1.6], [-4.4, 2.2, -8], [5.4, 2.4, -7.6], [9.8, 1.4, 1], [-10.4, 1.9, -5.4], [6.2, 1.2, 4],
];

/** Everything that only shines at night: door light, a lantern and fireflies. */
export function NightLights({ still }: { still: boolean }) {
  const root = useRef<THREE.Group>(null);
  const lantern = useRef<THREE.Group>(null);
  const { gl, camera, scene } = useThree();
  const clock = useRef({ time: 0, flow: 0 });

  const look = useMemo(() => {
    const map = glowTexture();
    const glow = () =>
      new THREE.MeshBasicMaterial({
        map,
        color: NIGHT.lamp,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
    const rand = seeded(77);
    const flies = new THREE.BufferGeometry();
    flies.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(FIREFLIES.flatMap(([x, y, z]) => [x, groundY(x, z) + y, z]), 3),
    );
    flies.setAttribute("aSeed", new THREE.Float32BufferAttribute(FIREFLIES.map(() => rand()), 1));
    const c = new THREE.Color(NIGHT.firefly).convertLinearToSRGB();
    const uniforms = {
      uTime: { value: 0 },
      uPx: { value: 1 },
      uShown: { value: 0 },
      uColor: { value: new THREE.Vector3(c.r, c.g, c.b) },
    };
    const points = new THREE.Points(
      flies,
      new THREE.ShaderMaterial({
        vertexShader: FIREFLY_VERTEX,
        fragmentShader: FIREFLY_FRAGMENT,
        uniforms,
        transparent: true,
        depthWrite: false,
      }),
    );
    points.frustumCulled = false;
    points.raycast = () => {};
    return {
      doors: DOORSTEPS.map(glow),
      pool: glow(),
      halo: new THREE.SpriteMaterial({
        map,
        color: NIGHT.lamp,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      points,
      flies: uniforms,
    };
  }, []);

  useEffect(() => {
    if (root.current) gl.compile(root.current, camera, scene);
  }, [gl, camera, scene]);

  useNight(() => {
    look.doors.forEach((m, i) => setAll([m], "opacity", windowPhase(i) * 0.6));
    const lit = phase(WHEN.lantern);
    setAll([look.pool], "opacity", lit * 0.42);
    setAll([look.halo], "opacity", lit * 0.6);
    // hops into place with a little overshoot
    const pop = night.plain ? 1 : lit * (1 + 0.6 * Math.sin(lit * Math.PI) * (lit > 0.5 ? 0.35 : 0));
    lantern.current?.scale.setScalar(Math.max(pop, 0.001));
    setAll([look.flies.uShown], "value", phase(WHEN.fireflies));
  }, look);

  useFrame(({ size }, rawDt) => {
    if (!root.current) return;
    root.current.visible = night.v > 0;
    if (!night.v) return;
    const dt = Math.min(rawDt, 0.05);
    const c = clock.current;
    c.flow = THREE.MathUtils.damp(c.flow, still ? 0 : 1, 3, dt);
    if (still && c.flow < 0.005) c.flow = 0;
    c.time += dt * c.flow;
    setAll([look.flies.uTime], "value", c.time);
    // screen pixels per unit, at a distance of 1
    setAll([look.flies.uPx], "value", (size.height * gl.getPixelRatio()) / (2 * Math.tan((21 * Math.PI) / 180)));
  });

  const none = () => null;
  return (
    <group ref={root} visible={false}>
      {DOORSTEPS.map((d, i) => (
        <OnPlanet key={i} x={d.x} z={d.z} yaw={d.yaw} lift={0.07}>
          <mesh rotation-x={-Math.PI / 2} scale={[3 * d.s, 2.6 * d.s, 1]} material={look.doors[i]} raycast={none}>
            <planeGeometry />
          </mesh>
        </OnPlanet>
      ))}
      <OnPlanet x={LANTERN.x} z={LANTERN.z} yaw={0.3}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.05} scale={3.6} material={look.pool} raycast={none}>
          <planeGeometry />
        </mesh>
        <group ref={lantern}>
          <mesh position-y={0.06} castShadow raycast={none}>
            <cylinderGeometry args={[0.16, 0.19, 0.12, 20]} />
            <meshStandardMaterial color="#f07f8f" emissive="#f07f6f" emissiveIntensity={0.4} roughness={0.6} />
          </mesh>
          <mesh position-y={0.25} raycast={none}>
            <cylinderGeometry args={[0.12, 0.13, 0.28, 20]} />
            <meshBasicMaterial color="#ffe2a0" fog={false} />
          </mesh>
          <mesh position-y={0.43} castShadow raycast={none}>
            <cylinderGeometry args={[0.06, 0.22, 0.13, 20]} />
            <meshStandardMaterial color="#f07f8f" emissive="#f07f6f" emissiveIntensity={0.4} roughness={0.6} />
          </mesh>
          <mesh position-y={0.5} raycast={none}>
            <torusGeometry args={[0.11, 0.016, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#c98a7a" roughness={0.6} />
          </mesh>
          <sprite position={[0, 0.27, 0.05]} scale={1.7} material={look.halo} raycast={none} />
        </group>
      </OnPlanet>
      <primitive object={look.points} />
    </group>
  );
}
