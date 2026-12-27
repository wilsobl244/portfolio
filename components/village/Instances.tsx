"use client";

import { useEffect, useMemo, type Ref } from "react";
import * as THREE from "three";

/**
 * Draws one geometry many times in a single draw call.
 *
 * The mesh is created here together with its positions and colours. (With a
 * plain <instancedMesh>, React can rebuild the mesh after a hot reload without
 * filling it in again, which leaves every copy in one pile at the origin.)
 *
 * Keep the props stable (constants or useMemo): a new value rebuilds the mesh.
 */
export function Instances({
  ref,
  geometry,
  material,
  matrices,
  colors,
  castShadow = false,
  receiveShadow = false,
  moving = false,
}: {
  ref?: Ref<THREE.InstancedMesh>;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  colors?: string[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Set when the copies are animated, so they are never culled by mistake. */
  moving?: boolean;
}) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, matrices.length);
    const c = new THREE.Color();
    matrices.forEach((matrix, i) => {
      m.setMatrixAt(i, matrix);
      if (colors) m.setColorAt(i, c.set(colors[i]));
    });
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    m.frustumCulled = !moving;
    m.raycast = () => {}; // decoration only: never blocks clicks
    if (!moving) m.computeBoundingSphere();
    return m;
  }, [geometry, material, matrices, colors, castShadow, receiveShadow, moving]);
  useEffect(() => () => void mesh.dispose(), [mesh]);
  return <primitive ref={ref} object={mesh} />;
}
