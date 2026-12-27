import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { MeshStandardMaterial } from "three";
import { night } from "./night";

/** Lets a material shine in its own colours. Off until its emissiveIntensity is raised. */
export function selfLit(material: MeshStandardMaterial) {
  material.emissive.copy(material.color);
  material.emissiveMap = material.map;
  material.emissiveIntensity = 0;
  return material;
}

/** Sets one number on some materials. */
export function setAll<K extends string>(materials: Record<K, number>[], key: K, value: number) {
  for (const m of materials) m[key] = value as Record<K, number>[K];
}

/**
 * Calls `paint` whenever the time of day has changed, and once at the start.
 * `target` is what gets painted: a new one is painted again.
 */
export function useNight(paint: () => void, target?: unknown) {
  const last = useRef(NaN);
  useEffect(() => {
    last.current = NaN;
  }, [target]);
  useFrame(() => {
    // The plain fade and the full change can differ at the same value.
    const now = night.v + (night.plain ? 10 : 0);
    if (now === last.current) return;
    last.current = now;
    paint();
  });
}
