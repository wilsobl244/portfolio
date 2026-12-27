"use client";

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Instances } from "./Instances";
import { POND_ROCKS, ROCKS, placeOnPlanet, seeded, type Rock } from "./world";

const STONE_TOP = "#f4eff6";
const STONE_BASE = "#bfb4cd";
const MOSS = "#b5dc86";
/** Lower is rounder and softer, higher is chunkier. */
const CHUNKY = 10;

/** A chunky boulder: a ball with flat sides sliced off and softly rounded edges. */
function rockGeometry(seed: number, moss: boolean) {
  const rand = seeded(seed);
  const cuts: { n: THREE.Vector3; h: number }[] = [
    { n: new THREE.Vector3(0.12, 1, 0.1).normalize(), h: 0.72 }, // flat-ish top
  ];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.5;
    const n = new THREE.Vector3(Math.cos(a), i % 2 ? 0.65 : 0.05, Math.sin(a)).normalize();
    cuts.push({ n, h: 0.72 + rand() * 0.16 });
  }
  const ball = new THREE.IcosahedronGeometry(1, 7);
  ball.deleteAttribute("uv");
  ball.deleteAttribute("normal");
  const geo = mergeVertices(ball);
  const pos = geo.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let sum = 1;
    for (const c of cuts) sum += Math.pow(Math.max(0, v.dot(c.n)) / c.h, CHUNKY);
    v.multiplyScalar(Math.pow(sum, -1 / CHUNKY));
    pos.setXYZ(i, v.x * 1.1, v.y * 0.95, v.z);
  }
  geo.computeVertexNormals();

  const nor = geo.getAttribute("normal");
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color(STONE_BASE);
  const top = new THREE.Color(STONE_TOP);
  const green = new THREE.Color(MOSS);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    c.lerpColors(base, top, THREE.MathUtils.smoothstep(y + nor.getY(i) * 0.25, -0.3, 0.85));
    if (moss) {
      // wavy lower edge, like it is dripping over the sides
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      const edge = 0.46 + Math.sin(a * 5 + seed) * 0.08 + Math.sin(a * 3) * 0.05;
      c.lerp(green, THREE.MathUtils.smoothstep(y, edge - 0.07, edge + 0.07));
    }
    c.toArray(colors, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** The rock shapes, shared by the lawn and the pond. `kind` is the index. */
const SHAPES = [
  { seed: 5, moss: false },
  { seed: 12, moss: true },
  { seed: 29, moss: false },
  { seed: 5, moss: true },
].map((k) => rockGeometry(k.seed, k.moss));

const MATERIAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

type Batch = { geometry: THREE.BufferGeometry; matrices: THREE.Matrix4[]; colors: string[] };

/** Sorts rocks by shape, so each shape is drawn in one go. */
function batches(rocks: Rock[], place: (o: THREE.Object3D, r: Rock) => void): Batch[] {
  const o = new THREE.Object3D();
  return SHAPES.map((geometry, kind) => {
    const items = rocks.filter((r) => r.kind === kind);
    return {
      geometry,
      matrices: items.map((r) => {
        place(o, r);
        o.scale.set(r.s, r.s * (r.tall ?? 1), r.s);
        o.updateMatrix();
        return o.matrix.clone();
      }),
      colors: items.map((r) => r.color ?? "#ffffff"),
    };
  }).filter((b) => b.matrices.length > 0);
}

// both are sunk a little, so they look settled into the grass
const LAWN = batches(ROCKS, (o, r) => placeOnPlanet(o, r.x, r.z, r.yaw, r.s * 0.4));
const AROUND_POND = batches(POND_ROCKS, (o, r) => {
  o.position.set(r.x, r.s * 0.24, r.z);
  o.rotation.set(0, r.yaw, 0);
});

function RockBatches({ list }: { list: Batch[] }) {
  return list.map((b) => (
    <Instances key={b.geometry.uuid} {...b} material={MATERIAL} castShadow receiveShadow />
  ));
}

export function Rocks() {
  return <RockBatches list={LAWN} />;
}

/** Goes inside the pond's group. */
export function PondRocks() {
  return <RockBatches list={AROUND_POND} />;
}

/** Points (x, z, x, z...) where the pond's rocks meet water at this height. */
export function pondShore(waterY: number) {
  const points: number[] = [];
  const v = new THREE.Vector3();
  for (const { geometry, matrices } of AROUND_POND) {
    const pos = geometry.getAttribute("position");
    for (const m of matrices) {
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m);
        if (Math.abs(v.y - waterY) < 0.04) points.push(v.x, v.z);
      }
    }
  }
  return points;
}
