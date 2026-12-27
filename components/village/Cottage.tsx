"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { DOOR_OPENS, ramp, type Journey } from "./journey";
import { NIGHT, WHEN, phase, windowPhase } from "./night";
import { useNight } from "./useNight";

const MODEL = "/models/honeybloom.glb";
/** Brings the model to "size 1". How big each house is, is set in world.ts. */
const SCALE = 0.8;
/** How far the door opens on hover: 0 = shut, 1 = wide open. */
const DOOR_PEEK = 0.35;

/** The light in the windows. Night colours are in night.ts. */
const GLOW = "#ffd483";
const DAY_GLOW = new THREE.Color(GLOW);
const NIGHT_GLOW = new THREE.Color(NIGHT.window).multiplyScalar(1.25);
const DAY_DOORWAY = new THREE.Color(1.12, 1.12, 1.16);
const NIGHT_DOORWAY = new THREE.Color(...NIGHT.doorway);

/**
 * Lights the windows, and can repaint the pink parts (roof tiles, window
 * frames, chimney cap) in another colour, keeping the painted shading. In the
 * texture, the tiles fill the lower left quarter with the plain pinks in small
 * squares just above, and the glass fills the upper right quarter.
 */
function paint(material: THREE.MeshStandardMaterial, roof?: string) {
  const uRoof = { value: new THREE.Color(roof ?? "#ffffff") };
  const uGlow = { value: new THREE.Color(GLOW) };
  material.defines = { ...material.defines, ...(roof && { REPAINT: "" }) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uRoof, uGlow });
    shader.fragmentShader =
      "uniform vec3 uRoof;\nuniform vec3 uGlow;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          /* glsl */ `
        #include <map_fragment>
        vec3 glow = vec3(0.0);
        {
          if (vMapUv.x > 0.5 && vMapUv.y < 0.5) {
            // the painted bars stay darker, the painted shine stays lighter
            float shade = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.5;
            glow = uGlow * mix(0.62, 1.0, clamp(shade, 0.0, 1.4));
            diffuseColor.rgb = vec3(0.0);
          }
          #ifdef REPAINT
          vec2 cell = floor(vMapUv * 16.0);
          bool tiles = vMapUv.x < 0.5 && vMapUv.y > 0.5;
          bool trim = (cell.y == 7.0 && (cell.x == 0.0 || cell.x == 1.0 || cell.x == 5.0))
            || (cell.y == 5.0 && cell.x == 0.0);
          if (tiles || trim) {
            float shade = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.48;
            diffuseColor.rgb = min(uRoof * mix(1.0, shade, 0.85), vec3(1.0));
          }
          #endif
        }`,
        )
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;");
  };
  material.customProgramCacheKey = () => "cottage-paint";
  return uGlow.value;
}

export function Cottage({
  id,
  index,
  roof,
  journeyRef,
  hovered,
}: {
  id: string;
  /** At nightfall the windows light up in this order. */
  index: number;
  /** Roof colour, or nothing to keep the model's own pink. */
  roof?: string;
  journeyRef: RefObject<Journey>;
  hovered: RefObject<boolean>;
}) {
  const { scene, animations } = useGLTF(MODEL, false, true);
  const body = useRef<THREE.Group>(null);
  const peek = useRef(0);

  const { model, glow, doorway, shut, wide } = useMemo(() => {
    const model = scene.clone(true);
    let material: THREE.MeshStandardMaterial | undefined;
    let glow: THREE.Color | undefined;
    let doorway: THREE.Color | undefined;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!material) {
        material = (m.material as THREE.MeshStandardMaterial).clone();
        material.roughness = 0.85;
        glow = paint(material, roof);
      }
      if (m.name === "Doorway_Portal") {
        // light from inside: just as warm when the house front is in the shade
        const light = new THREE.MeshBasicMaterial({ map: material.map, color: DAY_DOORWAY, fog: false });
        doorway = light.color;
        m.material = light;
        m.raycast = () => {};
        return;
      }
      m.material = material;
      m.castShadow = m.receiveShadow = true;
      m.raycast = () => {}; // clicks hit the simple box below instead
    });
    // the first and last pose of the model's own Door_Open animation
    const pose = animations.find((a) => a.name === "Door_Open")!.tracks[0].values;
    return {
      model,
      glow,
      doorway,
      shut: new THREE.Quaternion().fromArray(pose, 0),
      wide: new THREE.Quaternion().fromArray(pose, pose.length - 4),
    };
  }, [scene, animations, roof]);

  useNight(() => {
    glow?.lerpColors(DAY_GLOW, NIGHT_GLOW, windowPhase(index));
    doorway?.lerpColors(DAY_DOORWAY, NIGHT_DOORWAY, phase(WHEN.lights));
  }, model);

  useFrame((_, dt) => {
    peek.current = THREE.MathUtils.damp(peek.current, hovered.current ? DOOR_PEEK : 0, 5, Math.min(dt, 0.05));
    const j = journeyRef.current;
    // on a visit the door follows the camera exactly, there and back
    const visit = j.id === id ? ramp(DOOR_OPENS, j.p) : 0;
    const swing = peek.current + (1 - peek.current) * visit;
    body.current?.getObjectByName("Door_Hinge")?.quaternion.slerpQuaternions(shut, wide, swing);
  });

  return (
    <group ref={body}>
      <primitive object={model} scale={SCALE} />
      <mesh position={[0, 1.5, 0.05]}>
        <boxGeometry args={[3.2, 3, 3.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

useGLTF.preload(MODEL, false, true);
