"use client";

import { useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { StudioEnvironment } from "./tools";

type Props = {
  active: boolean;
  still: boolean;
  camera: { position: [number, number, number]; fov?: number };
  lookAt?: [number, number, number];
  env?: number;
  children: ReactNode;
};

/** Common canvas setup: DPR capped at 1.5, paused off-screen, filmic tone mapping, studio IBL. */
export function SceneCanvas({ active, still, camera, lookAt = [0, 0, 0], env = 0.55, children }: Props) {
  const [dpr] = useState(() => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1.5));
  return (
    <Canvas
      dpr={dpr}
      frameloop={!active ? "never" : still ? "demand" : "always"}
      camera={{ position: camera.position, fov: camera.fov ?? 32, near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl, camera: cam }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        cam.lookAt(...lookAt);
      }}
      aria-hidden="true"
    >
      <StudioEnvironment intensity={env} />
      {children}
    </Canvas>
  );
}
