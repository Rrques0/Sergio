import * as THREE from "three";
import layout from "../kit/layout.json";

/** Where everything is at each point of the scroll. Room coordinates are inches, same as the Blender files. */

export const IN = 0.0254;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scroll ranges of the five beats. */
export const BEAT = {
  hero: [0, 0.1],
  push: [0.07, 0.24],
  seam: [0.2, 0.45],
  open: [0.46, 0.62],
  apart: [0.6, 0.85],
  close: [0.86, 0.96],
} as const;

/** Room inches (x right, y back, z up) → three.js metres. */
export const room = (x: number, y: number, z: number, out = new THREE.Vector3()) => out.set(x * IN, z * IN, -y * IN);

/** How far each layer moves when the corner comes apart, in inches. R moves back, L moves left, F moves down. */
const R: Record<string, number> = { outlet: -13, paint: 0, primer: 13, skim: 26, "coat-3": 39, "coat-2": 52, "coat-1": 65, tape: 77, screw: 88, board: 104, insulation: 124, stud: 150, "corner-stud": 150, plate: 150, "outlet-box": 172, cable: 172 };
const L: Record<string, number> = { paint: 0, primer: 10, "coat-3": 20, "coat-2": 28, "coat-1": 36, tape: 44, bead: 52, screw: 60, board: 72, return: 88, stud: 106, "corner-stud": 106, plate: 106, header: 106, sill: 106, window: 132 };
const F: Record<string, number> = { board: 3, "floor-screw": -5, subfloor: -14, joist: -36 };

export function explode(wall: string, part: string, out = new THREE.Vector3()) {
  if (wall === "R") return room(0, R[part] ?? 0, 0, out);
  if (wall === "L") return room(-(L[part] ?? 0), 0, 0, out);
  if (wall === "F") return room(0, 0, F[part] ?? 0, out);
  return room(0, 0, 6, out);
}

export type Shot = { eye: THREE.Vector3; look: THREE.Vector3; fov: number; dx: number; dy: number };
const shot = (): Shot => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 27, dx: 0, dy: 0 });

const hero = shot(), near = shot(), apart = shot(), end = shot();
const tmp = new THREE.Vector3();

/** Distance multiplier so the whole room fits, whatever the screen shape. */
export function fit(aspect: number, share: number, wide: number, tall: number) {
  return Math.max(tall, wide / (share * aspect));
}

export function heroShot(aspect: number, out = hero): Shot {
  const c = layout.cameras.hero;
  const phone = aspect < 0.9;
  room(c.look[0]!, c.look[1]!, c.look[2]!, out.look);
  room(c.eye[0]!, c.eye[1]!, c.eye[2]!, out.eye);
  const k = fit(aspect, phone ? 0.97 : 0.55, 1.27, 1.27);
  out.eye.sub(out.look).multiplyScalar(k).add(out.look);
  out.fov = c.fov;
  out.dx = phone ? 0 : 0.205;
  out.dy = phone ? -0.125 : -0.012;
  return out;
}

/** Where along the seam the camera is looking, in inches from the corner. */
export const seamX = (p: number) => lerp(86, 20, ease(seg(p, BEAT.seam[0] + 0.03, BEAT.seam[1] - 0.015)));

/** held: 0 → 1 while a piece is up front, so the scene slides clear of the spec card. */
export function camera(p: number, aspect: number, yaw: number, pitch: number, held: number, out: Shot): Shot {
  const phone = aspect < 0.9;
  heroShot(aspect);

  const x = seamX(p);
  const d = phone ? 54 : 40;
  // look along the wall at first, then square on, so the left wall stays out of frame
  room(x + (phone ? 7 : lerp(5, 14, clamp01((x - 20) / 40))), -d, 54, near.eye);
  room(x - (phone ? 0 : 1), 0, phone ? 46.5 : 47.6, near.look);
  near.dx = phone ? 0 : 0.06;
  near.dy = phone ? -0.03 : 0;

  const az = Math.PI / 4 + 0.06 + yaw;
  const el = Math.min(1.25, Math.max(0.05, 0.42 + pitch));
  const dist = 610 * fit(aspect, phone ? 1.02 : 0.86, 1.12, aspect < 1.75 ? 1.16 : 1) * IN;
  room(26, 24, 34, apart.look);
  apart.eye.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(apart.look);
  apart.dx = phone ? 0 : lerp(0.115, -0.13, held);
  apart.dy = phone ? lerp(-0.05, 0.12, held) : 0.02;

  end.look.copy(hero.look);
  end.eye.copy(hero.eye);
  end.dx = hero.dx;
  end.dy = hero.dy;

  const a = ease(seg(p, BEAT.push[0], BEAT.push[1]));
  const b = ease(seg(p, BEAT.open[0], BEAT.open[1]));
  const c = ease(seg(p, BEAT.close[0], BEAT.close[1]));
  const mix = (key: "eye" | "look") => {
    out[key].copy(hero[key]).lerp(near[key], a);
    out[key].lerp(apart[key], b).lerp(end[key], c);
  };
  mix("look");
  mix("eye");
  // swing out and around instead of cutting straight through the wall
  const swing = Math.sin(Math.PI * b) * (1 - c);
  if (swing > 0) out.eye.add(tmp.set(0.25, 0.35, 0.9).multiplyScalar(swing * (phone ? 2.4 : 1.6)));
  for (const k of ["dx", "dy"] as const) out[k] = lerp(lerp(lerp(hero[k], near[k], a), apart[k], b), end[k], c);
  out.fov = 27;
  return out;
}

export const openness = (p: number) => ease(seg(p, BEAT.open[0], BEAT.open[1])) * (1 - ease(seg(p, BEAT.close[0], BEAT.close[1])));

/** Tools hang in the air around the room once the light is on (hero view only). u, v are in half-rooms from the center. */
export const FLOAT: Record<string, { u: number; v: number; near: number; rot: [number, number, number]; scale: number }> = {
  "tape-roll": { u: -0.9, v: 0.86, near: 40, rot: [12, 62, 16], scale: 2.1 },
  "knife-6": { u: -0.9, v: 0.34, near: 60, rot: [16, 34, 112], scale: 1.75 },
  "knife-12": { u: -0.78, v: -0.68, near: 70, rot: [-26, 38, 148], scale: 1.55 },
  "mud-pan": { u: -0.24, v: -0.93, near: 80, rot: [34, 22, -14], scale: 1.45 },
  "screw-gun": { u: 0.52, v: -0.86, near: 80, rot: [6, -140, -22], scale: 1.8 },
  "utility-knife": { u: 0.74, v: 0.92, near: 20, rot: [8, 28, 58], scale: 2.3 },
};
