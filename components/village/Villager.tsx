"use client";

import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import { Bubble, useSay } from "./Bubble";
import { makeGubby, STEP } from "./gubbyPose";
import { NIGHT, WHEN, currentTheme, phase } from "./night";
import { selfLit, setAll, useNight } from "./useNight";
import { VILLAGER_SCALE, placeOnPlanet, seeded } from "./world";
import { wander } from "./wander";

const MODEL = "/models/gubby.glb";

/** Soft round shadow texture, shared by every villager. */
let blobTexture: THREE.Texture | null = null;
function getBlobTexture() {
  if (blobTexture) return blobTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(90, 110, 60, 0.45)");
  g.addColorStop(0.6, "rgba(90, 110, 60, 0.25)");
  g.addColorStop(1, "rgba(90, 110, 60, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  blobTexture = new THREE.CanvasTexture(c);
  return blobTexture;
}

/** A soft round shadow on the grass. */
export function BlobShadow({ size }: { size: number }) {
  const shadow = useRef<THREE.MeshBasicMaterial>(null);
  useNight(() => shadow.current?.color.lerpColors(DAY_SHADOW, NIGHT_SHADOW, phase(WHEN.lights)));
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} renderOrder={1}>
      <circleGeometry args={[size, 24]} />
      <meshBasicMaterial ref={shadow} map={getBlobTexture()} transparent depthWrite={false} />
    </mesh>
  );
}

export type VillagerSpec = {
  name: string;
  x: number;
  z: number;
  seed: number;
  lines: string[];
  /** Said now and then at night. */
  nightLines: string[];
};

/** Where the speech bubble starts, just above the ears. */
const HEAD = 1.85;
const CAMERA_Z = 16.5; // villagers turn towards this point to "look at" you
const DAY_SHADOW = new THREE.Color("#ffffff");
const NIGHT_SHADOW = new THREE.Color(NIGHT.gubbyShadow);

export function Villager({ spec, still }: { spec: VillagerSpec; still: boolean }) {
  const { scene } = useGLTF(MODEL, false, true);

  // Each villager needs its own skeleton, so clone with SkeletonUtils.
  const { model, lit, pose } = useMemo(() => {
    const model = cloneSkinned(scene);
    const lit: THREE.MeshStandardMaterial[] = [];
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        // Real shadows for 20k-triangle skinned models are costly; a soft
        // blob underneath (see below) is cheaper and cuter.
        m.castShadow = false;
        m.frustumCulled = false; // skinned bounds are unreliable
        m.raycast = () => {}; // clicks hit the cheap capsule below instead
        // Roblox exports leave metalness at the glTF default of 1, which looks dark.
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        mat.metalness = 0;
        // Roblox also bakes its default grey part colour into the vertex
        // colours, which would darken the texture by ~36%.
        mat.vertexColors = false;
        mat.roughness = 0.75;
        m.material = mat;
        lit.push(selfLit(mat));
      }
    });
    // made together with the model, so it can never end up moving an old copy
    return { model, lit, pose: makeGubby(model) };
  }, [scene]);

  useNight(() => setAll(lit, "emissiveIntensity", NIGHT.friendGlow * phase(WHEN.lights)), lit);

  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  // All wandering state lives in a ref so it never causes re-renders.
  const brain = useRef({
    rand: seeded(spec.seed),
    x: spec.x,
    z: spec.z,
    yaw: Math.atan2(-spec.x, CAMERA_Z - spec.z), // starts out facing you
    tx: spec.x,
    tz: spec.z,
    walking: false,
    stuck: 0,
    wait: 1.5 + (spec.seed % 3),
    time: 0, // drives breathing and looking around; stops when paused
    flow: 0,
    pace: 0,
    steps: 0,
    walk: 0, // 0 = standing, 1 = walking
    wave: 0,
    clicked: 9, // seconds since the last click, for the jump
    faceYaw: null as number | null, // direction to turn to while standing still
  });

  const [line, speak] = useSay();
  const shadow = useRef<THREE.Group>(null);
  /** How high the jump is right now; the speech bubble rides on it. */
  const air = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const b = brain.current;

    const from = { x: b.x, z: b.z, yaw: b.yaw };
    if (!still && !line) wander(b, dt);
    else b.pace = 0;

    const moving = b.walking && !still && !line;
    if (!moving && b.faceYaw !== null) {
      let diff = b.faceYaw - b.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      b.yaw += diff * Math.min(1, 4 * dt);
    }
    // steps follow the ground really covered, so the feet don't slide; turning on the spot takes little hops
    const covered = Math.hypot(b.x - from.x, b.z - from.z);
    const spin = Math.abs(b.yaw - from.yaw) / Math.max(dt, 0.001);
    const pace = THREE.MathUtils.clamp(covered / Math.max(dt, 0.001) / 0.7, 0, 1);
    const shuffle = THREE.MathUtils.clamp(spin / 2.2, 0, 1) * (1 - pace);
    b.walk = THREE.MathUtils.damp(b.walk, Math.max(pace, shuffle * 0.6), 10, dt);
    b.steps += covered / STEP + shuffle * 2.6 * dt;
    b.clicked += dt;
    // keep going while talking, so a clicked villager still waves
    b.flow = THREE.MathUtils.damp(b.flow, still && !line ? 0 : 1, 3, dt);
    b.time += dt * b.flow;
    b.wave = THREE.MathUtils.damp(b.wave, line ? 1 : 0, 9, dt);

    if (root.current) placeOnPlanet(root.current, b.x, b.z, b.yaw);
    if (!body.current) return;
    air.current = pose(body.current, { ...b, time: b.time + spec.seed }, dt);
    shadow.current?.scale.setScalar(1 - air.current * 0.35);
  }, -2);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const b = brain.current;
    b.walking = false;
    if (b.clicked > 1.1) b.clicked = 0;
    b.faceYaw = Math.atan2(-b.x, CAMERA_Z - b.z); // turn to say hi
    const lines = currentTheme() === "dark" && b.rand() < 0.6 ? spec.nightLines : spec.lines;
    speak(lines[Math.floor(b.rand() * lines.length)]);
  };

  return (
    <group ref={root}>
      <group ref={shadow}>
        <BlobShadow size={0.75} />
      </group>
      <group
        ref={body}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <primitive object={model} scale={VILLAGER_SCALE} />
        <mesh position={[0, 1, 0]}>
          <capsuleGeometry args={[0.6, 0.9, 4, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <Bubble say={line} name={spec.name} tone="berry" y={HEAD} air={air} still={still} />
    </group>
  );
}

useGLTF.preload(MODEL, false, true);
