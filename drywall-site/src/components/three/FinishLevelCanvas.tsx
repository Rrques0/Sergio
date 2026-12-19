"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildSurfaceMaps, TEX_H, TEX_W, type SurfaceView } from "./finishTextures";

export type SimulatorState = {
  level: number;
  /** Light angle in degrees from the wall plane: 4 = raking sunlight, 90 = straight on. */
  lightAngle: number;
  glossy: boolean;
  view: SurfaceView;
};

function useSurfaceTextures(level: number, view: SurfaceView) {
  const textures = useMemo(() => {
    const { color, height } = buildSurfaceMaps(level, view);
    const toTexture = (img: ImageData, srgb: boolean) => {
      const canvas = document.createElement("canvas");
      canvas.width = TEX_W;
      canvas.height = TEX_H;
      canvas.getContext("2d")!.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.anisotropy = 4;
      return tex;
    };
    return { map: toTexture(color, true), bump: toTexture(height, false) };
  }, [level, view]);

  useEffect(
    () => () => {
      textures.map.dispose();
      textures.bump.dispose();
    },
    [textures],
  );
  return textures;
}

function Wall({ level, lightAngle, glossy, view }: SimulatorState) {
  const { map, bump } = useSurfaceTextures(level, view);
  const light = useRef<THREE.DirectionalLight>(null);
  const group = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (light.current) {
      const a = THREE.MathUtils.degToRad(lightAngle);
      const desired = new THREE.Vector3(-Math.cos(a) * 6, 0.9, Math.sin(a) * 6);
      light.current.position.lerp(desired, Math.min(1, delta * 6));
    }
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, -0.16 + state.pointer.x * 0.08, Math.min(1, delta * 3));
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, state.pointer.y * -0.05, Math.min(1, delta * 3));
    }
  });

  return (
    <>
      <ambientLight intensity={0.22} />
      <primitive object={target} position={[0, 0, 0]} />
      <directionalLight ref={light} position={[-6, 0.9, 0.4]} intensity={3.1} color="#fff1dc" target={target} />
      <group ref={group}>
        <mesh>
          <planeGeometry args={[3.2, 2.4]} />
          <meshPhysicalMaterial
            map={map}
            bumpMap={bump}
            bumpScale={glossy ? 3.2 : 2.6}
            roughness={glossy ? 0.16 : 0.92}
            clearcoat={glossy ? 0.7 : 0}
            clearcoatRoughness={0.12}
            sheen={0}
          />
        </mesh>
        {/* board thickness so the panel reads as a real wall section */}
        <mesh position={[0, 0, -0.035]}>
          <boxGeometry args={[3.2, 2.4, 0.06]} />
          <meshStandardMaterial color="#cfcac0" roughness={0.95} />
        </mesh>
      </group>
    </>
  );
}

export default function FinishLevelCanvas(props: SimulatorState & { active: boolean }) {
  const [dpr] = useState(() => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1.5));
  return (
    <Canvas
      dpr={dpr}
      frameloop={props.active ? "always" : "never"}
      camera={{ position: [0, 0, 3.9], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      aria-hidden="true"
    >
      <Wall level={props.level} lightAngle={props.lightAngle} glossy={props.glossy} view={props.view} />
    </Canvas>
  );
}
