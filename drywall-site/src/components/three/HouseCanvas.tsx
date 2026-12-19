"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";

/** A suburban two-storey home with an attached garage, on a lawn plinth. Built from primitives. */

const m = {
  siding: new THREE.MeshStandardMaterial({ color: "#d9cbb2", roughness: 0.85 }),
  stone: new THREE.MeshStandardMaterial({ color: "#a89884", roughness: 0.95 }),
  roof: new THREE.MeshStandardMaterial({ color: "#4a4e54", roughness: 0.8 }),
  trim: new THREE.MeshStandardMaterial({ color: "#f5f2ec", roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: "#2b3f55", roughness: 0.15, metalness: 0.4, emissive: "#ffb066", emissiveIntensity: 0.25 }),
  door: new THREE.MeshStandardMaterial({ color: "#5b3a24", roughness: 0.6 }),
  grass: new THREE.MeshStandardMaterial({ color: "#5d8a3e", roughness: 0.95 }),
  dirt: new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 1 }),
  concrete: new THREE.MeshStandardMaterial({ color: "#c9c6c0", roughness: 0.9 }),
  bush: new THREE.MeshStandardMaterial({ color: "#3f6b2c", roughness: 0.9 }),
};

function Gable({ w, d, h, ...g }: { w: number; d: number; h: number; position?: [number, number, number]; rotation?: [number, number, number] }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.15, 0);
    s.lineTo(w / 2 + 0.15, 0);
    s.lineTo(0, h);
    s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: d + 0.3, bevelEnabled: false });
    e.translate(0, 0, -(d + 0.3) / 2);
    return e;
  }, [w, d, h]);
  return <mesh geometry={geo} material={m.roof} {...g} />;
}

function Window({ position, w = 0.5, h = 0.6, rotation }: { position: [number, number, number]; w?: number; h?: number; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={m.trim}>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.04]} />
      </mesh>
      <mesh material={m.glass} position={[0, 0, 0.025]}>
        <boxGeometry args={[w, h, 0.02]} />
      </mesh>
      <mesh material={m.trim} position={[0, 0, 0.04]}>
        <boxGeometry args={[0.03, h, 0.01]} />
      </mesh>
    </group>
  );
}

function House({ still }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!root.current) return;
    root.current.rotation.y = -0.55 + (still ? 0 : Math.sin(state.clock.elapsedTime * 0.3) * 0.12) + state.pointer.x * 0.1;
  });
  return (
    <group ref={root} position={[0, -1.0, 0]}>
      {/* plinth */}
      <RoundedBox args={[6.4, 0.25, 4.6]} radius={0.08} smoothness={2} material={m.grass} position={[0, -0.125, 0]} />
      <mesh material={m.dirt} position={[0, -0.45, 0]}>
        <boxGeometry args={[6.3, 0.4, 4.5]} />
      </mesh>
      <mesh material={m.concrete} position={[1.95, 0.01, 1.4]}>
        <boxGeometry args={[1.5, 0.02, 1.8]} />
      </mesh>
      <mesh material={m.concrete} position={[-0.35, 0.01, 1.6]}>
        <boxGeometry args={[0.45, 0.02, 1.4]} />
      </mesh>

      {/* main two-storey block */}
      <mesh material={m.siding} position={[-0.6, 1.1, -0.2]}>
        <boxGeometry args={[3.0, 2.2, 2.2]} />
      </mesh>
      <mesh material={m.stone} position={[-0.6, 0.35, 0.92]}>
        <boxGeometry args={[3.02, 0.7, 0.04]} />
      </mesh>
      <Gable w={3.0} d={2.2} h={1.0} position={[-0.6, 2.2, -0.2]} />
      {/* front gable bump */}
      <mesh material={m.siding} position={[-1.3, 1.1, 0.95]}>
        <boxGeometry args={[1.2, 2.2, 0.3]} />
      </mesh>
      <Gable w={1.2} d={0.6} h={0.7} position={[-1.3, 2.2, 1.0]} rotation={[0, Math.PI / 2, 0]} />
      {/* garage */}
      <mesh material={m.siding} position={[1.95, 0.65, -0.05]}>
        <boxGeometry args={[1.9, 1.3, 1.9]} />
      </mesh>
      <Gable w={1.9} d={1.9} h={0.7} position={[1.95, 1.3, -0.05]} rotation={[0, Math.PI / 2, 0]} />
      <mesh material={m.trim} position={[1.95, 0.5, 0.92]}>
        <boxGeometry args={[1.4, 0.95, 0.04]} />
      </mesh>
      {[0.2, 0.45, 0.7].map((y) => (
        <mesh key={y} material={m.concrete} position={[1.95, y, 0.945]}>
          <boxGeometry args={[1.4, 0.015, 0.01]} />
        </mesh>
      ))}
      {/* door + porch */}
      <mesh material={m.door} position={[-0.25, 0.45, 0.92]}>
        <boxGeometry args={[0.42, 0.85, 0.04]} />
      </mesh>
      {[-0.55, 0.05].map((x) => (
        <mesh key={x} material={m.trim} position={[x, 0.55, 1.25]}>
          <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
        </mesh>
      ))}
      <mesh material={m.roof} position={[-0.25, 1.12, 1.15]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.95, 0.05, 0.6]} />
      </mesh>
      {/* windows */}
      <Window position={[-1.3, 1.65, 1.12]} />
      <Window position={[-1.3, 0.55, 1.12]} w={0.7} />
      <Window position={[0.35, 1.65, 0.91]} />
      <Window position={[-0.3, 1.65, 0.91]} w={0.4} />
      <Window position={[-2.11, 1.5, -0.2]} rotation={[0, -Math.PI / 2, 0]} />
      {/* bushes */}
      {[
        [-1.9, 1.2],
        [-0.8, 1.25],
        [0.4, 1.2],
        [2.9, 1.0],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={m.bush} position={[x!, 0.18, z!]}>
          <sphereGeometry args={[0.24, 12, 10]} />
        </mesh>
      ))}
    </group>
  );
}

export default function HouseCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [7.2, 5.4, 9.8], fov: 34 }} lookAt={[0, 0.5, 0]} env={0.45}>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-5, 7, 5]} intensity={1.7} color="#fff1dc" />
      <pointLight position={[4, 1, 4]} intensity={10} distance={10} color="#ff7a2a" />
      <House {...props} />
    </SceneCanvas>
  );
}
