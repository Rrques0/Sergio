"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Scroll-exploding wall assembly:
 *   framing studs → gypsum board → paper tape → joint compound → finished surface
 * `progress` (0 → 1) is written by GSAP ScrollTrigger into a ref, so scrolling never re-renders React.
 * The finished surface runs a GLSL "liquid plaster" ripple that follows the pointer.
 */

const plasterVertex = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uStrength;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    float d = distance(uv, uPointer);
    float wave = sin(d * 38.0 - uTime * 7.0) * exp(-d * 7.5) * uStrength;
    // Constant slow "settling mud" undulation.
    float settle = sin(uv.x * 9.0 + uTime * 0.6) * sin(uv.y * 7.0 - uTime * 0.45) * 0.006;
    vec3 p = position;
    p.z += wave * 0.055 + settle;
    vWave = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const plasterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uAccent;
  varying vec2 vUv;
  varying float vWave;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    // Trowel-swept plaster grain.
    float grain = noise(vUv * vec2(90.0, 60.0)) * 0.05 + noise(vUv * 14.0 + uTime * 0.02) * 0.06;
    float sweep = smoothstep(0.0, 1.0, sin((vUv.x + vUv.y * 0.35) * 18.0) * 0.5 + 0.5) * 0.035;
    // Raking light from the upper left.
    float light = 0.82 + (1.0 - vUv.x) * 0.12 + vUv.y * 0.08;
    vec3 col = uColor * (light - grain - sweep);
    // Wet sheen on the ripple crest, warmed with safety orange.
    float crest = smoothstep(0.15, 0.9, vWave);
    col += vec3(0.18) * crest;
    col = mix(col, uAccent, smoothstep(0.55, 1.0, abs(vWave)) * 0.35);
    // Soft vignette at the panel edge.
    float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(0.0, 0.04, vUv.y) * smoothstep(0.0, 0.04, 1.0 - vUv.x) * smoothstep(0.0, 0.04, 1.0 - vUv.y);
    gl_FragColor = vec4(col * (0.9 + edge * 0.1), 1.0);
  }
