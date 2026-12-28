"use client";

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Instances } from "./Instances";
import {
  APPLE_TREES,
  BUSHES,
  CHERRY_TREES,
  FLOWERS,
  STUD,
  TREES,
  placeOnPlanet,
  seeded,
  type Placement,
} from "./world";

export const TREE = "/models/tree.glb";
export const BUSH = "/models/bush.glb";
export const FLOWER = "/models/flower.glb";
const APPLE = "/models/cute_apple.glb";

/** Where the camera stands, so blossoms and apples end up on the side you see. */
const CAMERA = { x: 0, z: 16.5 };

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

function placementMatrix(p: Placement) {
  const o = new THREE.Object3D();
  placeOnPlanet(o, p.x, p.z, p.yaw);
  o.scale.setScalar(STUD * p.s);
  o.scale.y *= p.tall ?? 1;
  o.updateMatrix();
  return o.matrix;
}

/** Which placement colour each named part of a model takes. */
type Tint = Partial<Record<string, (p: Placement) => string>>;

export const TREE_TINT: Tint = { Pastel_Canopy: (p) => p.color ?? "#ffffff" };
export const FLOWER_TINT: Tint = { Vanilla_Petals: (p) => p.color ?? "#ffffff" };
export const BUSH_TINT: Tint = { Pastel_Bush: (p) => p.color ?? "#ffffff" };
/** The bush model's own tiny flowers; Decorations adds fewer, bigger ones. */
export const BUSH_HIDE = ["Cream_Flower_Petals", "Butter_Yellow_Centers"];
const NOTHING: string[] = [];

/** Draws one model many times (one draw call per part, not per copy). */
export function InstancedModel({
  url,
  items,
  tint,
  hide = NOTHING,
  shadows = true,
}: {
  url: string;
  items: Placement[];
  tint: Tint;
  /** Parts of the model to leave out. */
  hide?: string[];
  shadows?: boolean;
}) {
  const { scene } = useGLTF(url, false, true);

  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const out: { geometry: THREE.BufferGeometry; material: THREE.Material; colors?: string[] }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || hide.includes(m.name)) return;
      // Roblox petals and leaves are single-sided; show their backs too.
      const material = (m.material as THREE.MeshStandardMaterial).clone();
      material.side = THREE.DoubleSide;
      const colorOf = tint[m.name];
      if (colorOf) material.color.set("#ffffff");
      out.push({ geometry: bakedGeometry(m), material, colors: colorOf && items.map(colorOf) });
    });
    return out;
  }, [scene, tint, hide, items]);

  const matrices = useMemo(() => items.map(placementMatrix), [items]);

  return (
    <>
      {parts.map((p, i) => (
        <Instances key={i} {...p} matrices={matrices} castShadow={shadows} receiveShadow={shadows} />
      ))}
    </>
  );
}

/* --- things placed on a plant: blossoms and apples --- */

/** A spot on a plant: degrees to the right of the camera's side, and degrees up. */
type Spot = [around: number, up: number];

export const BUSH_SPOTS: Spot[] = [[-66, 20], [-26, 42], [8, 14], [36, 50], [68, 20]];
/** One hand-picked arrangement per apple tree, so they don't look copied. */
const APPLE_SPOTS: Spot[][] = [
  [[-50, 4], [-27, -27], [6, -8], [31, -33], [49, 12]],
  [[-44, -22], [-14, 12], [9, -28], [47, -10]],
];
/** Evenly spread over the side of the canopy that faces the camera. */
export const CHERRY_SPOTS: Spot[] = [
  [-75, 0], [-45, 0], [-15, 0], [15, 0], [45, 0], [75, 0],
  [-62, 26], [-31, 26], [0, 26], [31, 26], [62, 26],
  [-52, 54], [0, 54], [52, 54],
  [-30, -26], [30, -26],
];

type Spotted = { position: THREE.Vector3; normal: THREE.Vector3; item: Placement; index: number };

/** Finds the surface of a model's part at the given spots, for every placement. */
function findSpots(scene: THREE.Object3D, part: string, items: Placement[], spots: Spot[]) {
  scene.updateMatrixWorld(true);
  const surface = bakedGeometry(scene.getObjectByName(part) as THREE.Mesh);
  surface.computeBoundingBox();
  const centre = surface.boundingBox!.getCenter(new THREE.Vector3());
  const size = surface.boundingBox!.getSize(new THREE.Vector3());
  const mesh = new THREE.Mesh(surface, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const dir = new THREE.Vector3();
  const out: Spotted[] = [];
  for (const item of items) {
    const m = placementMatrix(item);
    const front = Math.atan2(CAMERA.x - item.x, CAMERA.z - item.z) - item.yaw;
    spots.forEach(([around, up], index) => {
      const a = front + THREE.MathUtils.degToRad(around);
      const e = THREE.MathUtils.degToRad(up);
      dir.set(Math.sin(a) * Math.cos(e) * size.x, Math.sin(e) * size.y, Math.cos(a) * Math.cos(e) * size.z);
      ray.set(centre, dir.normalize());
      const hit = ray.intersectObject(mesh).at(-1); // the outermost surface
      if (!hit?.face) return;
      const normal = hit.face.normal.clone();
      if (normal.dot(dir) < 0) normal.negate();
      out.push({ position: hit.point.applyMatrix4(m), normal: normal.transformDirection(m), item, index });
    });
  }
  surface.dispose();
  mesh.material.dispose();
  return out;
}

function blossomGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5));
    if (i === 0) s.moveTo(r, 0);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

