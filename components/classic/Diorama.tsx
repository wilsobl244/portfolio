"use client";

/* The little cottage at the top of the classic portfolio. It reuses the village's own models, and
   is only loaded on computers, after the page is ready (see HeroArt.tsx). */

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { Cottage } from "@/components/village/Cottage";
import { Instances } from "@/components/village/Instances";
import { ease, hop, makeBee, type Mood } from "@/components/village/beePose";
import type { Journey } from "@/components/village/journey";
import { LIGHT, NIGHT, WHEN, phase } from "@/components/village/night";
import {
  BUSH, BUSH_COLOR, BUSH_HIDE, BUSH_SPOTS, BUSH_TINT, Blossoms, CHERRY_COLOR, CHERRY_SPOTS, FLOWER, FLOWER_TINT,
  InstancedModel, TREE, TREE_TINT,
} from "@/components/village/Plants";
import { selfLit, setAll, useNight } from "@/components/village/useNight";
import { placeOnPlanet, type Placement } from "@/components/village/world";

/* ---------- things to tweak ---------- */

/** How far the scene turns to follow the mouse, in radians. */
const TURN = { x: 0.3, y: 0.05 };
const HOUSE = { x: -0.55, z: -0.35, yaw: 0.2 };
const BEE = { x: 1.55, z: 1.75, size: 0.36 };

const TREES: Placement[] = [{ x: 2.75, z: -0.75, yaw: 0.6, s: 0.92, color: "#f3b3c4" }];
const BUSHES: Placement[] = [
  { x: -2.75, z: 0.95, yaw: 0.4, s: 0.5, color: "#a9c687", accent: "#ffd3de" },
  { x: 1.5, z: 0.35, yaw: 2, s: 0.42, color: "#b7cf90", accent: "#fff5f0" },
  { x: 3.35, z: 0.75, yaw: 1, s: 0.46, color: "#a9c687", accent: "#ffd3de" },
];
const FLOWERS: Placement[] = (
  [[-2.1, 1.85], [-1.7, 2.1], [-2.55, 1.75], [2.6, 1.6], [2.95, 1.35], [2.3, 1.95], [-3.35, 0.15]] as const
).map(([x, z], i) => ({ x, z, yaw: i, s: 0.75 + (i % 3) * 0.12, color: ["#f29bb2", "#fff3ee", "#f6bccb"][i % 3] }));
const STONES = [[0.05, 1.55, 0.34], [0.32, 2.1, 0.3], [0.2, 2.62, 0.27]] as const;
const FENCE = Array.from({ length: 6 }, (_, i) => ({ x: -3.55 + i * 0.3, z: -0.95 - i * 0.12, yaw: 0.38 }));

/* ------------------------------------- */

const DAY_GRASS = new THREE.Color("#c3d1a0");
const NIGHT_GRASS = new THREE.Color("#8fb39a");

function Island() {
  const { geometry, material, stones, stone } = useMemo(() => {
    const profile = [[0, 0], [1.5, 0], [3, 0], [3.9, -0.02], [4.12, -0.1], [4.2, -0.24], [4.05, -0.42], [3.4, -0.55], [0, -0.6]];
    const geometry = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 96, Math.PI);
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const wobble = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 5);
      const x = p.getX(i) * wobble;
      const z = p.getZ(i) * wobble * 0.76;
      p.setXYZ(i, x, p.getY(i) - (x * x + z * z) / 150, z); // the same gentle curve as the village's ground
    }
    geometry.computeVertexNormals();
    const o = new THREE.Object3D();
    return {
      geometry,
      material: new THREE.MeshStandardMaterial({ color: DAY_GRASS, roughness: 1, side: THREE.DoubleSide }),
      stone: {
        geometry: new THREE.CylinderGeometry(1, 1.08, 0.09, 28),
        material: new THREE.MeshStandardMaterial({ color: "#f3e3d6", roughness: 0.95 }),
      },
      stones: STONES.map(([x, z, r]) => {
        placeOnPlanet(o, x, z, 0, 0.02);
        o.scale.set(r * 1.2, 1, r * 0.8);
        o.updateMatrix();
        return o.matrix.clone();
      }),
    };
  }, []);
  useNight(() => material.color.lerpColors(DAY_GRASS, NIGHT_GRASS, phase(WHEN.sky)), material);
  return (
    <>
      <mesh geometry={geometry} material={material} receiveShadow />
      <Instances {...stone} matrices={stones} receiveShadow />
    </>
  );
}

