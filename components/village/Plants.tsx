"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { BUSHES, FLOWERS, STUD, TREES, placeOnPlanet, type Placement } from "./world";

/**
 * Copies a geometry with its node transform baked in. The .glb files use
 * compressed (quantised) vertex data, so convert to plain floats first or
 * baking the transform would overflow the small integer storage.
 */
function bakedGeometry(mesh: THREE.Mesh) {
  const src = mesh.geometry;
  const geo = new THREE.BufferGeometry();
  for (const name of ["position", "normal"] as const) {
    const a = src.getAttribute(name);
    if (!a) continue;
    const arr = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      arr[i * 3] = a.getX(i);
      arr[i * 3 + 1] = a.getY(i);
      arr[i * 3 + 2] = a.getZ(i);
    }
    geo.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  if (src.index) geo.setIndex(src.index.clone());
  geo.applyMatrix4(mesh.matrixWorld);
  if (!geo.getAttribute("normal")) geo.computeVertexNormals();
  return geo;
}

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material };

function InstancedPart({
  part,
  matrices,
  shadows,
}: {
  part: Part;
  matrices: THREE.Matrix4[];
  shadows: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);
  return (
    <instancedMesh
      ref={ref}
      args={[part.geometry, part.material, matrices.length]}
      castShadow={shadows}
      receiveShadow={shadows}
    />
  );
}

/** Draws one model many times (one draw call per part, not per copy). */
function InstancedModel({
  url,
  items,
  shadows = true,
}: {
  url: string;
  items: Placement[];
  shadows?: boolean;
}) {
  const { scene } = useGLTF(url, false, true);

  const parts = useMemo<Part[]>(() => {
    scene.updateMatrixWorld(true);
    const out: Part[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        // Roblox petals and leaves are single-sided; show their backs too.
        const material = (m.material as THREE.Material).clone();
        material.side = THREE.DoubleSide;
        out.push({ geometry: bakedGeometry(m), material });
      }
    });
    return out;
  }, [scene]);

  const matrices = useMemo(() => {
    const o = new THREE.Object3D();
    return items.map((p) => {
      placeOnPlanet(o, p.x, p.z, p.yaw);
      o.scale.setScalar(STUD * p.s);
      o.updateMatrix();
      return o.matrix.clone();
    });
  }, [items]);

  return (
    <>
      {parts.map((p, i) => (
        <InstancedPart key={i} part={p} matrices={matrices} shadows={shadows} />
      ))}
    </>
  );
}

export function Plants() {
  return (
    <>
      <InstancedModel url="/models/tree.glb" items={TREES} />
      <InstancedModel url="/models/bush.glb" items={BUSHES} />
      {/* flowers are tiny: skip their shadows, it saves a lot of work */}
      <InstancedModel url="/models/flower.glb" items={FLOWERS} shadows={false} />
    </>
  );
}

useGLTF.preload("/models/tree.glb", false, true);
useGLTF.preload("/models/bush.glb", false, true);
useGLTF.preload("/models/flower.glb", false, true);
