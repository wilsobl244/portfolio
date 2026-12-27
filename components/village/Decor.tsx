"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Instances } from "./Instances";
import { WHEN, phase } from "./night";
import { OnPlanet } from "./Props";
import { BENCH, FENCE_POSTS, FENCE_STEP, MUSHROOMS, groundY, placeOnPlanet } from "./world";

const WOOD = "#d9ab82";
const WOOD_DARK = "#c08f6a";

function Bench() {
  return (
    <OnPlanet x={BENCH.x} z={BENCH.z} yaw={BENCH.yaw}>
      {[0.12, -0.14].map((z) => (
        <RoundedBox key={z} args={[1.7, 0.09, 0.23]} radius={0.035} position={[0, 0.46, z]} castShadow receiveShadow>
          <meshStandardMaterial color={WOOD} roughness={0.85} />
        </RoundedBox>
      ))}
      {[0.72, 0.98].map((y) => (
        <RoundedBox key={y} args={[1.7, 0.19, 0.08]} radius={0.035} position={[0, y, -0.32 - (y - 0.72) * 0.2]} rotation-x={-0.2} castShadow>
          <meshStandardMaterial color={WOOD} roughness={0.85} />
        </RoundedBox>
      ))}
      {[-0.68, 0.68].map((x) => (
        <group key={x}>
          <RoundedBox args={[0.1, 0.46, 0.1]} radius={0.03} position={[x, 0.22, 0.14]} castShadow>
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </RoundedBox>
          <RoundedBox args={[0.1, 1.05, 0.1]} radius={0.03} position={[x, 0.52, -0.4]} rotation-x={-0.12} castShadow>
            <meshStandardMaterial color={WOOD_DARK} roughness={0.85} />
          </RoundedBox>
        </group>
      ))}
      <RoundedBox args={[0.42, 0.38, 0.14]} radius={0.065} position={[-0.5, 0.7, -0.16]} rotation={[-0.3, 0.15, 0.1]} castShadow>
        <meshStandardMaterial color="#ffb7cc" roughness={0.95} />
      </RoundedBox>
    </OnPlanet>
  );
}

function Fences() {
  const { geometry, material, matrices } = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.075, 0);
    s.lineTo(0.075, 0);
    s.lineTo(0.075, 0.5);
    s.quadraticCurveTo(0.07, 0.58, 0, 0.63);
    s.quadraticCurveTo(-0.07, 0.58, -0.075, 0.5);
    s.closePath();
    const picket = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 5 });
    const rails = [0.17, 0.4].map((y) =>
      new THREE.BoxGeometry(FENCE_STEP + 0.01, 0.07, 0.04).toNonIndexed().translate(0, y, -0.02),
    );
    const o = new THREE.Object3D();
    return {
      geometry: mergeGeometries([picket, ...rails])!,
      material: new THREE.MeshStandardMaterial({ color: "#fffaf3", roughness: 0.9 }),
      matrices: FENCE_POSTS.map((p) => {
        placeOnPlanet(o, p.x, p.z, p.yaw, -0.03);
        o.updateMatrix();
        return o.matrix.clone();
      }),
    };
  }, []);
  return <Instances geometry={geometry} material={material} matrices={matrices} castShadow receiveShadow />;
}