export const CHERRY_COLOR = (_: Placement, i: number) => (i % 4 === 3 ? "#ff9dbd" : "#fff5f8");
export const BUSH_COLOR = (p: Placement) => p.accent ?? "#ffffff";

/** Five-petal blossoms with a yellow centre. */
export function Blossoms({
  url,
  part,
  items,
  spots,
  size,
  color,
}: {
  url: string;
  part: string;
  items: Placement[];
  spots: Spot[];
  size: number;
  color: (p: Placement, index: number) => string;
}) {
  const { scene } = useGLTF(url, false, true);
  const look = useMemo(() => {
    const found = findSpots(scene, part, items, spots);
    const o = new THREE.Object3D();
    const front = new THREE.Vector3(0, 0, 1);
    return {
      petals: blossomGeometry(),
      centre: new THREE.SphereGeometry(0.27, 10, 6).scale(1, 1, 0.45),
      petalMaterial: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
      centreMaterial: new THREE.MeshLambertMaterial({ color: "#ffd873" }),
      matrices: found.map((f) => {
        o.position.copy(f.position).addScaledVector(f.normal, 0.03);
        o.quaternion.setFromUnitVectors(front, f.normal);
        o.scale.setScalar(size * Math.min(1, 0.45 + f.item.s * 0.55));
        o.updateMatrix();
        return o.matrix.clone();
      }),
      colors: found.map((f) => color(f.item, f.index)),
    };
  }, [scene, part, items, spots, size, color]);
  return (
    <>
      <Instances geometry={look.petals} material={look.petalMaterial} matrices={look.matrices} colors={look.colors} />
      <Instances geometry={look.centre} material={look.centreMaterial} matrices={look.matrices} />
    </>
  );
}

const APPLE_SIZE = 0.25; // radius

/** Apple, leaf and stem as one shape in their own colours, so all apples take one draw call. */
function appleGeometry(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geometry = bakedGeometry(mesh);
    const painted = mesh.geometry.getAttribute("color");
    const base = (mesh.material as THREE.MeshStandardMaterial).color;
    const colors = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0; i < colors.length / 3; i++) {
      colors[i * 3] = base.r * (painted?.getX(i) ?? 1);
      colors[i * 3 + 1] = base.g * (painted?.getY(i) ?? 1);
      colors[i * 3 + 2] = base.b * (painted?.getZ(i) ?? 1);
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  });
  // the model stands on the ground; centre the fruit and make its radius 1
  return mergeGeometries(parts).translate(0, -0.54, 0).scale(1.61, 1.61, 1.61);
}

function appleMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  // a little light in their own colour keeps the shaded side soft, and the apples red at night
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.16;",
    );
  };
  return material;
}

/** Apples nestled against the leaves, each tilted and turned its own way. */
function Apples() {
  const { scene: tree } = useGLTF(TREE, false, true);
  const { scene: apple } = useGLTF(APPLE, false, true);
  const look = useMemo(() => {
    const geometry = appleGeometry(apple);
    const o = new THREE.Object3D();
    const rand = seeded(12);
    const lean = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    return {
      geometry,
      material: appleMaterial(),
      matrices: APPLE_TREES.flatMap((t, i) =>
        findSpots(tree, "Pastel_Canopy", [t], APPLE_SPOTS[i % APPLE_SPOTS.length]),
      ).map((f, i) => {
        const r = APPLE_SIZE * (0.92 + rand() * 0.18);
        o.position.copy(f.position).addScaledVector(f.normal, r * 0.55);
        // lean 8 to 20 degrees, left and right in turn, and spin the leaf around
        const angle = THREE.MathUtils.degToRad(8 + rand() * 12) * (i % 2 ? 1 : -1);
        lean.set(rand() * 0.6 - 0.3, 0, 1).normalize();
        o.quaternion.setFromAxisAngle(lean, angle);
        o.quaternion.multiply(turn.setFromAxisAngle(o.up, rand() * Math.PI * 2));
        o.scale.setScalar(r);
        o.updateMatrix();
        return o.matrix.clone();
      }),
    };
  }, [tree, apple]);
  return <Instances {...look} castShadow />;
}

export function Plants() {
  return (
    <>
      <InstancedModel url={TREE} items={TREES} tint={TREE_TINT} />
      <Blossoms url={TREE} part="Pastel_Canopy" items={CHERRY_TREES} spots={CHERRY_SPOTS} size={0.15} color={CHERRY_COLOR} />
      <Apples />
      <InstancedModel url={BUSH} items={BUSHES} tint={BUSH_TINT} hide={BUSH_HIDE} />
      <Blossoms url={BUSH} part="Pastel_Bush" items={BUSHES} spots={BUSH_SPOTS} size={0.14} color={BUSH_COLOR} />
      {/* flowers are tiny: skip their shadows, it saves a lot of work */}
      <InstancedModel url={FLOWER} items={FLOWERS} tint={FLOWER_TINT} shadows={false} />
    </>
  );
}

useGLTF.preload(TREE, false, true);
useGLTF.preload(BUSH, false, true);
useGLTF.preload(FLOWER, false, true);
useGLTF.preload(APPLE, false, true);
