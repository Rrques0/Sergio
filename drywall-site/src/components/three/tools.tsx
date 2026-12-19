"use client";

/**
 * Low-poly drywall tools and shared scene helpers, built from primitives so the
 * site ships no model files. Every tool is modelled roughly to scale where
 * 1 unit ≈ 10 cm.
 */

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const mat = {
  steel: new THREE.MeshStandardMaterial({ color: "#e2e6ea", metalness: 0.7, roughness: 0.22 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: "#5d646c", metalness: 0.85, roughness: 0.4 }),
  aluminum: new THREE.MeshStandardMaterial({ color: "#dfe3e7", metalness: 0.75, roughness: 0.35 }),
  orange: new THREE.MeshStandardMaterial({ color: "#ff5a0a", metalness: 0.15, roughness: 0.42 }),
  orangeMetal: new THREE.MeshStandardMaterial({ color: "#ff5500", metalness: 0.55, roughness: 0.38 }),
  rubber: new THREE.MeshStandardMaterial({ color: "#1b1d20", roughness: 0.85 }),
  wood: new THREE.MeshStandardMaterial({ color: "#c79a62", roughness: 0.82 }),
  board: new THREE.MeshStandardMaterial({ color: "#e9e4da", roughness: 0.92 }),
  boardEdge: new THREE.MeshStandardMaterial({ color: "#d8d1c3", roughness: 0.95 }),
  mud: new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.7 }),
  paper: new THREE.MeshStandardMaterial({ color: "#f1ebdd", roughness: 0.9 }),
  leather: new THREE.MeshStandardMaterial({ color: "#c4904c", roughness: 0.7 }),
  leatherDark: new THREE.MeshStandardMaterial({ color: "#8a5a2b", roughness: 0.75 }),
  sole: new THREE.MeshStandardMaterial({ color: "#3a2c22", roughness: 0.9 }),
  glow: new THREE.MeshBasicMaterial({ color: "#ff6a1a", toneMapped: false }),
};

type G = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };

/** Image-based lighting without any network fetch: a procedural studio room. */
export function StudioEnvironment({ intensity = 0.55 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

/** Gentle bob + spin. Frozen when `still`. */
export function Floating({ children, speed = 1, amp = 0.12, spin = 0.25, phase = 0, still = false, ...g }: G & { children: React.ReactNode; speed?: number; amp?: number; spin?: number; phase?: number; still?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const base = useMemo(() => new THREE.Vector3(...(g.position ?? [0, 0, 0])), [g.position]);
  useFrame((state) => {
    if (!ref.current || still) return;
    const t = state.clock.elapsedTime * speed + phase;
    ref.current.position.set(base.x, base.y + Math.sin(t) * amp, base.z);
    ref.current.rotation.y = (g.rotation?.[1] ?? 0) + Math.sin(t * 0.6) * spin;
    ref.current.rotation.z = (g.rotation?.[2] ?? 0) + Math.cos(t * 0.5) * spin * 0.5;
  });
  return (
    <group ref={ref} position={g.position} rotation={g.rotation} scale={g.scale}>
      {children}
    </group>
  );
}

/** Drifting orange sparks / plaster dust. */
export function Sparks({ count = 140, radius = 3.2, height = 3, color = "#ff6a1a", size = 0.05, still = false }: { count?: number; radius?: number; height?: number; color?: string; size?: number; still?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.35 + Math.random() * 0.65);
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = (Math.random() - 0.5) * height;
      positions[i * 3 + 2] = Math.sin(a) * r;
      speeds[i] = 0.15 + Math.random() * 0.5;
    }
    return { positions, speeds };
  }, [count, radius, height]);

  useFrame((_, delta) => {
    if (!ref.current || still) return;
    const attr = ref.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      let y = (arr[i * 3 + 1] ?? 0) + (speeds[i] ?? 0.3) * delta;
      if (y > height / 2) y = -height / 2;
      arr[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </points>
  );
}

function bladeShape(w: number, h: number, taper: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2 - taper, h);
  s.lineTo(-w / 2 + taper, h);
  s.closePath();
  return s;
}

/** 6" taping / putty knife with an orange handle. Blade edge at the origin, handle along +y. */
export function TapingKnife(g: G) {
  const blade = useMemo(() => new THREE.ExtrudeGeometry(bladeShape(1.5, 1.0, 0.42), { depth: 0.018, bevelEnabled: false }), []);
  return (
    <group {...g}>
      <mesh geometry={blade} material={mat.steel} position={[0, 0, -0.009]} castShadow />
      <mesh material={mat.darkSteel} position={[0, 1.05, 0]}>
        <boxGeometry args={[0.62, 0.16, 0.09]} />
      </mesh>
      <mesh material={mat.orange} position={[0, 1.6, 0]} castShadow>
        <capsuleGeometry args={[0.13, 0.85, 6, 14]} />
      </mesh>
      <mesh material={mat.rubber} position={[0, 2.12, 0]}>
        <sphereGeometry args={[0.1, 12, 10]} />
      </mesh>
    </group>
  );
}

/** Finishing trowel: flat steel plate with an orange handle above it. */
export function Trowel(g: G) {
  return (
    <group {...g}>
      <RoundedBox args={[2.2, 0.025, 0.9]} radius={0.012} smoothness={2} material={mat.steel} castShadow />
      <mesh material={mat.darkSteel} position={[0, 0.12, 0]}>
        <boxGeometry args={[1.2, 0.04, 0.1]} />
      </mesh>
      <mesh material={mat.darkSteel} position={[-0.45, 0.25, 0]}>
        <boxGeometry args={[0.06, 0.26, 0.08]} />
      </mesh>
      <mesh material={mat.orange} position={[0.05, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.11, 0.9, 6, 14]} />
      </mesh>
    </group>
  );
}

/** 12" stainless mud pan. */
export function MudPan(g: G) {
  return (
    <group {...g}>
      <mesh material={mat.steel} position={[0, -0.2, 0]}>
        <boxGeometry args={[2.4, 0.03, 0.7]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mat.steel} position={[0, 0.02, s * 0.44]} rotation={[s * 0.28, 0, 0]}>
          <boxGeometry args={[2.5, 0.46, 0.02]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`e${s}`} material={mat.steel} position={[s * 1.24, 0.02, 0]}>
          <boxGeometry args={[0.02, 0.46, 0.92]} />
        </mesh>
      ))}
      <mesh material={mat.mud} position={[0, -0.08, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.55, 16, 10]} />
      </mesh>
    </group>
  );
}