function Mushrooms() {
  const { stem, cap, dots, plain, tinted, matrices, colors } = useMemo(() => {
    const o = new THREE.Object3D();
    // white spots, pressed flat against the cap
    const spots = [[0, 0], [0.9, 0.3], [0.85, 1.6], [0.95, 2.9], [0.85, 4.1], [0.95, 5.3]].map(([tilt, a]) => {
      const n = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
      return new THREE.SphereGeometry(0.11, 10, 6)
        .scale(1, 0.35, 1)
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n))
        .translate(n.x * 0.5, 0.5 + n.y * 0.42, n.z * 0.5);
    });
    return {
      stem: new THREE.CylinderGeometry(0.17, 0.23, 0.55, 14).translate(0, 0.26, 0),
      cap: new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.84, 1).translate(0, 0.5, 0),
      dots: mergeGeometries(spots)!,
      plain: new THREE.MeshLambertMaterial({ color: "#fffaf0" }),
      tinted: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
      matrices: MUSHROOMS.map((m) => {
        placeOnPlanet(o, m.x, m.z, m.yaw);
        o.scale.setScalar(m.s);
        o.updateMatrix();
        return o.matrix.clone();
      }),
      colors: MUSHROOMS.map((m) => m.color ?? "#ff9d9d"),
    };
  }, []);
  return (
    <>
      <Instances geometry={stem} material={plain} matrices={matrices} />
      <Instances geometry={cap} material={tinted} matrices={matrices} colors={colors} castShadow />
      <Instances geometry={dots} material={plain} matrices={matrices} />
    </>
  );
}

/** Each butterfly loops lazily over the front lawn, clear of doors, signs and the way in. */
const BUTTERFLIES = [
  { x: -5.9, z: 5.3, r: 0.6, color: "#ffb3cf", seed: 0 },
  { x: 4.3, z: 5.4, r: 0.7, color: "#bfa9f7", seed: 2.4 },
  { x: -1.6, z: 5.4, r: 0.8, color: "#ffd873", seed: 4.1 },
];

function Butterflies({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const time = useRef(5);
  const flow = useRef(0);
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.06);
    s.bezierCurveTo(0.12, 0.3, 0.38, 0.3, 0.34, 0.08);
    s.bezierCurveTo(0.32, -0.01, 0.2, 0, 0.17, -0.02);
    s.bezierCurveTo(0.3, -0.1, 0.24, -0.26, 0.12, -0.2);
    s.bezierCurveTo(0.05, -0.17, 0.01, -0.08, 0, -0.05);
    return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2);
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    flow.current = THREE.MathUtils.damp(flow.current, still ? 0 : 1, 3, dt);
    if (still && flow.current < 0.005) flow.current = 0;
    time.current += dt * flow.current;
    // asleep at night
    const awake = 1 - phase(WHEN.butterflies);
    if (group.current) group.current.visible = awake > 0;
    if (!awake) return;
    group.current?.children.forEach((o, i) => {
      o.scale.setScalar(awake);
      const b = BUTTERFLIES[i];
      const t = time.current + b.seed * 3;
      const at = (k: number) => [
        b.x + Math.sin(k * 0.45) * b.r + Math.sin(k * 1.1) * 0.25,
        b.z + Math.sin(k * 0.6 + b.seed) * b.r * 0.6,
      ];
      const [x, z] = at(t);
      const [nx, nz] = at(t + 0.05);
      o.position.set(x, groundY(x, z) + 1.15 + Math.sin(t * 1.7) * 0.22, z);
      o.rotation.set(-0.35, Math.atan2(x - nx, z - nz), 0, "YXZ");
      const flap = 0.35 + Math.sin(t * 13) * 0.75;
      o.children[0].rotation.z = flap;
      o.children[1].rotation.z = -flap;
    });
  });

  return (
    <group ref={group}>
      {BUTTERFLIES.map((b) => (
        <group key={b.seed}>
          {[1, -1].map((side) => (
            <group key={side}>
              <mesh geometry={wing} scale={[side, 1, 1]}>
                <meshLambertMaterial color={b.color} emissive={b.color} emissiveIntensity={0.25} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
          <mesh rotation-x={Math.PI / 2}>
            <capsuleGeometry args={[0.022, 0.2, 3, 8]} />
            <meshLambertMaterial color="#8a6a62" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Decor({ still }: { still: boolean }) {
  return (
    <>
      <Bench />
      <Fences />
      <Mushrooms />
      <Butterflies still={still} />
    </>
  );
}
