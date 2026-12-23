import * as THREE from "three";
import { withBase } from "@/lib/site";
import defs from "./materials.json";

/** Paint, wear and finish for every modeled part. Numbers live in materials.json, shared with the Blender pipeline. */

export type MaterialDef = {
  color?: string;
  map?: string;
  normalMap?: string;
  normalScale?: number;
  /** Trowel-edge picture for coats of mud, primer and paint (third set of texture coordinates). */
  alphaMap?: string;
  roughnessMap?: string;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
};

const DEFS = defs as unknown as Record<string, MaterialDef>;
export type Quality = "phone" | "desktop";
const LIFT: Record<string, number> = { "mud-1": 1, "mud-2": 2, "mud-3": 3, mudspot: 2, skim: 4, primer: 5, paint: 6 };

/** Phones and low-memory machines get half-size textures, smaller shadows and no post effects. */
export function detectQuality(): Quality {
  if (typeof window === "undefined") return "phone";
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700 || window.matchMedia("(pointer: coarse)").matches;
  return small || mem <= 4 ? "phone" : "desktop";
}

const textures = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

export function kitTexture(name: string, srgb: boolean, quality: Quality): THREE.Texture {
  const key = `${quality}:${name}`;
  let t = textures.get(key);
  if (!t) {
    t = loader.load(withBase(`/3d/tex/${quality === "phone" ? "s/" : ""}${name}.webp`));
    t.flipY = false; // models are glTF
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = quality === "phone" ? 4 : 8;
    textures.set(key, t);
  }
  return t;
}

export class Kit {
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  private hot = new Map<THREE.Material, THREE.MeshStandardMaterial>();

  constructor(public quality: Quality) {}

  /** "mud-1" is shared; "mud-1@R" is a private copy, so its edge can move on its own. */
  get(name: string): THREE.MeshStandardMaterial {
    const hit = this.cache.get(name);
    if (hit) return hit;
    const [base = name, own] = name.split("@");
    const d = DEFS[base] ?? {};
    const coat = d.clearcoat ?? 0;
    const m = coat > 0 && this.quality === "desktop" ? new THREE.MeshPhysicalMaterial({ clearcoat: coat, clearcoatRoughness: 0.2 }) : new THREE.MeshStandardMaterial();
    m.name = name;
    m.color.set(d.color ?? "#ffffff");
    m.roughness = d.roughness ?? 0.7;
    m.metalness = d.metalness ?? 0;
    if (d.map) m.map = kitTexture(d.map, true, this.quality);
    if (d.normalMap) {
      m.normalMap = kitTexture(d.normalMap, false, this.quality);
      const s = d.normalScale ?? 1;
      m.normalScale.set(s, -s); // glTF UVs without stored tangents
    }
    if (d.roughnessMap) m.roughnessMap = kitTexture(d.roughnessMap, false, this.quality);
    if (d.emissive) {
      m.emissive.set(d.emissive);
      m.emissiveIntensity = d.emissiveIntensity ?? 1;
    }
    if (d.opacity !== undefined && d.opacity < 1) {
      m.transparent = true;
      m.opacity = d.opacity;
      m.depthWrite = false;
    }
    if (d.alphaMap) {
      const shared = kitTexture(d.alphaMap, false, this.quality);
      const t = own ? shared.clone() : shared;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.channel = 2;
      m.alphaMap = t;
      m.transparent = true;
      m.alphaTest = 0.012;
    }
    // finish layers sit a few hundredths of an inch apart: nudge them forward so they never flicker on coarse depth buffers
    const lift = LIFT[base];
    if (lift) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -lift;
      m.polygonOffsetUnits = -lift * 2;
    }
    this.cache.set(name, m);
    return m;
  }

  /** The highlighted version of a material, for hover and selection. */
  lit(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    let h = this.hot.get(m);
    if (!h) {
      h = m.clone();
      h.emissive.set("#ff5500");
      h.emissiveIntensity = 0.2;
      h.emissiveMap = null;
      h.lightMapIntensity = h.aoMapIntensity = 0;
      this.hot.set(m, h);
    }
    return h;
  }

  /** Swaps the plain exported materials for the real ones. */
  dress(root: THREE.Object3D, shadows = true) {
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = (mesh.userData.mat as string | undefined) ?? (mesh.material as THREE.Material).name;
      mesh.userData.mat = name;
      mesh.material = this.get(name);
      mesh.castShadow = shadows && name !== "glass" && name !== "led";
      mesh.receiveShadow = shadows;
    });
    return root;
  }

  /** Adds the baked bounce light and soft shade (made by pipeline/bake.py) to every material in the kit. */
  bake() {
    const load = (name: string, srgb: boolean) => {
      const t = kitTexture(name, srgb, this.quality);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.channel = 1;
      return t;
    };
    const lamp = load("bake_lamp", true);
    const shade = load("bake_ao", false);
    this.cache.forEach((m) => {
      m.lightMap = lamp;
      m.aoMap = shade;
      m.lightMapIntensity = 0;
    });
  }

  bakePower(lamp: number, shade: number) {
    this.cache.forEach((m) => {
      m.lightMapIntensity = lamp;
      m.aoMapIntensity = shade;
    });
  }

  /** Gives every material its own reflections, so shiny parts can be lit separately from the room. */
  reflect(env: THREE.Texture, power: number) {
    this.cache.forEach((m) => {
      if (m.envMap !== env) {
        m.envMap = env;
        m.needsUpdate = true;
      }
      m.envMapIntensity = power * (m.metalness > 0.5 ? 1 : 0.42);
    });
  }

  dispose() {
    this.cache.forEach((m) => m.dispose());
    this.hot.forEach((m) => m.dispose());
  }
}