/** Roll of paper joint tape. */
export function TapeRoll(g: G) {
  const geo = useMemo(() => {
    const pts = [new THREE.Vector2(0.28, -0.26), new THREE.Vector2(0.62, -0.26), new THREE.Vector2(0.62, 0.26), new THREE.Vector2(0.28, 0.26), new THREE.Vector2(0.28, -0.26)];
    return new THREE.LatheGeometry(pts, 36);
  }, []);
  return (
    <group {...g}>
      <mesh geometry={geo} material={mat.paper} castShadow />
      <mesh material={mat.boardEdge} position={[0.62, -0.1, 0.4]} rotation={[0.3, 0.4, 0.2]}>
        <boxGeometry args={[0.02, 0.5, 0.9]} />
      </mesh>
    </group>
  );
}

/** Cordless drywall screw gun. */
export function ScrewGun(g: G) {
  return (
    <group {...g}>
      <RoundedBox args={[1.5, 0.5, 0.42]} radius={0.14} smoothness={3} material={mat.orange} position={[0, 0.6, 0]} castShadow />
      <RoundedBox args={[0.36, 0.9, 0.36]} radius={0.1} smoothness={3} material={mat.rubber} position={[0.32, 0.05, 0]} rotation={[0, 0, -0.18]} />
      <RoundedBox args={[0.7, 0.32, 0.5]} radius={0.06} smoothness={2} material={mat.rubber} position={[0.42, -0.45, 0]} />
      <mesh material={mat.darkSteel} position={[-0.95, 0.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.12, 0.16, 0.42, 16]} />
      </mesh>
      <mesh material={mat.steel} position={[-1.28, 0.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.3, 8]} />
      </mesh>
    </group>
  );
}

/** Drywall hammer / hatchet. */
export function Hammer(g: G) {
  return (
    <group {...g}>
      <mesh material={mat.wood} position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 2.4, 12]} />
      </mesh>
      <mesh material={mat.rubber} position={[0, -0.85, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.7, 12]} />
      </mesh>
      <mesh material={mat.darkSteel} position={[0.1, 1.15, 0]}>
        <boxGeometry args={[0.9, 0.26, 0.24]} />
      </mesh>
      <mesh material={mat.steel} position={[-0.42, 1.15, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.13, 0.12, 14]} />
      </mesh>
    </group>
  );
}

