"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import { bee } from "@/content/site";
import { ease, hop, makeBee, Spring, STRIDE, type Mood } from "./beePose";
import { Bubble, useSay } from "./Bubble";
import { currentTheme, NIGHT, phase, WHEN } from "./night";
import { selfLit, setAll, useNight } from "./useNight";
import { BlobShadow } from "./Villager";
import { BEE_PATH, placeOnPlanet, POND } from "./world";

/** Bee: strolls to the pond, catches a fish, waves and goes home. How she moves is in beePose.ts. */

const MODEL = "/models/bee-daisy.glb";
const FACES = ["blinking", "happy", "excited", "determined", "surprised", "laughing", "shy", "sleepy", "gentle-smile", "confused"].map(
  (name) => `/models/bee-${name}.webp?v=daisy15`,
);
const [BLINK, HAPPY, EXCITED, DETERMINED, SURPRISED, LAUGHING, SHY, SLEEPY, SMILE, CONFUSED] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SIZE = 0.52;
/** Her rod and shadow grow with her. */
const K = SIZE / 0.402;
/** Where her speech bubble starts, just above her hair. */
const HEAD = 1.78 * K;
/** The rod is made of short pieces, so it can bend. */
const PIECES = 5;
const PIECE = 1.5 / PIECES;
const CAMERA_Z = 16.5;

/** Her day, in seconds. */
const DAY = {
  walkOut: [0.7, 6.1],
  rod: [6.7, 7.3],
  windUp: 7.45,
  cast: [8.05, 8.75],
  nibble: 11.6,
  bite: 13.4,
  fight: [13.9, 16.4],
  reel: [16.4, 17.15],
  cheer: 17.2,
  rodAway: [19.1, 19.6],
  wave: [20.3, 22.4],
  walkHome: [23.3, 28.9],
  hum: 31,
  end: 34,
};
/** Shown when movement is reduced: fishing peacefully. */
const STILL_AT = 10.5;

const route = new THREE.CatmullRomCurve3(BEE_PATH.map((p) => new THREE.Vector3(p.x, 0, p.z)));
const UP = new THREE.Vector3(0, 1, 0);
const { clamp, damp, lerp } = THREE.MathUtils;

/** Speeds up, strolls evenly, slows down. */
function stroll(t: number, [from, to]: number[]) {
  const u = clamp((t - from) / (to - from), 0, 1);
  const r = 0.14;
  if (u < r) return (u * u) / (2 * r * (1 - r));
  if (u > 1 - r) return 1 - (1 - u) ** 2 / (2 * r * (1 - r));
  return (u - r / 2) / (1 - r);
}
const between = (t: number, a: number, b: number, soft = 0.35) => ease(t, a, a + soft) * (1 - ease(t, b - soft, b));

function setFace(face: THREE.MeshStandardMaterial, map: THREE.Texture) {
  face.map = face.emissiveMap = map;
}

