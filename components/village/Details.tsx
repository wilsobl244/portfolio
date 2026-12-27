"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Instances } from "./Instances";
import { WHEN, phase } from "./night";
import { setAll, useNight } from "./useNight";
import { CHERRY_TREES, GRASS_TUFTS, groundY, placeOnPlanet, seeded } from "./world";

const PETAL_COLORS = ["#ffc2d6", "#ffd7e4", "#ffafc9"];
const FALLING_PETALS = 70;
const PETALS_PER_TREE = 22; // lying on the grass

function petalGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.55, -0.2, 0.45, 0.45, 0.1, 0.5);
  s.lineTo(0, 0.38);
  s.lineTo(-0.1, 0.5);
  s.bezierCurveTo(-0.45, 0.45, -0.55, -0.2, 0, -0.5);
  return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2);
}

/** Pink petals drifting down from the cherry trees, and a few on the ground. */
export function Petals({ still }: { still: boolean }) {
  const air = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const flow = useRef(0);
  const dummy = useRef(new THREE.Object3D());

  const falling = useMemo(() => {
    const rand = seeded(90);
    return Array.from({ length: FALLING_PETALS }, (_, i) => {
      const tree = CHERRY_TREES[i % CHERRY_TREES.length];
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * 1.6 * tree.s;
      return {
        x: tree.x + Math.cos(a) * d,
        z: tree.z + Math.sin(a) * d,
        top: 2.6 * tree.s,
        offset: rand(),
        seed: rand() * 20,
        size: 0.1 + rand() * 0.06,
      };
    });
  }, []);

  const look = useMemo(() => {
    const rand = seeded(91);
    const o = new THREE.Object3D();
    const ground = CHERRY_TREES.flatMap((tree) =>
      Array.from({ length: PETALS_PER_TREE }, () => {
        const a = rand() * Math.PI * 2;
        const d = (0.35 + Math.sqrt(rand()) * 2) * tree.s;
        placeOnPlanet(o, tree.x + Math.cos(a) * d, tree.z + Math.sin(a) * d, rand() * 6.28, 0.025);
        o.scale.setScalar(0.12 + rand() * 0.08);
        o.updateMatrix();
        return o.matrix.clone();
      }),
    );
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0); // until the first frame
    const colors = (n: number) => Array.from({ length: n }, (_, i) => PETAL_COLORS[i % 3]);
    return {
      geometry: petalGeometry(),
      ground,
      groundColors: colors(ground.length),
      groundMaterial: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
      air: Array.from({ length: FALLING_PETALS }, () => hidden),
      airColors: colors(FALLING_PETALS),
      airMaterial: new THREE.MeshLambertMaterial({
        side: THREE.DoubleSide,
        emissive: "#ffb3cc",
        emissiveIntensity: 0.25,
      }),
    };
  }, []);

  useNight(() => {
    setAll([look.airMaterial], "emissiveIntensity", 0.25 - 0.1 * phase(WHEN.lights));
  }, look);

  useFrame((_, rawDt) => {
    const mesh = air.current;
    if (!mesh) return;
    const dt = Math.min(rawDt, 0.05);
    flow.current = THREE.MathUtils.damp(flow.current, still ? 0 : 1, 3, dt);
    time.current += dt * flow.current;
    const t = time.current;
    const o = dummy.current;
    falling.forEach((p, i) => {
      const life = (t * 0.085 + p.offset) % 1; // 0 = leaves the tree, 1 = lands
      const x = p.x + life * 1.8 + Math.sin(t * 1.1 + p.seed) * 0.25;
      const z = p.z + Math.cos(t * 0.8 + p.seed) * 0.25;
      o.position.set(x, groundY(x, z) + 0.03 + p.top * (1 - life), z);
      o.rotation.set(Math.sin(t * 1.6 + p.seed) * 0.9, t * 0.7 + p.seed, Math.cos(t * 1.3 + p.seed) * 0.9);
      o.scale.setScalar(p.size * Math.min(1, life * 10, (1 - life) * 10));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <Instances geometry={look.geometry} material={look.groundMaterial} matrices={look.ground} colors={look.groundColors} receiveShadow />
      <Instances ref={air} geometry={look.geometry} material={look.airMaterial} matrices={look.air} colors={look.airColors} moving />
    </>
  );
}

/** Little 3D grass tufts, so the lawn isn't completely flat. */
export function GrassTufts() {
  const { geometry, material, matrices, colors } = useMemo(() => {
    const o = new THREE.Object3D();
    return {
      geometry: mergeGeometries(
        [-0.5, -0.15, 0.2, 0.55].map((lean, i) =>
          new THREE.ConeGeometry(0.035, 0.26 + (i % 2) * 0.1, 5)
            .translate(0, 0.14, 0)
            .rotateZ(-lean)
            .rotateY(i * 0.7)
            .translate(lean * 0.12, 0, 0),
        ),
      )!,
      material: new THREE.MeshLambertMaterial(),
      matrices: GRASS_TUFTS.map((g) => {
        placeOnPlanet(o, g.x, g.z, g.yaw);
        o.scale.setScalar(g.s);
        o.updateMatrix();
        return o.matrix.clone();
      }),
      colors: GRASS_TUFTS.map((g) => g.color ?? "#a5d47c"),
    };
  }, []);
  return <Instances geometry={geometry} material={material} matrices={matrices} colors={colors} receiveShadow />;
}
