"use client";

import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";
import { Boot, DrywallLift, Floating, Sheet, Sparks, TapingKnife, TSquare, UtilityKnife } from "./tools";

/** Careers hero: a crew's kit floating in a warm pool of light. */
export default function ToolsCanvas({ active, still }: SceneProps) {
  return (
    <SceneCanvas active={active} still={still} camera={{ position: [0, 0.6, 11], fov: 36 }} lookAt={[0, 0.2, 0]} env={0.35}>
      <ambientLight intensity={0.18} />
      <directionalLight position={[-4, 5, 6]} intensity={1.8} color="#fff1dc" />
      <directionalLight position={[5, 1, -3]} intensity={1.2} color="#ff6a1a" />
      <pointLight position={[0, 0, 2]} intensity={18} distance={9} color="#ff5500" />

      <Floating still={still} position={[0.6, -1.9, 0]} rotation={[0.15, -0.5, 0]} scale={0.85} speed={0.7} amp={0.08} spin={0.12}>
        <DrywallLift />
      </Floating>
      <Floating still={still} position={[-2.2, -1.5, 1.2]} rotation={[0.1, 0.6, 0]} scale={0.9} speed={0.9} phase={1.2} spin={0.15}>
        <Boot />
      </Floating>
      <Floating still={still} position={[-2.4, 2.1, 0]} rotation={[0, 0.3, 0.7]} scale={0.6} speed={1.1} phase={2.4}>
        <TapingKnife />
      </Floating>
      <Floating still={still} position={[2.9, 2.0, -0.4]} rotation={[0.2, -0.4, -0.75]} scale={0.6} speed={0.95} phase={0.6}>
        <TSquare />
      </Floating>
      <Floating still={still} position={[-0.9, 2.5, 0.8]} rotation={[0.3, 0.2, -0.5]} scale={0.8} speed={1.2} phase={3.1}>
        <UtilityKnife />
      </Floating>
      <Floating still={still} position={[2.6, -1.6, 1.0]} rotation={[0.4, -0.7, 0.3]} scale={0.38} speed={0.8} phase={4}>
        <Sheet w={3.2} h={2.2} t={0.16} />
      </Floating>
      <Sparks count={180} radius={4} height={6} size={0.09} still={still} />
    </SceneCanvas>
  );
}
