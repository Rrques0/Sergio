"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Kit, detectQuality, type Quality } from "../kit/registry";
import { useModel } from "../kit/useModel";
import { makeBeam, makeDust, makeGlow, makeSparks, studio, tent } from "./fx";
import { live, story } from "./store";
import { BEAT, FLOAT, IN, camera as cameraAt, clamp01, ease, explode, heroShot, lerp, openness, room, seamX, seg, type Shot } from "./timeline";

const D2R = Math.PI / 180;
const BG = "#07090c";
/** Strength of the baked bounce light next to the live lamp. */
const BOUNCE = 2.3;
const COLD = { sky: new THREE.Color("#7f9cd6"), ground: new THREE.Color("#10151f") };
const WARM = { sky: new THREE.Color("#a9bcdc"), ground: new THREE.Color("#4a2d14") };

type Piece = {
  obj: THREE.Object3D;
  part: string;
  wall: string;
  tool: boolean;
  p0: THREE.Vector3;
  q0: THREE.Quaternion;
  s0: THREE.Vector3;
  off: THREE.Vector3;
  /** Middle and size of the part in its own axes, metres. */
  mid: THREE.Vector3;
  size: THREE.Vector3;
  sel: number;
  lit: boolean;
};

/** How to hold a part up so its best side shows, in degrees. */
const POSE: Record<string, [number, number, number]> = {
  stud: [0, 0, 0], "corner-stud": [0, 0, 0], plate: [0, 0, 0], sill: [0, 0, 0], joist: [0, 0, 0],
  subfloor: [58, 0, 0], "t-square": [58, 0, 0], header: [0, -90, 0], return: [0, -90, 0], bead: [0, -90, 0],
  "mud-pan": [26, 0, 0], "screw-gun": [0, 0, 0], screw: [0, 90, 0], "floor-screw": [0, 0, 90], "utility-knife": [0, 0, 0],
};

/** Soft-edged coats are blended, so they have to be drawn from the board outward. */
const ORDER: Record<string, number> = { "coat-1": 1, "coat-2": 2, "coat-3": 3, skim: 4, primer: 5, paint: 6 };

/** The two knives that pull a coat along the wall during the close-up. */
const PULL = [
  { knife: "knife-6", coat: "mud-1@R", from: 66, to: 80, when: [0.15, 0.27] },
  { knife: "knife-12", coat: "mud-3@R", from: 45, to: 60, when: [0.225, 0.35] },
] as const;
const MASK_SPAN = 36; // inches covered by one coat-edge picture, see pipeline/masks.py
const LEAN = 34 * D2R; // blade to wall

const LONG = new Set(["stud", "corner-stud", "plate", "sill", "joist", "header", "bead"]);

function measure(o: THREE.Object3D) {
  const box = new THREE.Box3();
  const m = new THREE.Matrix4();
  o.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
  o.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(m.multiplyMatrices(inv, mesh.matrixWorld)));
  });
  return { mid: box.getCenter(new THREE.Vector3()).multiply(o.scale), size: box.getSize(new THREE.Vector3()).multiply(o.scale) };
}

function piece(obj: THREE.Object3D, part: string, wall: string): Piece {
  return { obj, part, wall, tool: wall === "tool", p0: obj.position.clone(), q0: obj.quaternion.clone(), s0: obj.scale.clone(), off: explode(wall, part), ...measure(obj), sel: 0, lit: false };
}

type Screws = { mesh: THREE.InstancedMesh; part: string; wall: string; base: THREE.Matrix4[]; off: THREE.Vector3; proto: THREE.Mesh };

/** On → a couple of stutters → steady, like a real work light. */
function flicker(t: number) {
  if (t < 0.05) return 0;
  if (t < 0.11) return 0.75;
  if (t < 0.18) return 0.06;
  if (t < 0.25) return 0.9;
  if (t < 0.36) return 0.22;
  return 0.9 + 0.1 * clamp01((t - 0.36) / 0.6);
}