`;

const W = 2.6;
const H = 2.2;

type Props = { progress: MutableRefObject<number>; active: boolean };

function Studs() {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c79a62", roughness: 0.85 }), []);
  const xs = [-1.22, -0.61, 0, 0.61, 1.22];
  return (
    <group>
      {xs.map((x) => (
        <mesh key={x} position={[x, 0, 0]} material={wood} castShadow>
          <boxGeometry args={[0.09, H, 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, H / 2 + 0.045, 0]} material={wood}>
        <boxGeometry args={[W + 0.1, 0.09, 0.18]} />
      </mesh>
      <mesh position={[0, -H / 2 - 0.045, 0]} material={wood}>
        <boxGeometry args={[W + 0.1, 0.09, 0.18]} />
      </mesh>
    </group>
  );
}

function Board() {
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9d5cc", roughness: 0.95 }), []);
  const screw = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5d6166", metalness: 0.6, roughness: 0.4 }), []);
  const screws: [number, number][] = [];
  for (const x of [-1.22, -0.61, 0.61, 1.22]) for (const y of [-0.9, -0.3, 0.3, 0.9]) screws.push([x, y]);
  return (
    <group>
      {/* Two sheets with a seam at x = 0 */}
      <mesh position={[-W / 4 - 0.004, 0, 0]} material={paper}>
        <boxGeometry args={[W / 2 - 0.008, H, 0.05]} />
      </mesh>
      <mesh position={[W / 4 + 0.004, 0, 0]} material={paper}>
        <boxGeometry args={[W / 2 - 0.008, H, 0.05]} />
      </mesh>
      {screws.map(([x, y]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.027]} rotation={[Math.PI / 2, 0, 0]} material={screw}>
          <cylinderGeometry args={[0.025, 0.025, 0.006, 12]} />
        </mesh>
      ))}
    </group>
  );
}

function Tape() {
  const tape = useMemo(() => new THREE.MeshStandardMaterial({ color: "#efe4cf", roughness: 0.9 }), []);
  return (
    <group>
      <mesh material={tape}>
        <boxGeometry args={[0.1, H, 0.006]} />
      </mesh>
      <mesh position={[0, 0.35, 0]} material={tape}>
        <boxGeometry args={[W, 0.1, 0.006]} />
      </mesh>
    </group>
  );
}

function Compound() {
  const mud = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.75, transparent: true, opacity: 0.92 }), []);
  const dots: [number, number][] = [];
  for (const x of [-1.22, -0.61, 0.61, 1.22]) for (const y of [-0.9, -0.3, 0.9]) dots.push([x, y]);
  return (
    <group>
      <mesh material={mud}>
        <boxGeometry args={[0.38, H, 0.01]} />
      </mesh>
      <mesh position={[0, 0.35, 0]} material={mud}>
        <boxGeometry args={[W, 0.32, 0.01]} />
      </mesh>
      {dots.map(([x, y]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0]} material={mud}>
          <cylinderGeometry args={[0.09, 0.09, 0.01, 24]} />
        </mesh>
      ))}
    </group>
  );
}

function FinishedSurface({ active }: { active: boolean }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: plasterVertex,
        fragmentShader: plasterFragment,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: new THREE.Vector2(0.5, 0.5) },
          uStrength: { value: 0.6 },
          uColor: { value: new THREE.Color("#fbf9f6") },
          uAccent: { value: new THREE.Color("#ff5500") },
        },
      }),
    [],
  );
  const target = useRef(new THREE.Vector2(0.5, 0.5));
  const strength = useRef(0.6);

  useFrame((state, delta) => {
    if (!active) return;
    const u = material.uniforms;
    u.uTime!.value = state.clock.elapsedTime;
    (u.uPointer!.value as THREE.Vector2).lerp(target.current, Math.min(1, delta * 6));
    strength.current = Math.max(0.12, strength.current - delta * 0.55);
    u.uStrength!.value = THREE.MathUtils.lerp(u.uStrength!.value as number, strength.current, Math.min(1, delta * 8));
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!e.uv) return;
    target.current.copy(e.uv);
    strength.current = 1;
  };

  return (
    <mesh material={material} onPointerMove={onMove} onPointerDown={onMove}>
      <planeGeometry args={[W, H, 128, 110]} />
    </mesh>
  );
}

/** Each layer's place in the stack (−2 … +2). Layers fan out diagonally so every one stays visible. */
const LAYERS = [
  { key: "studs", slot: -2 },
  { key: "board", slot: -1 },
  { key: "tape", slot: 0 },
  { key: "mud", slot: 1 },
  { key: "finish", slot: 2 },
] as const;

function Assembly({ progress, active }: Props) {
  const root = useRef<THREE.Group>(null);
  const layers = useRef<(THREE.Group | null)[]>([]);
  const pointer = useRef(new THREE.Vector2());

  useFrame((state, delta) => {
    if (!active || !root.current) return;
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    // Ease the explode so layers separate quickly and settle.
    const e = 1 - Math.pow(1 - p, 3);
    const t = state.clock.elapsedTime;
    pointer.current.lerp(state.pointer, Math.min(1, delta * 3));

    root.current.rotation.y = -0.78 + e * 0.22 + pointer.current.x * 0.12;
    root.current.rotation.x = 0.12 - e * 0.04 - pointer.current.y * 0.06;
    root.current.position.y = Math.sin(t * 0.7) * 0.03;

    LAYERS.forEach((layer, i) => {
      const g = layers.current[i];
      if (!g) return;
      // Resting: a loose exploded stack. Scrolling pushes it fully apart.
      // Slide each layer sideways (local −x) as well as apart, so the panel in front
      // never hides the ones behind it at this camera angle.
      const gap = 0.5 + e * 0.3 + Math.sin(t * 0.9 + i) * 0.015;
      g.position.z = layer.slot * gap;
      g.position.x = layer.slot * -(0.42 + e * 0.14);
      g.position.y = layer.slot * (0.05 - 0.09 * e);
    });
  });

  const content = [<Studs key="s" />, <Board key="b" />, <Tape key="t" />, <Compound key="c" />, <FinishedSurface key="f" active={active} />];

  return (
    <group ref={root} scale={0.82}>
      {LAYERS.map((layer, i) => (
        <group
          key={layer.key}
          ref={(g) => {
            layers.current[i] = g;
          }}
        >
          {content[i]}
        </group>
      ))}
    </group>
  );
}

export default function HeroWallCanvas({ progress, active }: Props) {
  const [dpr] = useState(() => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1.5));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 30);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0.2, 0.35, 7.8], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 0.9s ease" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#fff6ea", "#22262a", 0.6]} />
      <directionalLight position={[-4, 3.5, 5]} intensity={1.6} color="#fff3e3" />
      <pointLight position={[3, -1.5, 2.5]} intensity={6} distance={9} color="#ff5500" />
      <Assembly progress={progress} active={active} />
    </Canvas>
  );
}
