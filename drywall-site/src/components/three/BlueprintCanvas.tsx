"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";

/**
 * Builders hero: a three-storey stud-framed building drawn as glowing
 * blueprint lines. Scrolling lifts the floors apart (the "building exploder").
 */

const W = 6;
const D = 4.4;
const FH = 1.3;

type Seg = [number, number, number, number, number, number];

function floorSegments(level: number): Float32Array {
  const s: Seg[] = [];
  const x0 = -W / 2;
  const x1 = W / 2;
  const z0 = -D / 2;
  const z1 = D / 2;
  const rect = (y: number) => {
    s.push([x0, y, z0, x1, y, z0], [x1, y, z0, x1, y, z1], [x1, y, z1, x0, y, z1], [x0, y, z1, x0, y, z0]);
  };
  rect(0);
  rect(FH);
  // Window openings on the front and right walls: skip studs, draw header + sill.
  const openings = [
    { axis: "x", at: z1, from: -2.2, to: -1.2 },
    { axis: "x", at: z1, from: 0.6, to: 1.6 },
    { axis: "z", at: x1, from: -1.4, to: -0.2 },
  ];
  if (level === 0) openings.push({ axis: "x", at: z1, from: -0.4, to: 0.2 });
  const inOpening = (axis: string, at: number, t: number) => openings.some((o) => o.axis === axis && o.at === at && t > o.from && t < o.to);
  const studs = (axis: "x" | "z", at: number, from: number, to: number) => {
    for (let t = from; t <= to + 1e-6; t += 0.4) {
      if (inOpening(axis, at, t)) continue;
      if (axis === "x") s.push([t, 0, at, t, FH, at]);
      else s.push([at, 0, t, at, FH, t]);
    }
  };
  studs("x", z0, x0, x1);
  studs("x", z1, x0, x1);
  studs("z", x0, z0, z1);
  studs("z", x1, z0, z1);
  for (const o of openings) {
    for (const y of [0.42, 1.02]) {
      if (o.axis === "x") s.push([o.from, y, o.at, o.to, y, o.at]);
      else s.push([o.at, y, o.from, o.at, y, o.to]);
    }
  }
  // Interior partitions.
  s.push([x0, 0, 0.4, 1.0, 0, 0.4], [x0, FH, 0.4, 1.0, FH, 0.4], [1.0, 0, z0, 1.0, 0, 0.4], [1.0, FH, z0, 1.0, FH, 0.4]);
  studs("x", 0.4, x0, 1.0);
  studs("z", 1.0, z0, 0.4);
  // Floor joists.
  for (let x = x0; x <= x1 + 1e-6; x += 0.6) s.push([x, 0, z0, x, 0, z1]);
  return new Float32Array(s.flat());
}

function dimensionSegments(): Float32Array {
  const s: Seg[] = [];
  const y = -0.25;
  const z = D / 2 + 0.6;
  s.push([-W / 2, y, z, W / 2, y, z]);
  for (const x of [-W / 2, W / 2]) s.push([x, y - 0.12, z, x, y + 0.12, z]);
  const x = W / 2 + 0.6;
  s.push([x, y, -D / 2, x, y, D / 2]);
  for (const zz of [-D / 2, D / 2]) s.push([x, y - 0.12, zz, x, y + 0.12, zz]);
  // Height dimension on the left.
  const xl = -W / 2 - 0.6;
  s.push([xl, 0, D / 2, xl, FH * 3, D / 2]);
  for (const yy of [0, FH, FH * 2, FH * 3]) s.push([xl - 0.1, yy, D / 2, xl + 0.1, yy, D / 2]);
  return new Float32Array(s.flat());
}

function Lines({ data, color, opacity }: { data: Float32Array; color: string; opacity: number }) {
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  );
}

function Building({ progress, still }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const floors = useRef<(THREE.Group | null)[]>([]);
  const e = useRef(0);
  const segs = useMemo(() => [0, 1, 2].map(floorSegments), []);
  const dims = useMemo(dimensionSegments, []);

  useFrame((state, delta) => {
    const target = THREE.MathUtils.clamp(progress.current, 0, 1);
    e.current = still ? target : THREE.MathUtils.damp(e.current, target, 3.5, delta);
    floors.current.forEach((g, i) => {
      if (g) g.position.y = i * FH + i * e.current * 0.9;
    });
    if (root.current) {
      root.current.rotation.y = -0.62 + (still ? 0 : Math.sin(state.clock.elapsedTime * 0.2) * 0.12) + state.pointer.x * 0.1;
    }
  });

  return (
    <group ref={root} position={[0, -1.5, 0]}>
      {segs.map((data, i) => (
        <group
          key={i}
          ref={(g) => {
            floors.current[i] = g;
          }}
        >
          <Lines data={data} color="#9cc8ff" opacity={0.85} />
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W, D]} />
            <meshBasicMaterial color="#3b7bd6" transparent opacity={0.08} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <Lines data={dims} color="#d6e6ff" opacity={0.6} />
    </group>
  );
}

export default function BlueprintCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [0, 6.2, 12.5], fov: 36 }} lookAt={[0, 0.4, 0]} env={0}>
      <Building {...props} />
    </SceneCanvas>
  );
}
