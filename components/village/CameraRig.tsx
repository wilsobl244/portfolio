"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  APPROACH,
  CREAM_FADES_IN,
  DOOR,
  DRIFT,
  FADE_SECONDS,
  HOME,
  INSIDE_Z,
  LAMP_DIMS,
  TURN_TO_DOOR,
  advance,
  ramp,
  restingView,
  type Journey,
} from "./journey";
import { HOUSES, placeOnPlanet } from "./world";

const UP = new THREE.Vector3(0, 1, 0);

/** The flight path from where the camera is now, through a house's door. */
function pathTo(id: string, from: THREE.Vector3) {
  const h = HOUSES.find((h) => h.id === id)!;
  const house = new THREE.Object3D();
  placeOnPlanet(house, h.x, h.z, h.yaw);
  house.scale.setScalar(h.size);
  house.updateMatrixWorld();
  const at = (y: number, z: number) => house.localToWorld(new THREE.Vector3(DOOR.x, y, z));
  const approach = at(APPROACH.y, APPROACH.z);
  const start = from.clone().lerp(approach, 0.35);
  start.y = from.y * 0.86;
  return {
    curve: new THREE.CubicBezierCurve3(from.clone(), start, approach, at(DOOR.y, INSIDE_Z)),
    /** A spot deep inside the house, straight behind the doorway. */
    target: at(DOOR.y, -3),
    up: UP.clone().applyQuaternion(house.quaternion),
  };
}

/**
 * Drifts gently with the mouse in the village, and flies in and out of houses.
 * Mounted once the models are loaded.
 */
export function CameraRig({
  target,
  still,
  journeyRef,
  veilRef,
  onReady,
  onArrive,
  onLeave,
  onHome,
}: {
  /** The house to be in, or null for the village. */
  target: string | null;
  still: boolean;
  journeyRef: RefObject<Journey>;
  /** The cream layer over the scene; faded here directly, without re-rendering. */
  veilRef: RefObject<HTMLDivElement | null>;
  onReady: () => void;
  onArrive: (id: string) => void;
  onLeave: () => void;
  onHome: () => void;
}) {
  const home = useRef(new THREE.Vector3(HOME.x, HOME.y, HOME.z));
  const path = useRef<ReturnType<typeof pathTo> | null>(null);
  const look = useRef(new THREE.Vector3());
  const ready = useRef(false);

  useEffect(() => {
    // after a hot reload, start again from wherever the page says we are
    ready.current = false;
  }, []);

  useFrame(({ camera, pointer, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const j = journeyRef.current;
    const rest = restingView(size.width, size.height);

    const begin = (id: string) => {
      j.id = id;
      j.away = true;
      j.speed = 0;
      path.current = pathTo(id, home.current);
    };

    if (!ready.current) {
      ready.current = true;
      home.current.copy(rest.home);
      onReady();
      if (target) {
        // opened from a direct link: already inside
        begin(target);
        j.p = 1;
        onArrive(target);
      }
    }

    if (target && target !== j.id && j.p === 1) {
      // straight from one page to another
      begin(target);
      onArrive(target);
    } else if (target && j.p === 0 && (!j.away || j.id !== target)) {
      begin(target);
    }

    if (j.away) {
      const goal = target && target === j.id ? 1 : 0;
      const before = j.p;
      if (still && (j.p === 0 || j.p === 1)) {
        // no flight: fade to cream, switch places, fade back
        if (goal === 0 && j.p === 1) {
          j.p = 0;
          j.fade = 1;
        } else {
          j.fade = THREE.MathUtils.clamp(j.fade + (goal ? dt : -dt) / FADE_SECONDS, 0, 1);
          if (goal === 1 && j.fade === 1) j.p = 1;
        }
      } else {
        j.fade = Math.max(0, j.fade - dt / FADE_SECONDS);
        if (j.p !== goal) advance(j, goal, dt);
      }
      if (before === 1 && j.p < 1) onLeave();
      if (before < 1 && j.p === 1) {
        j.fade = 0; // from here on `p` keeps the cream up
        onArrive(j.id!);
      }
      if (goal === 0 && j.p === 0 && j.fade === 0) {
        j.away = false;
        if (!target) onHome();
      }
    } else {
      // drifting pauses during a trip, and eases back in afterwards
      const px = still ? 0 : pointer.x;
      const py = still ? 0 : pointer.y;
      home.current.x = THREE.MathUtils.damp(home.current.x, rest.home.x + px * DRIFT.x, 2.5, dt);
      home.current.y = THREE.MathUtils.damp(home.current.y, rest.home.y + py * DRIFT.y, 2.5, dt);
      home.current.z = rest.home.z;
    }

    look.current.copy(rest.look);
    if (path.current && j.p > 0) {
      const turn = ramp(TURN_TO_DOOR, j.p);
      path.current.curve.getPointAt(j.p, camera.position);
      look.current.lerp(path.current.target, turn);
      camera.up.copy(UP).lerp(path.current.up, turn).normalize();
    } else {
      camera.position.copy(home.current);
      camera.up.copy(UP);
    }
    camera.lookAt(look.current);

    if (veilRef.current) {
      veilRef.current.style.opacity = String(Math.max(j.fade, ramp(CREAM_FADES_IN, j.p)));
      // at night it starts as lamplight, then settles into the dark page
      veilRef.current.style.setProperty("--lamplight", `${(100 - ramp(LAMP_DIMS, j.p) * 100).toFixed(1)}%`);
    }
  });
  return null;
}
