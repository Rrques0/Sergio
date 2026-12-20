"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";
import { TapingKnife } from "./tools";

/**
 * Drywall-repair hero: a taping knife drags a band of liquid joint compound
 * across a taped seam. The mud is a shader mask (ragged edges, drips, wet
 * sheen) revealed behind the knife, so nothing but the wall plane is drawn.
 */

const W = 12;
const H = 6;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  // Centre line of the mud band, in uv.
  float bandY(float x) { return 0.5 + 0.07 * sin(x * 5.0 + 0.6) + 0.03 * sin(x * 13.0); }
`;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const wallFragment = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float g = fbm(vUv * vec2(120.0, 60.0)) * 0.05 + fbm(vUv * 12.0) * 0.06;
    vec3 col = vec3(0.80, 0.78, 0.74) - g;
    // Vertical taped seam, a touch lighter, with feathered edges.
    float seam = smoothstep(0.03, 0.0, abs(vUv.x - 0.6));
    col = mix(col, vec3(0.90, 0.89, 0.86), seam * 0.85);
    // Soft window light from the left.
    col *= 0.72 + smoothstep(0.9, 0.2, vUv.x) * 0.3;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const mudFragment = /* glsl */ `
  uniform float uReveal;
  uniform float uFade;
  varying vec2 vUv;
  ${NOISE}

  float mudMask(vec2 uv) {
    float y = bandY(uv.x);
    float half_ = 0.13 + (fbm(vec2(uv.x * 5.0, 1.3)) - 0.5) * 0.05;
    // Top edge is wavy where the knife lifted; bottom edge sags a little.
    float side = uv.y > y ? 1.0 : 0.0;
    float ragged = (fbm(uv * vec2(18.0, 6.0)) - 0.5) * mix(0.03, 0.02, side);
    float band = smoothstep(half_ + 0.01, half_ - 0.006, abs(uv.y - y) + ragged);
    // Rounded start of the stroke.
    band *= smoothstep(0.14, 0.21, uv.x + (fbm(uv * 7.0) - 0.5) * 0.05);
    // Drips hanging off the bottom edge.
    float drips = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float dx = 0.27 + fi * 0.13 + 0.03 * sin(fi * 7.1);
      float len = 0.05 + 0.08 * fract(sin(fi * 12.9) * 43758.5);
      float top = bandY(dx) - 0.11;
      float t = clamp((top - uv.y) / len, 0.0, 1.0);
      float w = mix(0.02, 0.007, t);
      float inDrip = step(uv.y, top) * step(top - len, uv.y) * smoothstep(w, w * 0.3, abs(uv.x - dx));
      float bead = 0.0;
      drips = max(drips, max(inDrip, bead) * step(dx, uReveal - 0.04));
    }
    return max(band, drips);
  }

  void main() {
    float m = mudMask(vUv);
    // Only behind the knife.
    m *= smoothstep(uReveal + 0.004, uReveal - 0.01, vUv.x);
    if (m < 0.01) discard;
    // Height field → fake normal for a wet, trowel-swept look.
    float h = m * (0.6 + 0.4 * fbm(vUv * vec2(40.0, 14.0)));
    vec2 e = vec2(0.002, 0.0);
    float hx = mudMask(vUv + e.xy) * (0.6 + 0.4 * fbm((vUv + e.xy) * vec2(40.0, 14.0))) - h;
    float hy = mudMask(vUv + e.yx) * (0.6 + 0.4 * fbm((vUv + e.yx) * vec2(40.0, 14.0))) - h;
    vec3 n = normalize(vec3(-hx * 6.0, -hy * 6.0, 1.0));
    vec3 l = normalize(vec3(-0.6, 0.5, 0.65));
    float diff = clamp(dot(n, l), 0.0, 1.0);
    float spec = pow(clamp(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 28.0);
    vec3 col = vec3(0.97, 0.95, 0.91) * (0.66 + diff * 0.42) + spec * 0.55;
    gl_FragColor = vec4(col, m * uFade);
  }
`;

function bandY(x: number) {
  return 0.5 + 0.07 * Math.sin(x * 5.0 + 0.6) + 0.03 * Math.sin(x * 13.0);
}

const glove = new THREE.MeshStandardMaterial({ color: "#4a4e55", roughness: 0.88 });
const gloveCuff = new THREE.MeshStandardMaterial({ color: "#ff5a0a", roughness: 0.6 });
const sleeve = new THREE.MeshStandardMaterial({ color: "#1f2226", roughness: 0.95 });

/** A gloved work hand in a fist around the knife handle (knife-local frame: handle runs along +y from 1.05 to 2.15). */
function GlovedGrip() {
  return (
    <group>
      {/* back of the hand / palm behind the handle */}
      <RoundedBox args={[0.5, 0.86, 0.34]} radius={0.15} smoothness={4} material={glove} position={[0.0, 1.66, -0.2]} />
      {/* four fingers curled tight around the front of the handle */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 1.36 + i * 0.185, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={glove} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2 - i * 0.008, 0.102 - i * 0.006, 12, 28, 4.1]} />
          </mesh>
        </group>
      ))}
      {/* thumb pressed along the top of the handle */}
      <mesh material={glove} position={[0.21, 1.42, 0.06]} rotation={[0.1, 0, -0.12]}>
        <capsuleGeometry args={[0.095, 0.42, 8, 14]} />
      </mesh>
      {/* wrist cuff with a thin orange band, forearm running off-frame */}
      <mesh material={glove} position={[0.0, 2.25, -0.2]} rotation={[0.18, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.28, 0.4, 24]} />
      </mesh>
      <mesh material={gloveCuff} position={[0.0, 2.3, -0.21]} rotation={[0.18 + Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.292, 0.016, 8, 32]} />
      </mesh>
      <mesh material={sleeve} position={[0.0, 3.1, -0.36]} rotation={[0.18, 0, 0]}>
        <cylinderGeometry args={[0.34, 0.3, 1.4, 24]} />
      </mesh>
    </group>
  );
}

function Scene({ still, progress }: SceneProps) {
  const mud = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: mudFragment,
        uniforms: { uReveal: { value: still ? 0.64 : 0.2 }, uFade: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    [still],
  );
  const wall = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: wallFragment }), []);
  const knife = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const t0 = useRef(0);

  useFrame((state, delta) => {
    const uniforms = mud.uniforms as { uReveal: { value: number }; uFade: { value: number } };
    let reveal = 0.64;
    let fade = 1;
    if (!still) {
      t0.current += delta;
      const cycle = 6.5;
      const t = t0.current % cycle;
      reveal = 0.2 + THREE.MathUtils.smoothstep(t, 0.3, 4.2) * 0.46;
      fade = t > 5.6 ? 1 - (t - 5.6) / 0.9 : 1;
    }
    uniforms.uReveal.value = reveal;
    uniforms.uFade.value = fade;
    if (knife.current) {
      const x = (reveal - 0.5) * W;
      const y = (bandY(reveal) - 0.5) * H;
      knife.current.position.set(x - 0.05, y, 0.06);
      knife.current.rotation.set(0, -0.75, -1.85 + (still ? 0 : Math.sin(state.clock.elapsedTime * 3) * 0.03));
      knife.current.visible = fade > 0.6;
    }
    if (root.current) {
      root.current.rotation.y = -0.12 + state.pointer.x * 0.05 + progress.current * 0.05;
      root.current.rotation.x = -state.pointer.y * 0.03;
    }
  });

  return (
    <group ref={root}>
      <mesh material={wall} position={[0, 0, -0.01]}>
        <planeGeometry args={[W * 2, H * 2]} />
      </mesh>
      <mesh material={mud} position={[0, 0, 0.01]}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <group ref={knife} scale={1.05}>
        <TapingKnife />
        <GlovedGrip />
      </group>
    </group>
  );
}

export default function MuddingCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [0, 0, 7.2], fov: 42 }} env={0.6}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-4, 3, 6]} intensity={1.6} color="#fff4e6" />
      <pointLight position={[3, -2, 3]} intensity={6} distance={10} color="#ff7a2a" />
      <Scene {...props} />
    </SceneCanvas>
  );
}