export function PondAngler({ still }: { still: boolean }) {
  const { scene } = useGLTF(MODEL, false, true);
  const textures = useTexture(FACES);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const blob = useRef<THREE.Group>(null);
  const gear = useRef<THREE.Group>(null);
  const pole = useRef<THREE.Group>(null);
  const pieces = useRef<(THREE.Group | null)[]>([]);
  const thread = useRef<THREE.Mesh>(null);
  const float = useRef<THREE.Group>(null);
  const fish = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [line, speak] = useSay();
  /** How high she has jumped; her speech bubble rides on it. */
  const air = useRef(0);

  const avatar = useMemo(() => {
    const model = clone(scene);
    const materials: THREE.MeshStandardMaterial[] = [];
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.frustumCulled = false; // skinned bounds are unreliable
      o.raycast = () => {}; // clicks hit the capsule below instead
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
    return { model, materials, face, faces: [face.map!, ...extra], extra, moves: makeBee(model) };
  }, [scene, textures]);
  useNight(() => setAll(avatar.materials, "emissiveIntensity", NIGHT.friendGlow * phase(WHEN.lights)), avatar);
  useEffect(
    () => () => {
      avatar.materials.forEach((m) => m.dispose());
      avatar.extra.forEach((m) => m.dispose());
    },
    [avatar],
  );

  const state = useRef({
    t: 0,
    time: 0,
    /** 1 = moving along with her day, 0 = holding on. */
    flow: 1,
    day: 1,
    yaw: 0,
    turning: 0,
    walked: 0,
    phase: 0.3,
    walk: 0,
    shuffle: 0,
    clicked: 9,
    talk: 0,
    lookX: 0,
    lookY: 0,
    started: false,
    said: 0,
    lift: new Spring(150, 9),
    lean: new Spring(120, 10),
    flex: new Spring(170, 6),
    swing: new Spring(38, 2.2),
  });
  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), hand: new THREE.Vector3(), tip: new THREE.Vector3(), v: new THREE.Vector3() }),
    [],
  );

  useFrame((_, delta) => {
    const s = state.current;
    if (!s.started) {
      if (still) Object.assign(s, { t: STILL_AT, flow: 0, day: 0 });
      s.lift.value = still ? 0 : 1;
      s.walked = stroll(s.t, DAY.walkOut) - stroll(s.t, DAY.walkHome);
    } else if (still && !line && s.flow < 0.002 && s.clicked > 1.2) return;
    const dt = Math.min(delta, 0.04);
    s.flow = damp(s.flow, still && !line ? 0 : 1, 4, dt);
    // she stops what she's doing for a chat, then carries on
    s.day = damp(s.day, still || line ? 0 : 1, 7, dt);
    s.time += dt * s.flow;
    s.t = (s.t + dt * s.day) % DAY.end;
    s.clicked += dt;
    s.talk = damp(s.talk, line ? 1 : 0, 9, dt);
    const { t, time } = s;

    // where she is, and which way she wants to face
    const along = stroll(t, DAY.walkOut) - stroll(t, DAY.walkHome);
    const p = route.getPointAt(clamp(along, 0, 1), tmp.p);
    const d = route.getTangentAt(clamp(along, 0, 1), tmp.d);
    const toYou = Math.atan2(-p.x, CAMERA_Z - p.z);
    const rod = ease(t, DAY.rod[0], DAY.rod[1]) * (1 - ease(t, DAY.rodAway[0], DAY.rodAway[1]));
    let want = toYou;
    if (t < DAY.walkOut[1] - 0.15) want = Math.atan2(d.x, d.z);
    else if (t < DAY.rodAway[1] - 0.2) want = Math.atan2(POND.x - p.x, POND.z + 0.55 - p.z);
    else if (t > DAY.wave[1] + 0.1 && t < DAY.walkHome[1] - 0.15) want = Math.atan2(-d.x, -d.z);
    if (line && rod < 0.1) want = toYou;
    const off = Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw));
    const before = s.yaw;
    if (!s.started) s.yaw = want;
    else {
      // a soft spring: turns ease in as well as out
      s.turning += (off * 55 - s.turning * 13) * dt;
      s.yaw += s.turning * dt;
    }

    // steps follow the ground she really covers, so her feet never slide
    const moved = Math.abs(along - s.walked) * route.getLength();
    s.walked = along;
    s.walk = damp(s.walk, dt > 0 ? clamp(moved / dt / 0.38, 0, 1) : 0, 11, dt);
    s.shuffle = damp(s.shuffle, clamp(Math.abs(s.yaw - before) / Math.max(dt, 0.001) / 1.6, 0, 1) * (1 - s.walk), 12, dt);
    s.phase += moved / SIZE / STRIDE + s.shuffle * 1.7 * dt;

    // jumps: a bite, a catch, a happy little one at home, and one for every click
    const jumps = [hop(t - DAY.nibble, 0.05), hop(t - DAY.bite, 0.2), hop(t - DAY.cheer, 0.55), hop(t - DAY.cheer - 0.86, 0.38), hop(t - DAY.hum, 0.26), hop(s.clicked, 0.5)];
    const jump = jumps.reduce((a, b) => ({ air: Math.max(a.air, b.air), crouch: Math.max(a.crouch, b.crouch), stretch: Math.max(a.stretch, b.stretch) }));

    air.current = jump.air * SIZE;

    const cast = ease(t, DAY.cast[0], DAY.cast[1]);
    const reel = ease(t, DAY.reel[0], DAY.reel[1]);
    const windUp = between(t, DAY.windUp, DAY.cast[0] + 0.05, 0.3);
    const fight = between(t, DAY.fight[0], DAY.reel[0] + 0.1, 0.2);
    // four big pulls, each one bringing the fish closer
    const pull = Math.sin(((t - DAY.fight[0]) / (DAY.fight[1] - DAY.fight[0])) * 4 * Math.PI * 2);
    jump.crouch = Math.max(jump.crouch, windUp * 0.5, fight * (0.42 - 0.3 * pull));
    const waiting = cast * (1 - reel);
    const cheer = between(t, DAY.cheer, DAY.rodAway[0], 0.3);
    const wave = Math.max(between(t, DAY.wave[0], DAY.wave[1]), s.talk);
    // watching the float, looking around, or looking at you
    const chatting = s.talk * rod;
    const glance = Math.sin(time * 0.55) * 0.32 + Math.sin(time * 0.23) * 0.16;
    const toCamera = clamp(Math.atan2(Math.sin(toYou - s.yaw), Math.cos(toYou - s.yaw)), -0.95, 0.95);
    s.lookX = damp(s.lookX, lerp(glance * (1 - waiting * 0.75) * (1 - s.walk * 0.7) * (1 - wave), toCamera, chatting), 5, dt);
    s.lookY = damp(s.lookY, waiting * 0.14 * (1 - s.talk) - cheer * 0.12 - s.talk * 0.05, 5, dt);
    // springs make the rod, her back and the catch overshoot a little and settle
    const thrown = t > DAY.cast[0] && t < DAY.reel[0];
    const lift = clamp(s.lift.to((thrown ? 0.1 + fight * (0.42 + 0.3 * pull) : 1) + windUp * 0.55, dt), -0.25, 1.7);
    const lean = s.lean.to(waiting * 0.07 * (1 - s.talk) - windUp * 0.2 - fight * (0.24 + 0.13 * pull) + between(t, DAY.cast[0], DAY.cast[1], 0.2) * 0.2, dt);
    const flex = s.flex.to(fight * (0.85 + 0.35 * pull) + reel * 0.22 - windUp * 0.3 - clamp(s.lift.speed * 0.07, -0.5, 0.5) + between(t, DAY.nibble, DAY.nibble + 0.9, 0.2) * Math.max(0, Math.sin((t - DAY.nibble) * 14)) * 0.4, dt);

    const mood: Mood = {
      time, phase: s.phase, walk: s.walk, turning: s.turning, shuffle: s.shuffle,
      ...jump, rod, lift, groove: waiting * (1 - fight) * (1 - s.talk * 0.5), lean, crank: fight, wave, cheer, lookX: s.lookX, lookY: s.lookY,
    };
    const squash = avatar.moves.pose(mood, dt);
    s.started = true;

    const group = root.current!;
    placeOnPlanet(group, p.x, p.z, s.yaw, 0.012);
    body.current!.scale.set(1 - squash * 0.55, 1 + squash, 1 - squash * 0.55);
    blob.current!.scale.setScalar(K * (1 - jump.air * 0.45));

    const straining = fight > 0.5 && pull > 0.25;
    const blinking = time % 3.65 < 0.13 || (time % 7.3 > 3.92 && time % 7.3 < 4.04);
    const excited = t > DAY.bite && t < DAY.cheer + 0.9;
    const smiling = wave > 0.3 || cheer > 0.3 || t > DAY.hum;
    const expression =
      blinking ? BLINK :
      s.clicked < 0.8 ? EXCITED :
      t >= DAY.nibble && t < DAY.nibble + 0.85 ? CONFUSED :
      t >= DAY.bite && t < DAY.fight[0] ? SURPRISED :
      straining || fight > 0.25 ? DETERMINED :
      excited ? EXCITED :
      t >= DAY.cheer + 0.9 && t < DAY.rodAway[0] ? LAUGHING :
      t >= DAY.wave[1] && t < DAY.walkHome[0] ? SHY :
      t > DAY.hum && currentTheme() === "dark" ? SLEEPY :
      smiling ? HAPPY : s.walk > 0.5 ? SMILE : 0;
    setFace(avatar.face, avatar.faces[expression]);

    // ---- the rod, line, float and fish ----
    gear.current!.visible = rod > 0.001;
    if (rod <= 0.001) return;
    group.updateWorldMatrix(true, false);
    const hand = group.worldToLocal(avatar.moves.hand.localToWorld(tmp.hand.set(0, 0.1, 0)));
    const stick = pole.current!;
    stick.position.copy(hand);
    stick.rotation.x = 1.14 - 0.93 * lift;
    stick.scale.setScalar(rod * K);
    pieces.current.forEach((piece, i) => {
      if (piece && i) piece.rotation.x = (flex * (0.5 + i * 0.25)) / PIECES;
    });
    stick.updateWorldMatrix(true, true);
    const tip = group.worldToLocal(pieces.current[PIECES - 1]!.localToWorld(tmp.tip.set(0, PIECE, 0)));
    // the float swings under the tip, flies out in an arc, puts up a fight, and comes back with a fish
    const bite = ease(t, DAY.bite, DAY.bite + 0.25) * (1 - reel);
    const nibble = Math.max(0, Math.sin((t - DAY.nibble) * 14)) * between(t, DAY.nibble, DAY.nibble + 0.9, 0.2) * 0.05;
    const bob = float.current!;
    const swing = s.swing.to(clamp(s.lift.speed * 0.09 + s.turning * 0.08, -0.5, 0.5) + Math.sin(time * 2.7) * 0.05, dt);
    const hang = 0.42 * rod;
    bob.position.set(tip.x + Math.sin(time * 2.1) * 0.03, tip.y - hang * Math.cos(swing), tip.z + hang * Math.sin(swing));
    const near = ease(t, DAY.fight[0], DAY.fight[1]) * 0.75;
    tmp.v.set(
      -0.38 + Math.sin(time * 7) * 0.2 * fight,
      0.185 + 0.024 * Math.sin(time * 2.6) - bite * (0.07 + 0.03 * Math.sin(time * 19)) - nibble,
      2.42 - near + Math.sin(time * 5) * 0.1 * fight,
    );
    bob.position.lerp(tmp.v, waiting);
    bob.position.y += Math.sin(Math.PI * cast) * 0.75 + Math.sin(Math.PI * reel) * 0.6;
    bob.rotation.x = -swing * 1.4 * (1 - waiting);
    bob.scale.setScalar(rod * 1.35);
    const cord = thread.current!;
    cord.position.lerpVectors(tip, bob.position, 0.5);
    cord.scale.y = Math.max(0.001, tip.distanceTo(bob.position));
    cord.quaternion.setFromUnitVectors(UP, tmp.v.subVectors(tip, bob.position).normalize());
    fish.current!.visible = reel > 0.08;
    // the fish wriggles hard at first, then calms down
    const wriggle = 0.35 + 0.65 * (1 - ease(t, DAY.reel[1], DAY.rodAway[0]));
    fish.current!.rotation.y = Math.sin(time * 19) * 0.7 * wriggle;
    fish.current!.rotation.z = Math.sin(time * 15) * 0.4 * wriggle;
    // rings spread from the float: a big one when it lands or a fish bites
    const ripple = ring.current!;
    const since = t < DAY.bite ? t - DAY.cast[1] + 0.05 : t < DAY.fight[0] ? t - DAY.bite : (t - DAY.fight[0]) % 0.6;
    const spread = since < 1.3 ? since / 1.3 : (time * 0.45) % 1;
    ripple.visible = waiting > 0.96;
    ripple.position.set(bob.position.x, 0.16, bob.position.z);
    ripple.scale.setScalar(0.06 + spread * (since < 1.3 ? 0.5 : 0.2));
    (ripple.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - spread);
  }, -2);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = state.current;
    if (s.clicked > 1.05) s.clicked = 0;
    const night = currentTheme() === "dark" && s.said % 2 === 0;
    const lines = night ? bee.nightLines : s.t > DAY.cast[1] && s.t < DAY.cheer ? bee.fishingLines : bee.lines;
    speak(lines[s.said++ % lines.length]);
  };

  // each piece sits on the end of the one before, so bends add up towards the tip
  const rodPiece = (i: number): ReactNode => (
    <group
      ref={(g) => {
        pieces.current[i] = g;
      }}
      position-y={i ? PIECE : 0}
    >
      <mesh position-y={PIECE / 2}>
        <cylinderGeometry args={[0.024 - (i + 1) * 0.003, 0.024 - i * 0.003, PIECE * 1.02, 8]} />
        <meshStandardMaterial color="#b97a43" />
      </mesh>
      {i < PIECES - 1 && rodPiece(i + 1)}
    </group>
  );

  return (
    <group ref={root}>
      <group ref={blob}>
        <BlobShadow size={0.58} />
      </group>
      <group
        ref={body}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <primitive object={avatar.model} scale={SIZE} dispose={null} />
        <mesh position={[0, K, 0]} scale={K}>
          <capsuleGeometry args={[0.46, 1, 4, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <group ref={gear} visible={false}>
        <group ref={pole}>
          {rodPiece(0)}
          <mesh>
            <cylinderGeometry args={[0.034, 0.034, 0.28, 8]} />
            <meshStandardMaterial color="#673731" />
          </mesh>
          <mesh position={[0.04, 0.09, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.063, 0.063, 0.055, 12]} />
            <meshStandardMaterial color="#ffcd72" />
          </mesh>
        </group>
        <mesh ref={thread}>
          <cylinderGeometry args={[0.004, 0.004, 1, 5]} />
          <meshBasicMaterial color="#fff2d8" />
        </mesh>
        <mesh ref={ring} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.88, 1, 32]} />
          <meshBasicMaterial color="#fffefa" transparent depthWrite={false} />
        </mesh>
        <group ref={float}>
          <mesh>
            <sphereGeometry args={[0.067, 12, 8]} />
            <meshStandardMaterial color="#fa565d" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.069, 0.069, 0.033, 12]} />
            <meshBasicMaterial color="#fff7db" />
          </mesh>
          <group ref={fish} position-y={-0.18}>
            <mesh scale={[0.075, 0.14, 0.085]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color="#ff9950" />
            </mesh>
            <mesh position-y={-0.165}>
              <coneGeometry args={[0.085, 0.12, 5]} />
              <meshStandardMaterial color="#ff7648" />
            </mesh>
            <mesh position={[0.061, 0.053, 0]}>
              <sphereGeometry args={[0.016, 8, 6]} />
              <meshBasicMaterial color="#42242b" />
            </mesh>
          </group>
        </group>
      </group>
      <Bubble say={line} name={bee.name} tone="honey" y={HEAD} air={air} still={still} />
    </group>
  );
}

useGLTF.preload(MODEL, false, true);