function Fence() {
  const look = useMemo(() => {
    const o = new THREE.Object3D();
    const box = (w: number, h: number, d: number, y: number) =>
      FENCE.map((f) => {
        placeOnPlanet(o, f.x, f.z, f.yaw);
        o.translateY(y);
        o.scale.set(w, h, d);
        o.updateMatrix();
        return o.matrix.clone();
      });
    return {
      geometry: new THREE.BoxGeometry(1, 1, 1),
      material: new THREE.MeshStandardMaterial({ color: "#fffaf3", roughness: 0.9 }),
      matrices: [...box(0.13, 0.66, 0.06, 0.32), ...box(0.34, 0.07, 0.04, 0.2), ...box(0.34, 0.07, 0.04, 0.45)],
    };
  }, []);
  return <Instances {...look} castShadow receiveShadow />;
}

const PUFFS = 4;
function Chimney({ still }: { still: boolean }) {
  const puffs = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }), []);
  const colors = useMemo(() => [new THREE.Color("#f3dcdc"), new THREE.Color(NIGHT.smoke)], []);
  const time = useRef(2);
  useNight(() => material.color.lerpColors(colors[0], colors[1], phase(WHEN.sky)), material);
  useFrame((_, dt) => {
    if (!still) time.current += Math.min(dt, 0.05);
    puffs.current?.children.forEach((puff, i) => {
      const life = (time.current * 0.1 + i / PUFFS) % 1;
      const size = THREE.MathUtils.smoothstep(life, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(life, 0.55, 1));
      puff.position.set(life * life * 0.5 + Math.sin(life * 5 + i * 2) * 0.06, life * 1.05, 0);
      puff.scale.setScalar(0.17 * size + 0.0001);
    });
  });
  return (
    <group ref={puffs} position={[0.82, 3.02, -0.62]}>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh key={i} material={material}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
      ))}
    </group>
  );
}

const FACES = ["blinking", "happy", "shy"].map(
  (name) => `/models/bee-${name}.webp?v=daisy15`,
);
const RESTING: Mood = {
  time: 0, phase: 0.3, walk: 0, turning: 0, shuffle: 0, air: 0, crouch: 0, stretch: 0, rod: 0, lift: 0,
  groove: 0, lean: 0, crank: 0, wave: 0, cheer: 0, lookX: 0, lookY: 0,
};

function setFace(face: THREE.MeshStandardMaterial, map: THREE.Texture) {
  face.map = face.emissiveMap = map;
}

/** Bee stands in the garden, says hello once, and waves again when you click the scene. */
function Friend({ still, greeted }: { still: boolean; greeted: RefObject<number> }) {
  const { scene } = useGLTF("/models/bee-daisy.glb", false, true);
  const textures = useTexture(FACES);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const time = useRef(0);
  const bee = useMemo(() => {
    const model = clone(scene);
    const materials: THREE.MeshStandardMaterial[] = [];
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.frustumCulled = false;
      o.castShadow = true;
      o.raycast = () => {};
      o.material = selfLit(o.material.clone());
      materials.push(o.material);
    });
    const face = (model.getObjectByName("Face_Head") as THREE.Mesh).material as THREE.MeshStandardMaterial;
    const extra = textures.map((t) => {
      const map = t.clone();
      map.flipY = false;
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      return map;
    });
    return { model, materials, face, plain: face.map!, blink: extra[0], happy: extra[1], shy: extra[2], moves: makeBee(model) };
  }, [scene, textures]);
  useNight(() => setAll(bee.materials, "emissiveIntensity", NIGHT.friendGlow * phase(WHEN.lights)), bee);
  useEffect(() => {
    placeOnPlanet(root.current!, BEE.x, BEE.z, -0.12, 0.01);
  }, []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.04);
    if (!still) time.current += dt;
    const since = still ? 9 : (performance.now() - greeted.current) / 1000;
    const wave = ease(since, 0.1, 0.5) * (1 - ease(since, 2.4, 2.9));
    const t = time.current;
    const squash = bee.moves.pose(
      { ...RESTING, ...hop(since, 0.4), time: t, wave, lookX: Math.sin(t * 0.55) * 0.25 * (1 - wave) },
      dt,
    );
    body.current!.scale.set(1 - squash * 0.55, 1 + squash, 1 - squash * 0.55);
    setFace(bee.face, wave > 0.3 ? bee.happy : since > 2.7 && since < 3.6 ? bee.shy : !still && t % 3.65 < 0.13 ? bee.blink : bee.plain);
  });
  return (
    <group ref={root}>
      <group ref={body}>
        <primitive object={bee.model} scale={BEE.size} dispose={null} />
      </group>
    </group>
  );
}

