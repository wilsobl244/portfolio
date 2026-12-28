"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Spring } from "./beePose";
import { Quack } from "./Quack";
import { NIGHT, WHEN, phase } from "./night";
import { OnPlanet } from "./Props";
import { PondRocks, pondShore } from "./Rocks";
import { selfLit, setAll, useNight } from "./useNight";
import { createWater, type Water } from "./water";
import { POND } from "./world";

const POND_MODEL = "/models/pond2.glb";
const DUCK_MODEL = "/models/duck.glb";

/** Sinks the pond slightly so its outer stones touch the curved ground. */
const POND_LIFT = -0.05;
/** Height of the water inside pond2.glb. */
const WATER_Y = 0.24;

const DUCK_SCALE = 0.34;
/** How much of the duck (in its own units) sits below the waterline. */
const DUCK_DRAFT = 0.4;
const SWIM_SPEED = 0.28; // units per second
/** The lily pads start ~1.3 from the centre, so the duck stays well inside. */
const SWIM_RADIUS = 0.6;
/** Seconds between the ripple rings the duck leaves behind. */
const DUCK_RING_EVERY = 1.1;

/* Lily pads (water colours, speed and waves are at the top of water.ts) */
/** A touch smaller than modelled, so turning pads never bump each other. */
const PAD_SIZE = 0.95;
const PAD_BOB = 0.035; // how far they rise
const PAD_TILT = 0.06; // radians
const PAD_TURN = 0.45; // radians, each way
const PAD_DRIFT = 0.008; // sideways; neighbours are close, so keep tiny
const FLOWER_SWAY = 0.09; // radians
const FLOWER_OPEN = 0.07; // 0.07 = 7% wider and narrower

type Pad = {
  node: THREE.Object3D;
  base: { p: THREE.Vector3; yaw: number };
  radius: number;
  flower?: { node: THREE.Object3D; scale: THREE.Vector3 };
  seed: number;
  dip: number; // 1 right after a click, then fades to 0
};

/** Finds the lily pads and remembers how the model originally placed them. */
function findPads(pond: THREE.Object3D): Pad[] {
  const pads: Pad[] = [];
  for (let i = 1; i <= 8; i++) {
    const node = pond.getObjectByName(`Lily_Pad_0${i}`);
    if (!node) continue;
    // The loaded model is shared and cached, so keep the originals on it.
    const flower = node.children.find((c) => c.name.startsWith("Water_Lily"));
    node.userData.base ??= {
      p: node.position.clone(),
      yaw: new THREE.Euler().setFromQuaternion(node.quaternion, "YXZ").y,
    };
    if (flower) flower.userData.baseScale ??= flower.scale.clone();
    let radius = 0;
    node.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || o === flower) return;
      m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox!;
      // vertex data is normalised, so the size lives in the node's scale
      const scale = o === node ? 1 : Math.max(o.scale.x, o.parent === node ? 0 : o.parent!.scale.x);
      radius = Math.max(radius, ((b.max.x - b.min.x) / 2) * scale);
    });
    pads.push({
      node,
      base: node.userData.base,
      radius,
      flower: flower && { node: flower, scale: flower.userData.baseScale },
      seed: i * 2.4,
      dip: 0,
    });
  }
  return pads;
}

function floatPad(pad: Pad, water: Water, t: number, dt: number) {
  const { node, base, seed, flower } = pad;
  const pace = 0.8 + ((seed * 0.37) % 1) * 0.5; // every pad has its own tempo
  pad.dip = Math.max(0, pad.dip - dt / 1.4);
  // springy bounce after a click
  const bounce = pad.dip > 0 ? Math.sin((1 - pad.dip) * Math.PI * 5) * pad.dip * pad.dip : 0;

  const tiltX = Math.sin(t * 0.9 * pace + seed) * PAD_TILT + bounce * 0.16;
  const tiltZ = Math.cos(t * 0.75 * pace + seed * 1.7) * PAD_TILT;
  const x = base.p.x + Math.sin(t * 0.3 * pace + seed) * PAD_DRIFT;
  const z = base.p.z + Math.cos(t * 0.35 * pace + seed) * PAD_DRIFT;
  // Only ever rise from the resting height, by enough to keep the tilted
  // edge above water. A click presses the pad down to that lowest point.
  const clear = pad.radius * PAD_SIZE * Math.hypot(tiltX, tiltZ);
  const bob = (0.5 + 0.5 * Math.sin(t * 1.3 * pace + seed)) * PAD_BOB;
  const lift = Math.max(0, bob * (1 - pad.dip) - bounce * 0.07);
  node.position.set(x, base.p.y + water.heightAt(x, z) + clear + lift, z);
  node.rotation.set(tiltX, base.yaw + Math.sin(t * 0.22 * pace + seed) * PAD_TURN, tiltZ, "YXZ");
  node.scale.setScalar(PAD_SIZE * (1 - bounce * 0.08));

  if (flower) {
    const open = Math.sin(t * 0.8 * pace + seed) * FLOWER_OPEN;
    flower.node.rotation.set(
      Math.sin(t * 1.1 * pace + seed) * FLOWER_SWAY,
      0,
      Math.cos(t * 0.95 * pace + seed) * FLOWER_SWAY,
    );
    flower.node.scale.copy(flower.scale);
    flower.node.scale.x *= 1 + open;
    flower.node.scale.z *= 1 + open;
    flower.node.scale.y *= 1 - open;
  }
}