/** 48" drywall T-square. */
export function TSquare(g: G) {
  return (
    <group {...g}>
      <mesh material={mat.aluminum} position={[0, -1.9, 0]} castShadow>
        <boxGeometry args={[0.28, 4.2, 0.03]} />
      </mesh>
      <mesh material={mat.aluminum} position={[0, 0.2, 0]}>
        <boxGeometry args={[1.8, 0.28, 0.12]} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} material={mat.rubber} position={[0.09, -0.2 - i * 0.4, 0.017]}>
          <boxGeometry args={[0.1, 0.015, 0.002]} />
        </mesh>
      ))}
    </group>
  );
}

/** Utility knife. */
export function UtilityKnife(g: G) {
  const blade = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0.3, 0.18);
    s.lineTo(0, 0.18);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  }, []);
  return (
    <group {...g}>
      <RoundedBox args={[1.5, 0.34, 0.2]} radius={0.08} smoothness={3} material={mat.orange} castShadow />
      <RoundedBox args={[1.1, 0.12, 0.22]} radius={0.05} smoothness={2} material={mat.darkSteel} position={[0.05, 0.12, 0]} />
      <mesh geometry={blade} material={mat.steel} position={[0.74, -0.08, -0.006]} />
    </group>
  );
}

/** Leather work boot, built from rounded blocks. Toe points +x. */
export function Boot(g: G) {
  return (
    <group {...g}>
      <RoundedBox args={[2.3, 0.28, 0.95]} radius={0.12} smoothness={3} material={mat.sole} position={[0.2, 0, 0]} castShadow />
      <RoundedBox args={[2.05, 0.7, 0.86]} radius={0.3} smoothness={4} material={mat.leather} position={[0.22, 0.45, 0]} />
      <mesh material={mat.leather} position={[1.05, 0.38, 0]} scale={[0.7, 0.55, 0.85]}>
        <sphereGeometry args={[0.52, 20, 16]} />
      </mesh>
      <RoundedBox args={[0.95, 1.6, 0.9]} radius={0.3} smoothness={4} material={mat.leather} position={[-0.42, 1.25, 0]} />
      <RoundedBox args={[1.0, 0.2, 0.94]} radius={0.08} smoothness={2} material={mat.leatherDark} position={[-0.42, 2.0, 0]} />
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} material={mat.leatherDark} position={[0.02 - i * 0.04, 0.72 + i * 0.26, 0]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.06, 0.04, 0.8]} />
        </mesh>
      ))}
    </group>
  );
}

/** Drywall panel lift: tripod base on casters, mast, winch and cradle. */
export function DrywallLift(g: G) {
  return (
    <group {...g}>
      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh material={mat.orangeMetal} position={[0.85, 0.12, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]}>
            <boxGeometry args={[0.12, 1.7, 0.12]} />
          </mesh>
          <mesh material={mat.rubber} position={[1.65, 0, 0]}>
            <sphereGeometry args={[0.13, 12, 10]} />
          </mesh>
        </group>
      ))}
      <mesh material={mat.orangeMetal} position={[0, 1.9, 0]}>
        <boxGeometry args={[0.2, 3.6, 0.2]} />
      </mesh>
      <mesh material={mat.darkSteel} position={[0.2, 1.4, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.05, 8, 28]} />
      </mesh>
      <mesh material={mat.rubber} position={[0.2, 1.4, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.4, 8]} />
      </mesh>
      <mesh material={mat.orangeMetal} position={[0, 3.75, 0]}>
        <boxGeometry args={[2.8, 0.12, 0.12]} />
      </mesh>
      {[-1.1, 1.1].map((x) => (
        <mesh key={x} material={mat.orangeMetal} position={[x, 3.75, 0]}>
          <boxGeometry args={[0.1, 0.1, 2.0]} />
        </mesh>
      ))}
    </group>
  );
}

/** Sheet of gypsum board with paper edges. */
export function Sheet({ w = 4, h = 3, t = 0.16, ...g }: G & { w?: number; h?: number; t?: number }) {
  return (
    <mesh {...g} material={[mat.boardEdge, mat.boardEdge, mat.boardEdge, mat.boardEdge, mat.board, mat.board]} castShadow receiveShadow>
      <boxGeometry args={[w, h, t]} />
    </mesh>
  );
}