function Lights() {
  const soft = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const c = useMemo(() => {
    const pair = (a: string, b: string) => [new THREE.Color(a), new THREE.Color(b)] as const;
    return {
      sky: pair("#fff4f2", LIGHT.night.sky),
      ground: pair("#f0dfcd", LIGHT.night.ground),
      sun: pair("#ffe9d2", LIGHT.night.sun),
    };
  }, []);
  useNight(() => {
    const n = phase(WHEN.sky);
    soft.current!.color.lerpColors(...c.sky, n);
    soft.current!.groundColor.lerpColors(...c.ground, n);
    soft.current!.intensity = THREE.MathUtils.lerp(2, 1.5, n);
    sun.current!.color.lerpColors(...c.sun, n);
    sun.current!.intensity = THREE.MathUtils.lerp(2.1, 1.2, n);
    lamp.current!.intensity = 9 * phase(WHEN.lights);
  });
  return (
    <>
      <hemisphereLight ref={soft} />
      <directionalLight
        ref={sun}
        position={[-5, 9, 8]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <pointLight ref={lamp} position={[0.1, 1.1, 2.3]} color={NIGHT.lamp} distance={5} decay={1.6} />
    </>
  );
}

function Stage({ still, onReady }: { still: boolean; onReady: () => void }) {
  const turning = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const hovered = useRef(false);
  const journey = useRef<Journey>({ id: null, p: 0, speed: 0, fade: 0, away: false });
  const greeted = useRef(0);
  const frames = useRef(0);

  useEffect(() => {
    greeted.current = performance.now() + 500;
    const move = (e: PointerEvent) => {
      mouse.current.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);

  useFrame((_, delta) => {
    if (++frames.current === 3) onReady();
    const dt = Math.min(delta, 0.05);
    const g = turning.current!;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, still ? 0 : mouse.current.x * TURN.x, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, still ? 0 : mouse.current.y * TURN.y, 3, dt);
  });

  return (
    <group
      ref={turning}
      onPointerOver={() => (hovered.current = true)}
      onPointerOut={() => (hovered.current = false)}
      onClick={() => {
        if (performance.now() - greeted.current > 1100) greeted.current = performance.now();
      }}
    >
      <Island />
      <Fence />
      <group position={[HOUSE.x, 0, HOUSE.z]} rotation-y={HOUSE.yaw}>
        <Cottage id="classic" index={0} journeyRef={journey} hovered={hovered} />
        <Chimney still={still} />
      </group>
      <InstancedModel url={TREE} items={TREES} tint={TREE_TINT} />
      <Blossoms url={TREE} part="Pastel_Canopy" items={TREES} spots={CHERRY_SPOTS} size={0.16} color={CHERRY_COLOR} />
      <InstancedModel url={BUSH} items={BUSHES} tint={BUSH_TINT} hide={BUSH_HIDE} />
      <Blossoms url={BUSH} part="Pastel_Bush" items={BUSHES} spots={BUSH_SPOTS} size={0.12} color={BUSH_COLOR} />
      <InstancedModel url={FLOWER} items={FLOWERS} tint={FLOWER_TINT} shadows={false} />
      <Friend still={still} greeted={greeted} />
    </group>
  );
}

export default function Diorama({ awake, still, onReady }: { awake: boolean; still: boolean; onReady: () => void }) {
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={awake ? "always" : "never"}
      camera={{ position: [0, 3.9, 13.5], fov: 28.6, near: 1, far: 40 }}
      onCreated={({ camera }) => camera.lookAt(0, 1.45, 0)}
      gl={{ antialias: true, alpha: true }}
    >
      <Lights />
      <Suspense fallback={null}>
        <Stage still={still} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
