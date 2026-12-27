"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { NIGHT, WHEN, phase } from "./night";
import { selfLit, setAll, useNight } from "./useNight";

const url = (id: string) => `/models/sign_${id}.glb`;

/** How far the board swings on its chains (radians), and how much more on hover. */
const SWING = 0.05;
const HOVER_SWING = 0.13;
const SIGN_TINT = new THREE.Color(NIGHT.signTint);

/** A wooden post with a hanging board. Stands at the origin, facing +z. */
export function Sign({
  id,
  size,
  seed,
  still,
  hovered,
}: {
  id: string;
  size: number;
  seed: number;
  still: boolean;
  hovered: RefObject<boolean>;
}) {
  const { scene } = useGLTF(url(id), false, true);
  const root = useRef<THREE.Group>(null);
  const motion = useRef({ time: seed * 3, size: 0 });

  const { model, box, lit } = useMemo(() => {
    const model = scene.clone(true);
    const lit: THREE.MeshStandardMaterial[] = [];
    model.traverse((o) => {
      // world.ts decides which way it faces, so undo the model's own small turn
      if (o.name.startsWith("Sign_")) o.quaternion.identity();
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const flat = m.name === "TextMesh" || m.name === "IconMesh";
      m.castShadow = !flat;
      m.receiveShadow = true;
      m.raycast = () => {}; // clicks hit the simple box below instead
      const material = selfLit((m.material as THREE.MeshStandardMaterial).clone());
      if (material.map) material.map.anisotropy = 8; // keeps the lettering sharp from an angle
      material.emissive.multiply(SIGN_TINT);
      m.material = material;
      lit.push(material);
    });
    const bounds = new THREE.Box3().setFromObject(model);
    return {
      model,
      lit,
      box: { size: bounds.getSize(new THREE.Vector3()), center: bounds.getCenter(new THREE.Vector3()) },
    };
  }, [scene]);

  useNight(() => setAll(lit, "emissiveIntensity", NIGHT.signGlow * phase(WHEN.lights)), lit);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const m = motion.current;
    m.size = THREE.MathUtils.damp(m.size, still ? 0 : hovered.current ? HOVER_SWING : SWING, 2.5, dt);
    if (still && m.size < 0.0005) m.size = 0;
    if (!still) m.time += dt;
    const pivot = root.current?.getObjectByName("SwingPivot");
    if (!pivot) return;
    pivot.rotation.x = Math.sin(m.time * (1.5 + seed * 0.13)) * m.size;
    pivot.rotation.z = Math.sin(m.time * 0.9 + seed) * m.size * 0.25;
  });

  return (
    <group ref={root} scale={size}>
      <primitive object={model} />
      <mesh position={box.center}>
        <boxGeometry args={[box.size.x, box.size.y, 0.5]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

for (const id of ["about", "projects", "contact"]) useGLTF.preload(url(id), false, true);