function Duck({ still, water }: { still: boolean; water: Water }) {
  const { scene, animations } = useGLTF(DUCK_MODEL, false, true);
  const root = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, root);
  const swim = useRef({ angle: 0.6, speed: 0, ring: 0, squash: new Spring(260, 9) });
  // Counts clicks, so clicking again quacks again.
  const [quacks, setQuacks] = useState(0);
  const [talking, setTalking] = useState(false);

  const lit = useMemo(() => {
    const lit: THREE.MeshStandardMaterial[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) lit.push(selfLit((o as THREE.Mesh).material as THREE.MeshStandardMaterial));
    });
    return lit;
  }, [scene]);
  useNight(() => setAll(lit, "emissiveIntensity", NIGHT.friendGlow * phase(WHEN.lights)), lit);

  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.frustumCulled = false; // skinned bounds are unreliable
        m.raycast = () => {}; // clicks hit the cheap sphere below instead
      }
    });
  }, [scene]);

  useEffect(() => {
    if (still) return;
    const idle = actions.Idle_Bob;
    idle?.reset().fadeIn(0.4).play();
    return () => {
      idle?.fadeOut(0.4);
    };
  }, [actions, still]);

  useEffect(() => {
    if (!quacks) return;
    for (const name of ["Quack", "Wing_Flap"]) {
      actions[name]?.reset().setLoop(THREE.LoopRepeat, 2).play();
    }
    const t = setTimeout(() => setTalking(false), 1900);
    return () => clearTimeout(t);
  }, [actions, quacks]);

  useFrame((_, rawDt) => {
    if (!root.current) return;
    const dt = Math.min(rawDt, 0.05);
    const s = swim.current;
    s.speed = THREE.MathUtils.damp(s.speed, still || talking ? 0 : SWIM_SPEED, 3, dt);
    s.angle += (s.speed / SWIM_RADIUS) * dt;
    root.current.position.set(
      Math.cos(s.angle) * SWIM_RADIUS,
      WATER_Y - DUCK_DRAFT * DUCK_SCALE,
      Math.sin(s.angle) * SWIM_RADIUS,
    );
    if (s.speed > SWIM_SPEED * 0.4) s.ring += dt;
    if (s.ring > DUCK_RING_EVERY) {
      s.ring = 0;
      water.addRing(root.current.position.x, root.current.position.z, 0.6);
    }
    const squash = s.squash.to(0, dt);
    root.current.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
    // The model faces +z; turn it along the circle.
    root.current.rotation.y = -s.angle;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setQuacks((n) => n + 1);
    setTalking(true);
    swim.current.squash.speed = -7; // ducks down, then springs up
    const p = root.current?.position;
    if (p && !still) water.addRing(p.x, p.z, 1);
  };

  return (
    <group
      ref={root}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <primitive object={scene} scale={DUCK_SCALE} />
      <mesh position={[0, 0.4, 0]}>
        <sphereGeometry args={[0.55, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {talking && <Quack count={quacks} y={1} />}
    </group>
  );
}

export function Pond({ still }: { still: boolean }) {
  const { scene, animations } = useGLTF(POND_MODEL, false, true);

  const { root, water, pads } = useMemo(() => {
    const pads = findPads(scene);
    const clickable = new Set<THREE.Object3D>();
    for (const p of pads) p.node.traverse((o) => clickable.add(o));
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.receiveShadow = true;
      // only the lily pads react to the mouse; skip the rest, it's cheaper
      if (!clickable.has(o)) m.raycast = () => {};
    });
    return { root: scene, water: createWater(scene, pondShore(WATER_Y)), pads };
  }, [scene]);

  useLayoutEffect(() => water.attach(), [water]);
  useNight(() => water.setNight(phase(WHEN.lights)), water);

  // The model's own loop sways the reeds, grass and daisies. The lily pads
  // are animated by floatPad instead, so take them out of the loop.
  const clips = useMemo(
    () =>
      animations.map((clip) => {
        const c = clip.clone();
        c.tracks = c.tracks.filter((t) => !t.name.startsWith("Lily_Pad"));
        return c;
      }),
    [animations],
  );
  const { actions } = useAnimations(clips, root);

  useEffect(() => {
    if (still) return;
    const ambient = actions.Pond_Ambient_Loop;
    ambient?.reset().fadeIn(0.4).play();
    return () => {
      ambient?.fadeOut(0.4);
    };
  }, [actions, still]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = water.update(dt, still);
    for (const pad of pads) floatPad(pad, water, t, dt);
  });

  const padAt = (o: THREE.Object3D) =>
    pads.find((p) => p.node === o || p.node === o.parent || p.node === o.parent?.parent);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const pad = padAt(e.object);
    if (!pad || still) return;
    pad.dip = 1;
    water.addRing(pad.node.position.x, pad.node.position.z, 1.4);
  };

  return (
    <OnPlanet x={POND.x} z={POND.z} lift={POND_LIFT}>
      <primitive
        object={root}
        onClick={onClick}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (!still) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
      <PondRocks />
      <Duck still={still} water={water} />
    </OnPlanet>
  );
}

useGLTF.preload(POND_MODEL, false, true);
useGLTF.preload(DUCK_MODEL, false, true);
