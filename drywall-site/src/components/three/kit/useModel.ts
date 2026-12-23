import { useLoader } from "@react-three/fiber";
import type * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { withBase } from "@/lib/site";

const setup = (l: GLTFLoader) => {
  l.setMeshoptDecoder(MeshoptDecoder);
};

export const modelUrl = (name: string) => withBase(`/3d/${name}.glb`);

/** Loads one of the models in /public/3d. Suspends until it is ready. */
export function useModel(name: string): THREE.Group {
  return useLoader(GLTFLoader, modelUrl(name), setup).scene as unknown as THREE.Group;
}

export const preloadModel = (name: string) => useLoader.preload(GLTFLoader, modelUrl(name), setup);