function World({ quality }: { quality: Quality }) {
  const { gl, scene, size } = useThree();
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const roomGltf = useModel("room");
  const kitGltf = useModel("kit");
  const screwGltf = useModel("screw");
  const phone = quality === "phone";

  const W = useMemo(() => {
    const kit = new Kit(quality);
    const toolKit = new Kit(quality);
    const root = new THREE.Group();
    const pieces: Piece[] = [];
    const screws: Screws[] = [];
    const groups = new Map<string, THREE.Mesh[]>();

    const src = roomGltf.clone(true);
    src.updateMatrixWorld(true);
    for (const o of [...src.children]) {
      const part = o.userData.part as string | undefined;
      if (!part) continue;
      const wall = o.userData.wall as string;
      if (part === "screw" || part === "floor-screw") {
        const key = `${wall}|${part}`;
        groups.set(key, [...(groups.get(key) ?? []), o as THREE.Mesh]);
        continue;
      }
      if (o.userData.decal) {
        const m = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh) : null;
        kit.dress(o, false);
        if (m) m.raycast = () => {};
        root.add(o);
        pieces.push({ ...piece(o, part, wall), part: "stud" });
        o.userData.skip = true;
        continue;
      }
      kit.dress(o);
      if (ORDER[part]) {
        o.traverse((c) => {
          const mesh = c as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.renderOrder = ORDER[part]!;
          mesh.castShadow = false;
          const own = `${mesh.userData.mat as string}@R`;
          if (wall === "R" && PULL.some((k) => k.coat === own)) {
            mesh.userData.mat = own;
            mesh.material = kit.get(own);
          }
        });
      }
      root.add(o);
      pieces.push(piece(o, part, wall));
    }
    for (const [key, list] of groups) {
      const [wall, part] = key.split("|") as [string, string];
      const proto = list[0]!;
      const mesh = new THREE.InstancedMesh(proto.geometry, kit.get(part === "screw" ? "screwblack" : "galv"), list.length);
      const base = list.map((m) => m.matrixWorld.clone());
      base.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.userData.part = part;
      root.add(mesh);
      screws.push({ mesh, part, wall, base, off: explode(wall, part), proto });
    }

    kit.bake();

    const tools = kitGltf.clone(true);
    tools.updateMatrixWorld(true);
    for (const o of [...tools.children]) {
      toolKit.dress(o);
      root.add(o);
      pieces.push(piece(o, (o.userData.part as string) ?? o.name, "tool"));
    }

    // the close-up screw that flies out when you pick any screw
    const hero = screwGltf.clone(true).children[0]!;
    kit.dress(hero, false);
    hero.visible = false;
    root.add(hero);
    const heroPiece = { ...piece(hero, "screw", "hero"), off: new THREE.Vector3() };
    const nail = new THREE.Group();
    const fs = screws.find((s) => s.part === "floor-screw")!;
    const nm = new THREE.Mesh(fs.proto.geometry, kit.get("galv"));
    nm.scale.copy(fs.proto.scale);
    nail.add(nm);
    nail.visible = false;
    root.add(nail);
    const nailPiece = { ...piece(nail, "floor-screw", "hero"), off: new THREE.Vector3() };

    const byObj = new Map<THREE.Object3D, Piece>();
    for (const p of pieces) if (!p.obj.userData.skip) p.obj.traverse((c) => byObj.set(c, p));

    const find = (n: string) => pieces.find((p) => p.obj.name === n)!;
    // blade edge upright on the wall, handle leaning out and ahead
    const h = new THREE.Vector3(Math.cos(LEAN), 0, Math.sin(LEAN));
    const lean = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), h, new THREE.Vector3(Math.sin(LEAN), 0, -Math.cos(LEAN))));
    const pull = PULL.map((k) => ({ ...k, edge: kit.get(k.coat).alphaMap!, at: k.to as number }));
    return { kit, toolKit, root, pieces, screws, byObj, heroPiece, nailPiece, lean, pull, head: find("work-light-head"), led: find("work-light-led"), stand: find("work-light") };
  }, [roomGltf, kitGltf, screwGltf, quality]);

  const FX = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const lamp = new THREE.SpotLight("#fff0da", 0, 0, 58 * D2R, 0.7, 1.15);
    lamp.castShadow = true;
    lamp.shadow.autoUpdate = false;
    lamp.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    lamp.shadow.camera.near = 0.08;
    lamp.shadow.camera.far = 9;
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 0.006;
    lamp.shadow.radius = phone ? 3 : 5;
    const moon = new THREE.DirectionalLight("#86aefc", 0);
    moon.castShadow = true;
    moon.shadow.autoUpdate = false;
    moon.shadow.mapSize.setScalar(phone ? 512 : 1024);
    Object.assign(moon.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 0.5, far: 14 });
    moon.shadow.bias = -0.0008;
    moon.shadow.normalBias = 0.02;
    room(-130, -170, 170, moon.position);
    room(60, -10, 20, moon.target.position);
    const key = new THREE.DirectionalLight("#fff4e6", 0);
    const rim = new THREE.DirectionalLight("#a9c4ff", 0);
    const sky = new THREE.HemisphereLight("#9fb6da", "#4a2d14", 0);
    const under = new THREE.PointLight("#ff5a0a", 0, 74 * IN, 1.2); // stops short of the walls
    room(60, -60, -46, under.position);
    const back = new THREE.PointLight("#ff6a1a", 0, 0, 1.6);
    room(-40, 34, 70, back.position);
    const beam = makeBeam(118 * IN, 5 * IN, 66 * IN);
    const dust = makeDust(phone ? 260 : 620, dpr);
    const sparks = makeSparks(phone ? 70 : 150, dpr);
    const flare = makeGlow("#ffe2b4", 74);
    const spot = makeGlow("#ffffff", 17);
    const aura = makeGlow("#ff5500", 430, false);
    room(40, 40, 30, aura.position);
    aura.renderOrder = -10;
    const scrim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#050608", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    scrim.renderOrder = 50;
    scrim.visible = false;
    const seamLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([room(39.4, -0.35, 48), room(0.6, -0.35, 48)]), new THREE.LineDashedMaterial({ color: "#ff5500", dashSize: 0.7 * IN, gapSize: 0.55 * IN, transparent: true, opacity: 0, toneMapped: false }));
    seamLine.computeLineDistances();
    for (const o of [beam, dust, sparks, flare, spot, seamLine]) o.renderOrder = 20; // after the soft-edged coats
    const g = new THREE.Group();
    g.add(seamLine, lamp, lamp.target, moon, moon.target, key, key.target, rim, rim.target, sky, under, back, beam, dust, sparks, flare, spot, aura, scrim);
    return { g, seamLine, lamp, moon, key, rim, sky, under, back, beam, dust, sparks, flare, spot, aura, scrim };
  }, [gl, phone]);

  const S = useMemo(
    () => ({
      p: -1, wake: 0, env: null as THREE.Texture | null, last: 0, lamp: 0, yaw: 0, pitch: 0, sel: 0, frame: 0, hover: null as Piece | null,
      shot: { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 27, dx: 0, dy: 0 } as Shot,
      hidden: null as null | { s: Screws; i: number }, held: 0,
      v: new THREE.Vector3(), v2: new THREE.Vector3(), v3: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), e: new THREE.Euler(), m: new THREE.Matrix4(),
      right: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3(),
      floats: new Map<string, { pos: THREE.Vector3; quat: THREE.Quaternion; scale: number; phase: number }>(),
    }),
    [],
  );

  useEffect(() => {
    const env = studio(gl);
    scene.environment = env;
    const bright = tent(gl);
    S.env = bright;
    gl.toneMapping = THREE.NeutralToneMapping;
    story.set({ ready: true });
    return () => {
      scene.environment = null;
      env.dispose();
      bright.dispose();
      W.kit.dispose();
      W.toolKit.dispose();
      story.set({ ready: false, selected: null });
    };
  }, [gl, scene, W, S]);

  // where each tool hangs in the hero view, worked out from the hero camera so it frames on any screen
  useEffect(() => {
    const aspect = size.width / size.height;
    const h = heroShot(aspect);
    const fwd = h.look.clone().sub(h.eye).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd);
    const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd.clone().negate()));
    const c = room(62, -52, 36);
    const [hw, hh] = aspect < 0.9 ? [84, 76] : [100, 72];
    let i = 0;
    for (const [name, f] of Object.entries(FLOAT)) {
      const pos = c.clone().addScaledVector(right, f.u * hw * IN).addScaledVector(up, f.v * hh * IN).addScaledVector(fwd, -f.near * IN);
      const quat = basis.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(f.rot[0] * D2R, f.rot[1] * D2R, f.rot[2] * D2R)));
      S.floats.set(name, { pos, quat, scale: f.scale, phase: i++ * 1.7 });
    }
  }, [size, S]);

  // drag to turn, tap to pick
  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster();
    const m = new THREE.Vector2();
    let down: null | { x: number; y: number; yaw: number; pitch: number; moved: boolean; id: number } = null;
    let queued = false;
    const open = () => S.p > BEAT.apart[0] - 0.03 && S.p < BEAT.close[0] + 0.02;
    const cast = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      m.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(m, cam);
      const hits = ray.intersectObjects(W.root.children, true);
      for (const h of hits) {
        const s = W.screws.find((x) => x.mesh === h.object);
        if (s) return { part: s.part, screws: s, i: h.instanceId! };
        const pc = W.byObj.get(h.object);
        if (pc) return { part: pc.part, pc };
      }
      return null;
    };
    const paint = (pc: Piece | null) => {
      if (S.hover === pc) return;
      const swap = (p: Piece, on: boolean) =>
        p.obj.traverse((c) => {
          const mesh = c as THREE.Mesh;
          if (!mesh.isMesh) return;
          const k = p.tool ? W.toolKit : W.kit;
          const base = k.get(mesh.userData.mat as string);
          mesh.material = on ? k.lit(base) : base;
        });
      if (S.hover) swap(S.hover, false);
      if (pc) swap(pc, true);
      S.hover = pc;
    };
    const onDown = (e: PointerEvent) => {
      if (!open()) return;
      down = { x: e.clientX, y: e.clientY, yaw: live.yaw, pitch: live.pitch, moved: false, id: e.pointerId };
    };
    const onMove = (e: PointerEvent) => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (!down.moved && Math.hypot(dx, dy) > 7) {
          down.moved = true;
          live.dragging = true;
          el.setPointerCapture?.(down.id);
          el.style.cursor = "grabbing";
        }
        if (down.moved) {
          live.yaw = down.yaw - dx * 0.0055;
          if (e.pointerType === "mouse") live.pitch = Math.min(0.75, Math.max(-0.36, down.pitch + dy * 0.004));
        }
        return;
      }
      if (e.pointerType !== "mouse" || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (!open() || story.get().selected) {
          paint(null);
          el.style.cursor = open() ? "grab" : "";
          return;
        }
        const h = cast(e);
        paint(h?.pc ?? null);
        el.style.cursor = h ? "pointer" : "grab";
      });
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      live.dragging = false;
      el.style.cursor = open() ? "grab" : "";
      if (!d || d.moved || !open()) return;
      paint(null);
      if (story.get().selected) return story.select(null);
      const h = cast(e);
      if (!h) return;
      // a dab over a screw belongs to its coat: bring out the coat strip, not the loose dabs
      story.select(h.part, h.pc ? { node: h.pc.obj.userData.sub ? undefined : h.pc.obj.name } : { instance: h.i, node: h.screws!.wall });
    };
    const cancel = () => {
      down = null;
      live.dragging = false;
    };
    el.style.touchAction = "pan-y";
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", cancel);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [gl, cam, W, S]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.6);
    const damp = (r: number) => 1 - Math.exp(-dt * r);
    const t = state.clock.elapsedTime;
    const { awake, selected } = story.get();
    const aspect = size.width / size.height;
    S.frame++;
    S.p = S.p < 0 ? live.p : S.p + (live.p - S.p) * damp(8);
    const p = S.p;
    S.wake += ((awake ? 1 : 0) - S.wake) * damp(awake ? 1.9 : 5);
    const since = (performance.now() - live.wokeAt) / 1000;
    S.lamp = awake ? flicker(since) : S.lamp * (1 - damp(14));
    if (!live.dragging && p < BEAT.open[0]) {
      live.yaw += (0 - live.yaw) * damp(3);
      live.pitch += (0 - live.pitch) * damp(3);
    }
    S.yaw += (live.yaw - S.yaw) * damp(9);
    S.pitch += (live.pitch - S.pitch) * damp(9);
    const e = openness(p);
    const near = ease(seg(p, BEAT.push[0], BEAT.push[1])) * (1 - ease(seg(p, BEAT.open[0], BEAT.open[1])));
    const idle = e > 0.9 && !selected ? Math.sin(t * 0.22) * 0.1 : 0;

    // camera
    const sh = cameraAt(p, aspect, S.yaw + idle, S.pitch, ease(clamp01(S.sel)), S.shot);
    if (process.env.NODE_ENV !== "production") {
      // look anywhere while developing: window.__shot = { eye: [x, y, z], look: [x, y, z], fov } in room inches
      const d = (window as unknown as { __shot?: { eye: [number, number, number]; look: [number, number, number]; fov?: number } }).__shot;
      if (d) {
        room(...d.eye, sh.eye);
        room(...d.look, sh.look);
        sh.fov = d.fov ?? 27;
        sh.dx = sh.dy = 0;
      }
    }
    cam.position.copy(sh.eye);
    cam.up.set(0, 1, 0);
    cam.lookAt(sh.look);
    if (cam.fov !== sh.fov) cam.fov = sh.fov;
    // layers of mud are a hair apart: keep the near plane as far out as possible so they never flicker through each other
    cam.near = S.held > 0.002 ? 0.06 : lerp(1.4, 0.22, Math.min(1, near * 1.6));
    cam.setViewOffset(size.width, size.height, -sh.dx * size.width, sh.dy * size.height, size.width, size.height);
    cam.updateMatrixWorld(true);
    cam.matrixWorld.extractBasis(S.right, S.up, S.fwd);
    S.fwd.negate();

    // the light: on its stand, then held low against the wall for the close-up
    const { lamp, beam, dust, sparks, flare, spot, aura, moon, key, rim, sky, under, back, scrim, seamLine } = FX;
    const L = S.lamp;
    const headQ = W.head.obj.quaternion;
    S.v.set(0, 0, 1).applyQuaternion(headQ);
    S.v2.copy(W.head.obj.position).addScaledVector(S.v, 3.4 * IN);
    beam.position.copy(S.v2);
    beam.quaternion.copy(headQ);
    const sx = seamX(p);
    room(sx + 13, -11, 101, S.v3); // straight down the wall: a level seam shows best with the light above it
    lamp.position.copy(S.v2).lerp(S.v3, near);
    S.v3.copy(S.v2).addScaledVector(S.v, 2.4);
    room(sx - 4, 0, 34, lamp.target.position);
    lamp.target.position.lerpVectors(S.v3, lamp.target.position, near);
    lamp.target.updateMatrixWorld();
    lamp.angle = lerp(58, 33, near) * D2R; // a tighter cone keeps shadow edges crisp up close
    lamp.intensity = L * lerp(lerp(8.4, 18, near), 7.5, e);
    const bm = beam.material as THREE.ShaderMaterial;
    bm.uniforms.uTime!.value = t;
    bm.uniforms.uPower!.value = L * 0.55 * (1 - near) * (1 - e * 0.75);
    const dm = dust.material as THREE.ShaderMaterial;
    dm.uniforms.uTime!.value = t;
    dm.uniforms.uPower!.value = L * lerp(0.75, 0.5, near) * (1 - e);
    dm.uniforms.uPos!.value.copy(lamp.position);
    dm.uniforms.uDir!.value.copy(lamp.target.position).sub(lamp.position).normalize();
    flare.position.copy(S.v2);
    spot.position.copy(S.v2);
    (flare.material as THREE.SpriteMaterial).opacity = L * 0.34 * (1 - near);
    (spot.material as THREE.SpriteMaterial).opacity = L * 0.8 * (1 - near);
    const led = W.toolKit.get("led");
    led.emissiveIntensity = 0.02 + L * 7;
    led.color.setScalar(0.25 + 0.75 * L);
    const sm = sparks.material as THREE.ShaderMaterial;
    sm.uniforms.uTime!.value = t;
    sm.uniforms.uPower!.value = S.wake * (1 - near) * lerp(1, 0.35, e) * (1 + 1.6 * Math.exp(-since * 1.6) * (awake ? 1 : 0));
    (aura.material as THREE.SpriteMaterial).opacity = S.wake * 0.34 * (1 - near) * (1 - e * 0.5);
    aura.scale.setScalar(lerp(430, 700, e) * IN);

    // moonlight when it is dark, studio light when it is apart
    const dark = 1 - L;
    moon.intensity = lerp(0.07, 0.95, dark) * (1 - e) * (1 - near * 0.7);
    key.position.copy(cam.position).addScaledVector(S.right, 3.2).addScaledVector(S.up, 4.5);
    key.target.position.copy(sh.look);
    key.target.updateMatrixWorld();
    key.intensity = L * lerp(lerp(0.26, 0.03, near), 1.25, e);
    rim.position.copy(sh.look).addScaledVector(S.right, -5).addScaledVector(S.up, 5).addScaledVector(S.fwd, 7);
    rim.target.position.copy(sh.look);
    rim.target.updateMatrixWorld();
    rim.intensity = lerp(0.55, lerp(0.8, 1.5, e), L) * (1 - near);
    sky.intensity = lerp(0.34, lerp(lerp(0.56, 0.74, near), 0.7, e), L);
    sky.color.copy(COLD.sky).lerp(WARM.sky, L);
    sky.groundColor.copy(COLD.ground).lerp(WARM.ground, L);
    under.intensity = S.wake * 11 * (1 - near) * (1 - e * 0.6);
    back.intensity = S.wake * 2.4 * (1 - near) * (1 - e * 0.6);
    scene.environmentIntensity = lerp(0.01, lerp(lerp(0.36, 0.2, near), 0.62, e), L);
    const together = 1 - ease(seg(e, 0, 0.2));
    W.kit.bakePower(L * lerp(BOUNCE, BOUNCE * 0.5, near) * together, together);
    if (S.env) W.toolKit.reflect(S.env, lerp(0.08, lerp(1.05, 0.9, e), L));

    if (S.frame % 30 === 0) gl.domElement.dataset.calls = `${gl.info.render.calls}/${gl.info.render.triangles}`;

    // parts
    const fl = S.wake * (1 - ease(seg(p, 0.03, 0.16)));
    const showing = selected && e > 0.55 ? selected : null;
    if (showing) {
      const pick = live.pick;
      const sc = W.screws.filter((s) => s.part === showing);
      if (sc.length && !S.hidden) {
        const s = sc.find((x) => x.wall === pick?.node) ?? sc[0]!;
        const i = Math.min(pick?.instance ?? 9, s.base.length - 1);
        S.hidden = { s, i };
        const hp = showing === "screw" ? W.heroPiece : W.nailPiece;
        s.base[i]!.decompose(hp.p0, hp.q0, S.v3);
        hp.off.copy(s.off);
      }
    }
    if (!showing && S.hidden && Math.max(W.heroPiece.sel, W.nailPiece.sel) < 0.02) S.hidden = null;
    let chosen: Piece | null = null;
    if (showing) {
      chosen = showing === "screw" ? W.heroPiece : showing === "floor-screw" ? W.nailPiece : (W.pieces.find((q) => q.part === showing && !q.obj.userData.skip && q.obj.name === live.pick?.node) ?? W.pieces.find((q) => q.part === showing && !q.obj.userData.skip) ?? null);
    }

    // each knife rides the end of its coat
    const onWall = ease(seg(p, 0.05, 0.17)) * (1 - ease(seg(p, 0.44, 0.53)));
    for (const k of W.pull) {
      k.at = lerp(k.from, k.to, ease(seg(p, k.when[0], k.when[1])));
      k.edge.offset.x = (k.to - k.at) / MASK_SPAN;
    }

    const place = (q: Piece) => {
      const o = q.obj;
      const isLamp = q.part === "work-light";
      o.position.copy(q.p0);
      o.quaternion.copy(q.q0);
      let k = 1;
      if (q.tool && !isLamp) {
        const f = S.floats.get(o.name);
        const k6 = W.pull.find((x) => x.knife === o.name);
        const air = k6 && p < 0.3 ? S.wake : fl; // knives go straight from the air to the wall
        if (f && air > 0.001) {
          const a = ease(clamp01(air * 1.5 - (f.phase / 1.7) * 0.07));
          S.v.copy(f.pos);
          S.v.y += Math.sin(t * 0.8 + f.phase) * 0.035;
          S.v2.copy(q.mid).multiplyScalar(f.scale).applyQuaternion(f.quat);
          S.v.sub(S.v2);
          o.position.lerp(S.v, a);
          S.e.set(Math.sin(t * 0.5 + f.phase) * 0.1, Math.cos(t * 0.42 + f.phase) * 0.14, Math.sin(t * 0.37 + f.phase * 2) * 0.07);
          S.q.copy(f.quat).multiply(S.q2.setFromEuler(S.e));
          o.quaternion.slerp(S.q, a);
          k = lerp(1, f.scale, a);
        }
        if (k6 && onWall > 0) {
          // the model turns about its middle, so step back from there to the edge of the blade
          S.v2.set(q.mid.x, q.mid.y - q.size.y / 2, q.mid.z).applyQuaternion(W.lean);
          o.position.lerp(room(k6.at, -0.07, 48.5, S.v).sub(S.v2), onWall);
          o.quaternion.slerp(W.lean, onWall);
          k = lerp(k, 1, onWall);
        }
      }
      if (e > 0) o.position.addScaledVector(q.off, e);
      // selected: glide to the front and turn slowly
      const goal = q === chosen ? 1 : 0;
      q.sel += (goal - q.sel) * damp(goal ? 4.2 : 6);
      if (q.sel > 0.002) {
        const s = ease(clamp01(q.sel * 1.02));
        const pose = POSE[q.part] ?? [0, 0, 0];
        S.e.set(pose[0] * D2R, pose[1] * D2R, pose[2] * D2R);
        S.q.setFromEuler(S.e);
        const long = LONG.has(q.part);
        if (long) S.e.set(0.26, -0.98 + Math.sin(t * 0.5) * 0.12, 0.05);
        else S.e.set(0.2, -0.5 + Math.sin(t * 0.55) * 0.42, 0);
        S.q.premultiply(S.q2.setFromEuler(S.e)).premultiply(cam.quaternion);
        // size on screen → distance
        S.v3.copy(q.size).multiplyScalar(0.5);
        const rx = Math.hypot(S.v3.x, S.v3.z * 0.6), ry = Math.hypot(S.v3.y, S.v3.z * 0.5);
        if (long) S.v3.multiplyScalar(0.44);
        const wide = q.part in POSE && Math.abs(pose[1]) === 90 ? Math.max(S.v3.z, S.v3.x) : rx;
        const tv = Math.tan((sh.fov * D2R) / 2), narrow = aspect < 0.9;
        const dist = Math.max(wide / (tv * aspect * (narrow ? 0.66 : 0.4)), Math.max(ry, S.v3.z * 0.6) / (tv * (narrow ? 0.4 : 0.58)), 0.16);
        S.v.copy(cam.position).addScaledVector(S.fwd, dist).addScaledVector(S.right, (narrow ? 0 : -0.2 - 0.0) * tv * aspect * dist).addScaledVector(S.up, (narrow ? 0.34 : 0.02) * tv * dist);
        // undo the page's off-center framing for the held part
        S.v.addScaledVector(S.right, -sh.dx * 2 * tv * aspect * dist).addScaledVector(S.up, -sh.dy * 2 * tv * dist);
        S.v2.copy(q.mid).applyQuaternion(S.q);
        S.v.sub(S.v2);
        o.position.lerp(S.v, s);
        o.quaternion.slerp(S.q, s);
        k = lerp(k, 1, s);
        if (goal) {
          scrim.position.copy(cam.position).addScaledVector(S.fwd, dist + q.size.length() * 0.62 + 0.02);
          scrim.quaternion.copy(cam.quaternion);
          const d2 = dist + q.size.length() * 0.62 + 0.02;
          scrim.scale.set(d2 * tv * aspect * 3, d2 * tv * 3, 1);
        }
      }
      o.scale.copy(q.s0).multiplyScalar(k);
    };
    for (const q of W.pieces) place(q);
    place(W.heroPiece);
    place(W.nailPiece);
    W.heroPiece.obj.visible = W.heroPiece.sel > 0.01;
    W.nailPiece.obj.visible = W.nailPiece.sel > 0.01;
    for (const s of W.screws) {
      s.mesh.position.copy(s.off).multiplyScalar(e);
      const hide = S.hidden?.s === s ? S.hidden.i : -1;
      if ((s.mesh.userData.hide ?? -1) !== hide) {
        const was = s.mesh.userData.hide ?? -1;
        if (was >= 0) s.mesh.setMatrixAt(was, s.base[was]!);
        if (hide >= 0) s.mesh.setMatrixAt(hide, S.m.makeScale(0, 0, 0));
        s.mesh.instanceMatrix.needsUpdate = true;
        s.mesh.userData.hide = hide;
      }
    }
    S.held = Math.max(W.heroPiece.sel, W.nailPiece.sel, ...W.pieces.map((q) => q.sel));
    S.sel += ((chosen ? 1 : 0) - S.sel) * damp(5);
    (scrim.material as THREE.MeshBasicMaterial).opacity = S.sel * 0.72;
    scrim.visible = S.sel > 0.01;

    // shadows are only redrawn while something is moving
    const moving = S.frame < 12 || Math.abs(live.p - p) > 1e-4 || (S.wake > 0.002 && S.wake < 0.995) || S.held > 0.002;
    const beatOk = !phone || S.frame % 2 === 0;
    if (moving && beatOk && L > 0) lamp.shadow.needsUpdate = true;
    if ((S.frame < 12 || (moving && L < 0.98)) && beatOk) moon.shadow.needsUpdate = true;
    // the seam line: shows where the joint is once it has disappeared
    const lm = seamLine.material as THREE.LineDashedMaterial;
    lm.opacity = near * ease(seg(p, 0.405, 0.43)) * 0.95;
    seamLine.visible = lm.opacity > 0.01;
  });

  return (
    <>
      <primitive object={W.root} />
      <primitive object={FX.g} />
    </>
  );
}

export default function StoryCanvas({ active }: { active: boolean }) {
  const [quality] = useState<Quality>(detectQuality);
  const [dpr] = useState(() => Math.min(window.devicePixelRatio || 1, 1.5));
  return (
    <Canvas
      shadows
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 27, near: 0.05, far: 90, position: [6, 4, 6] }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance", stencil: false }}
      aria-hidden="true"
    >
      <color attach="background" args={[BG]} />
      <Suspense fallback={null}>
        <World quality={quality} />
      </Suspense>
    </Canvas>
  );
}
