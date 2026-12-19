"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";
import { finishStackStore } from "./finishStackStore";
import { mat } from "./tools";

/**
 * GA-214 exploded wall: bare framing, then one panel per finish level (L0–L5),
 * fanned out so each surface can be compared. One small shader draws every
 * level: paper face, joint, fasteners, tape, and progressively wider coats.
 */

const PW = 2.0;
const PH = 2.7;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const fragment = /* glsl */ `
  uniform float uLevel;
  uniform float uGlow;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // Distance to the nearest fastener (rows every 1/6, columns at studs).
  float screws(vec2 uv) {
    vec2 g = vec2(abs(uv.x - 0.06), abs(uv.x - 0.94));
    float dx = min(min(g.x, g.y), abs(uv.x - 0.5) - 0.0);
    float dy = abs(fract(uv.y * 6.0) - 0.5) / 6.0;
    return length(vec2(dx * 1.35, dy));
  }
  void main() {
    vec2 uv = vUv;
    float L = uLevel;
    float grain = noise(uv * vec2(140.0, 180.0)) * 0.035 + noise(uv * 9.0) * 0.03;
    vec3 paper = vec3(0.80, 0.77, 0.71) - grain;
    vec3 mud = vec3(0.93, 0.92, 0.89) - grain * 0.5;
    vec3 col = paper;
    float j = abs(uv.x - 0.5);

    // Joint and fasteners.
    float jointLine = smoothstep(0.006, 0.0, j);
    float s = screws(uv);
    float screwDot = smoothstep(0.012, 0.008, s);

    if (L < 0.5) {
      col = mix(col, vec3(0.45, 0.42, 0.38), jointLine);
      col = mix(col, vec3(0.38, 0.38, 0.40), screwDot);
    } else if (L < 1.5) {
      // Paper tape bedded in compound, edges and fasteners still showing.
      float tape = smoothstep(0.034, 0.03, j);
      col = mix(col, vec3(0.88, 0.85, 0.79), tape);
      col -= smoothstep(0.036, 0.03, j) * smoothstep(0.026, 0.032, j) * 0.18;
      col = mix(col, vec3(0.40, 0.40, 0.42), screwDot);
    } else {
      // Coats get wider and smoother with each level.
      float width = L < 2.5 ? 0.07 : L < 3.5 ? 0.12 : 0.18;
      float band = smoothstep(width, width * 0.55, j + (noise(uv * vec2(4.0, 30.0)) - 0.5) * 0.02);
      float spot = smoothstep(width * 0.32, width * 0.18, s);
      float cover = max(band, spot);
      float rough = L < 2.5 ? 0.06 : L < 3.5 ? 0.035 : 0.015;
      vec3 coat = mud - noise(uv * vec2(60.0, 20.0)) * rough;
      col = mix(col, coat, cover);
      if (L < 2.5) col -= smoothstep(0.012, 0.0, abs(j - 0.022)) * 0.05; // tape edge telegraphs
      if (L > 4.5) col = mud * (0.985 + noise(uv * 3.0) * 0.015); // full skim coat
      else if (L > 3.5) col = mix(col, mud, 0.25);
    }
    // Soft light from the upper left.
    col *= 0.86 + (1.0 - uv.x) * 0.1 + uv.y * 0.08;
    // Orange rim when highlighted.
    float edge = 1.0 - smoothstep(0.0, 0.025, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
    col = mix(col, vec3(1.0, 0.36, 0.0), edge * uGlow);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function Panel({ level, index, e, still }: { level: number; index: number; e: React.MutableRefObject<number>; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const shader = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { uLevel: { value: level }, uGlow: { value: 0 } } }),
    [level],
  );
  const lift = useRef(0);
  const anchor = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    if (!ref.current) return;
    // Pin the DOM label under the panel.
    const label = finishStackStore.labels[level];
    if (label) {
      anchor.set(0, -PH / 2 - 0.22, 0);
      ref.current.localToWorld(anchor);
      anchor.project(state.camera);
      label.style.left = `${(anchor.x * 0.5 + 0.5) * 100}%`;
      label.style.top = `${(-anchor.y * 0.5 + 0.5) * 100}%`;
      label.style.opacity = "1";
    }
    const hovered = finishStackStore.hovered === level;
    lift.current = still ? (hovered ? 1 : 0) : THREE.MathUtils.damp(lift.current, hovered ? 1 : 0, 8, delta);
    (shader.uniforms.uGlow as { value: number }).value = lift.current;
    const k = e.current;
    const gap = 0.74 + k * 0.2;
    const bob = still ? 0 : Math.sin(state.clock.elapsedTime * 0.8 + index) * 0.03;
    ref.current.position.set(-2.0 + index * gap, bob + lift.current * 0.25, index * (0.18 + k * 0.08) + lift.current * 0.35);
  });
  return (
    <group ref={ref} rotation={[0, 0.78, 0]}>
      <mesh material={[mat.boardEdge, mat.boardEdge, mat.boardEdge, mat.boardEdge, shader, mat.boardEdge]}>
        <boxGeometry args={[PW, PH, 0.07]} />
      </mesh>
    </group>
  );
}

function Studs() {
  return (
    <group position={[-3.15, 0, -0.5]} rotation={[0, 0.78, 0]}>
      {[-0.95, -0.32, 0.32, 0.95].map((x) => (
        <mesh key={x} material={mat.wood} position={[x, 0, 0]}>
          <boxGeometry args={[0.09, PH, 0.22]} />
        </mesh>
      ))}
      {[PH / 2 + 0.045, -PH / 2 - 0.045].map((y) => (
        <mesh key={y} material={mat.wood} position={[0, y, 0]}>
          <boxGeometry args={[2.0, 0.09, 0.22]} />
        </mesh>
      ))}
    </group>
  );
}

function Stack({ progress, still }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const e = useRef(0);
  useFrame((state, delta) => {
    const target = THREE.MathUtils.clamp(progress.current, 0, 1);
    e.current = still ? target : THREE.MathUtils.damp(e.current, target, 4, delta);
    if (root.current) {
      root.current.rotation.y = state.pointer.x * 0.08;
      root.current.rotation.x = -state.pointer.y * 0.04;
    }
  });
  return (
    <group ref={root} position={[0, 0.1, 0]}>
      <Studs />
      {[0, 1, 2, 3, 4, 5].map((l) => (
        <Panel key={l} level={l} index={l} e={e} still={still} />
      ))}
    </group>
  );
}

export default function FinishStackCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [1.2, 1.1, 8.4], fov: 34 }} lookAt={[0.2, -0.1, 0]} env={0.5}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-3, 4, 6]} intensity={1.4} color="#fff4e6" />
      <pointLight position={[2, -2, 3]} intensity={5} distance={10} color="#ff7a2a" />
      <Stack {...props} />
    </SceneCanvas>
  );
}
