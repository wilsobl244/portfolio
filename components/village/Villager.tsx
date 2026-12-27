"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import { NIGHT, WHEN, currentTheme, phase } from "./night";
import { selfLit, setAll, useNight } from "./useNight";
import { VILLAGER_SCALE, isBlocked, placeOnPlanet, seeded } from "./world";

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

export type VillagerSpec = {
  name: string;
  x: number;
  z: number;
  seed: number;
  lines: string[];
  /** Said now and then at night. */
  nightLines: string[];
};

type Bones = {
  leftHip?: THREE.Object3D;
  rightHip?: THREE.Object3D;
  leftShoulder?: THREE.Object3D;
  rightShoulder?: THREE.Object3D;
  neck?: THREE.Object3D;
  waist?: THREE.Object3D;
};

const WALK_SPEED = 1.1; // units per second
const CAMERA_Z = 16.5; // villagers turn towards this point to "look at" you
const TURN_SPEED = 5;
const DAY_SHADOW = new THREE.Color("#ffffff");
const NIGHT_SHADOW = new THREE.Color(NIGHT.gubbyShadow);

export function Villager({ spec, still }: { spec: VillagerSpec; still: boolean }) {
  const { scene } = useGLTF(MODEL, false, true);

  // Each villager needs its own skeleton, so clone with SkeletonUtils.
  const { model, lit } = useMemo(() => {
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
    return { model, lit };
  }, [scene]);

  const shadow = useRef<THREE.MeshBasicMaterial>(null);
  useNight(() => {
    shadow.current?.color.lerpColors(DAY_SHADOW, NIGHT_SHADOW, phase(WHEN.lights));
    setAll(lit, "emissiveIntensity", NIGHT.friendGlow * phase(WHEN.lights));
  }, lit);

  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  // Bones are looked up from the rendered model on the first frame.
  const bones = useRef<Bones | null>(null);

  // All wandering state lives in a ref so it never causes re-renders.
  const brain = useRef({
    rand: seeded(spec.seed),
    x: spec.x,
    z: spec.z,
    yaw: Math.atan2(-spec.x, CAMERA_Z - spec.z), // starts out facing you
    tx: spec.x,
    tz: spec.z,
    walking: false,
    wait: 5 + (spec.seed % 3),
    phase: 0,
    time: 0, // drives breathing and looking around; stops when paused
    flow: 0,
    blend: 0, // 0 = idle pose, 1 = full walk swing
    hop: 0, // little jump when clicked
    faceYaw: null as number | null, // direction to turn to while standing still
  });

  const [line, setLine] = useState<string | null>(null);

  useEffect(() => {
    if (!line) return;
    const t = setTimeout(() => setLine(null), 3200);
    return () => clearTimeout(t);
  }, [line]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const b = brain.current;
    const r = b.rand;

    if (!still && !line) {
      if (b.walking) {
        const dx = b.tx - b.x;
        const dz = b.tz - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.15) {
          b.walking = false;
          b.wait = 1.5 + r() * 4;
          // sometimes stop and look at the visitor
          b.faceYaw = r() < 0.5 ? Math.atan2(-b.x, CAMERA_Z - b.z) : null;
        } else {
          // turn smoothly towards the target, walk forward
          const want = Math.atan2(dx, dz);
          let diff = want - b.yaw;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          b.yaw += diff * Math.min(1, TURN_SPEED * dt);
          const facing = Math.abs(diff) < 0.6 ? 1 : 0.3;
          const step = Math.min(dist, WALK_SPEED * dt * facing);
          const nx = b.x + Math.sin(b.yaw) * step;
          const nz = b.z + Math.cos(b.yaw) * step;
          if (isBlocked(nx, nz, 0.2)) {
            b.walking = false;
            b.wait = 0.4 + r();
          } else {
            b.x = nx;
            b.z = nz;
          }
        }
      } else {
        b.wait -= dt;
        if (b.wait <= 0) {
          // pick a nearby open spot to stroll to
          for (let i = 0; i < 12; i++) {
            const a = r() * Math.PI * 2;
            const d = 2 + r() * 5;
            const tx = b.x + Math.sin(a) * d;
            const tz = b.z + Math.cos(a) * d;
            if (!isBlocked(tx, tz)) {
              b.tx = tx;
              b.tz = tz;
              b.walking = true;
              b.faceYaw = null;
              break;
            }
          }
          if (!b.walking) b.wait = 0.5;
        }
      }
    }

    const moving = b.walking && !still && !line;
    if (!moving && b.faceYaw !== null) {
      let diff = b.faceYaw - b.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      b.yaw += diff * Math.min(1, 4 * dt);
    }
    b.blend = THREE.MathUtils.damp(b.blend, moving ? 1 : 0, 8, dt);
    b.phase += dt * 9 * b.blend;
    b.hop = Math.max(0, b.hop - dt * 2.5);

    if (root.current) placeOnPlanet(root.current, b.x, b.z, b.yaw);

    // --- pose the bones ---
    const swing = Math.sin(b.phase) * 0.55 * b.blend;
    // keep going while talking, so a clicked villager still waves
    b.flow = THREE.MathUtils.damp(b.flow, still && !line ? 0 : 1, 3, dt);
    b.time += dt * b.flow;
    const t = b.time + spec.seed;
    if (!bones.current && body.current) {
      const get = (n: string) => body.current?.getObjectByName(n) ?? undefined;
      bones.current = {
        leftHip: get("LeftHip"),
        rightHip: get("RightHip"),
        leftShoulder: get("LeftShoulder"),
        rightShoulder: get("RightShoulder"),
        neck: get("Neck"),
        waist: get("Waist"),
      };
    }
    const { leftHip, rightHip, leftShoulder, rightShoulder, neck, waist } = bones.current ?? {};
    if (leftHip) leftHip.rotation.x = swing;
    if (rightHip) rightHip.rotation.x = -swing;
    if (leftShoulder) {
      leftShoulder.rotation.x = -swing * 0.8;
      leftShoulder.rotation.z = line ? -0.4 - Math.sin(t * 14) * 0.35 : 0; // wave
    }
    if (rightShoulder) rightShoulder.rotation.x = swing * 0.8;
    if (waist) waist.rotation.y = Math.sin(b.phase) * 0.08 * b.blend;
    if (neck) {
      // idle: gentle look-around; walking: slight bob
      neck.rotation.y = (1 - b.blend) * Math.sin(t * 0.5) * 0.25;
      neck.rotation.z = Math.sin(t * 1.3) * 0.04;
    }

    if (body.current) {
      const bob = Math.abs(Math.sin(b.phase)) * 0.25 * b.blend;
      const breathe = Math.sin(t * 2) * 0.03 * (1 - b.blend);
      const hop = Math.sin(b.hop * Math.PI) * 1.2;
      body.current.position.y = bob + hop;
      body.current.scale.set(1 - breathe * 0.5, 1 + breathe, 1 - breathe * 0.5);
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const b = brain.current;
    b.walking = false;
    b.hop = 1;
    b.faceYaw = Math.atan2(-b.x, CAMERA_Z - b.z); // turn to say hi
    const lines = currentTheme() === "dark" && b.rand() < 0.6 ? spec.nightLines : spec.lines;
    setLine(lines[Math.floor(b.rand() * lines.length)]);
  };

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} renderOrder={1}>
        <circleGeometry args={[0.75, 24]} />
        <meshBasicMaterial ref={shadow} map={getBlobTexture()} transparent depthWrite={false} />
      </mesh>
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
      {line && (
        <Html position={[0, 2.4, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div className="speech-bubble">
            <span className="speech-name">{spec.name}</span>
            {line}
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload(MODEL, false, true);
