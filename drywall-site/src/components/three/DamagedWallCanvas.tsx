"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";
import { mat } from "./tools";

/**
 * Quote page: a section of wall with a punched-through hole, glowing cracks
 * and floating debris, framed by orange "inspection" planes that sweep over it.
 */

function holeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-1.5, -1.5);
  s.lineTo(1.5, -1.5);
  s.lineTo(1.5, 1.5);
  s.lineTo(-1.5, 1.5);
  s.closePath();
  const h = new THREE.Path();
  const pts = 11;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r = 0.55 + (i % 2 === 0 ? 0.22 : -0.05) + Math.sin(i * 2.3) * 0.08;
    const x = Math.cos(a) * r + 0.1;
    const y = Math.sin(a) * r - 0.05;
    if (i === 0) h.moveTo(x, y);
    else h.lineTo(x, y);
  }
  s.holes.push(h);
  return s;
}

const CRACKS: [number, number][][] = [
  [
    [0.8, 0.2],
    [1.05, 0.45],
    [1.2, 0.4],
    [1.48, 0.75],
  ],
  [
    [-0.4, 0.55],
    [-0.62, 0.9],
    [-0.55, 1.15],
    [-0.8, 1.48],
  ],
  [
    [-0.5, -0.45],
    [-0.85, -0.6],
    [-1.05, -0.95],
    [-1.48, -1.05],
  ],
  [
    [0.55, -0.6],
    [0.7, -1.0],
    [0.62, -1.48],
  ],
];

function Wall({ still }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Mesh>(null);
  const debris = useRef<THREE.Group>(null);
  const geo = useMemo(() => new THREE.ExtrudeGeometry(holeShape(), { depth: 0.45, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), []);
  const crackGeo = useMemo(() => {
    const arr: number[] = [];
    for (const c of CRACKS) for (let i = 0; i < c.length - 1; i++) arr.push(c[i]![0], c[i]![1], 0.475, c[i + 1]![0], c[i + 1]![1], 0.475);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  const chunks = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        p: [Math.cos(i * 1.9) * (0.9 + (i % 3) * 0.35), Math.sin(i * 1.3) * 0.9, 0.6 + (i % 4) * 0.28] as [number, number, number],
        s: 0.08 + (i % 3) * 0.05,
        r: [i * 0.7, i * 1.1, i * 0.4] as [number, number, number],
      })),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (root.current) {
      root.current.rotation.y = -0.45 + (still ? 0 : Math.sin(t * 0.4) * 0.15) + state.pointer.x * 0.12;
      root.current.rotation.x = 0.1 - state.pointer.y * 0.08;
    }
    if (scan.current && !still) scan.current.position.y = Math.sin(t * 0.9) * 1.4;
    if (debris.current && !still) {
      debris.current.children.forEach((c, i) => {
        c.rotation.x += 0.004 + i * 0.0006;
        c.rotation.y += 0.003;
        c.position.z = (chunks[i]?.p[2] ?? 0.6) + Math.sin(t + i) * 0.08;
      });
    }
  });

  return (
    <group ref={root}>
      <mesh geometry={geo} material={[mat.board, mat.boardEdge]} position={[0, 0, 0]} />
      {/* exposed gypsum core around the hole */}
      <mesh position={[0.1, -0.05, 0.225]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.43, 11, 1, true]} />
        <meshStandardMaterial color="#cfc6b4" roughness={1} side={THREE.BackSide} />
      </mesh>
      <lineSegments geometry={crackGeo}>
        <lineBasicMaterial color="#ff7a2a" toneMapped={false} />
      </lineSegments>
      {/* inspection planes */}
      <mesh position={[-1.9, 0, 0.4]} rotation={[0, 0.9, 0]}>
        <planeGeometry args={[1.8, 3.2]} />
        <meshBasicMaterial color="#ff5500" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[1.9, 0, 0.4]} rotation={[0, -0.9, 0]}>
        <planeGeometry args={[1.8, 3.2]} />
        <meshBasicMaterial color="#ff5500" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={scan} position={[0, 0, 0.6]}>
        <planeGeometry args={[3.6, 0.04]} />
        <meshBasicMaterial color="#ff7a2a" toneMapped={false} transparent opacity={0.9} />
      </mesh>
      <group ref={debris}>
        {chunks.map((c, i) => (
          <mesh key={i} position={c.p} rotation={c.r} material={i % 2 ? mat.board : mat.boardEdge}>
            <boxGeometry args={[c.s * 1.6, c.s, c.s * 0.5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function DamagedWallCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [0, 0.3, 6.4], fov: 38 }} env={0.5}>
      <ambientLight intensity={0.3} />
      <directionalLight position={[-3, 3, 5]} intensity={1.6} color="#fff2e0" />
      <pointLight position={[0.1, -0.05, -1]} intensity={14} distance={5} color="#ff5500" />
      <pointLight position={[2, -1, 3]} intensity={6} distance={8} color="#ff7a2a" />
      <Wall {...props} />
    </SceneCanvas>
  );
}
