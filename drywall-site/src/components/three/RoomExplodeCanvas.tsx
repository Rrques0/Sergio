"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneProps } from "./LazyScene";
import { SceneCanvas } from "./SceneCanvas";
import { Floating, Hammer, MudPan, ScrewGun, Sheet, Sparks, TapeRoll, TapingKnife, Trowel, mat } from "./tools";

/**
 * Home hero: a framed room in cutaway. Each wall is studs + two board skins;
 * scrolling pushes the walls outward and peels the skins off the framing,
 * while drywall tools orbit the build.
 */

type Opening = { x: number; y: number; w: number; h: number };
const H = 2.6;
const T = 0.14; // stud depth
const SKIN = 0.04;

/** Board skin as boxes around an optional opening. */
function Skin({ length, opening, z }: { length: number; opening?: Opening; z: number }) {
  if (!opening) {
    return (
      <mesh material={mat.board} position={[0, H / 2, z]}>
        <boxGeometry args={[length, H, SKIN]} />
      </mesh>
    );
  }
  const { x, y, w, h } = opening;
  const left = x - w / 2 + length / 2;
  const right = length / 2 - (x + w / 2);
  return (
    <group position={[0, 0, z]}>
      <mesh material={mat.board} position={[-length / 2 + left / 2, H / 2, 0]}>
        <boxGeometry args={[left, H, SKIN]} />
      </mesh>
      <mesh material={mat.board} position={[length / 2 - right / 2, H / 2, 0]}>
        <boxGeometry args={[right, H, SKIN]} />
      </mesh>
      <mesh material={mat.board} position={[x, y / 2, 0]}>
        <boxGeometry args={[w, y, SKIN]} />
      </mesh>
      <mesh material={mat.board} position={[x, (y + h + H) / 2, 0]}>
        <boxGeometry args={[w, H - y - h, SKIN]} />
      </mesh>
    </group>
  );
}

function Studs({ length, opening }: { length: number; opening?: Opening }) {
  const n = Math.round(length / 0.42);
  const xs = Array.from({ length: n + 1 }, (_, i) => -length / 2 + (i * length) / n);
  return (
    <group>
      {xs
        .filter((x) => !opening || Math.abs(x - opening.x) > opening.w / 2 + 0.04)
        .map((x) => (
          <mesh key={x} material={mat.wood} position={[x, H / 2, 0]}>
            <boxGeometry args={[0.06, H, T]} />
          </mesh>
        ))}
      <mesh material={mat.wood} position={[0, H - 0.03, 0]}>
        <boxGeometry args={[length, 0.06, T]} />
      </mesh>
      <mesh material={mat.wood} position={[0, 0.03, 0]}>
        <boxGeometry args={[length, 0.06, T]} />
      </mesh>
      {opening && (
        <>
          <mesh material={mat.wood} position={[opening.x, opening.y + opening.h + 0.06, 0]}>
            <boxGeometry args={[opening.w + 0.12, 0.12, T]} />
          </mesh>
          {opening.y > 0.05 && (
            <mesh material={mat.wood} position={[opening.x, opening.y - 0.03, 0]}>
              <boxGeometry args={[opening.w + 0.12, 0.06, T]} />
            </mesh>
          )}
          {[-1, 1].map((s) => (
            <mesh key={s} material={mat.wood} position={[opening.x + s * (opening.w / 2 + 0.03), H / 2, 0]}>
              <boxGeometry args={[0.06, H, T]} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

type WallDef = { length: number; opening?: Opening; pos: [number, number, number]; rotY: number; out: [number, number]; innerOnly?: boolean };

const WALLS: WallDef[] = [
  // Back wall with a window.
  { length: 4.6, opening: { x: 0.6, y: 0.9, w: 1.1, h: 1.0 }, pos: [0, 0, -2.3], rotY: 0, out: [0, -1] },
  // Left wall with a door.
  { length: 4.6, opening: { x: 0.9, y: 0, w: 0.9, h: 2.05 }, pos: [-2.3, 0, 0], rotY: Math.PI / 2, out: [-1, 0] },
  // Interior partition, half sheeted.
  { length: 2.2, pos: [0.4, 0, -1.2], rotY: Math.PI / 2, out: [1, 0], innerOnly: true },
];

function Wall({ def, index, e }: { def: WallDef; index: number; e: React.MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = e.current;
    if (group.current) {
      group.current.position.set(def.pos[0] + def.out[0] * k * 1.1, def.pos[1] + k * (0.25 + index * 0.12), def.pos[2] + def.out[1] * k * 1.1);
      group.current.rotation.set(0, def.rotY, 0);
    }
    if (inner.current) inner.current.position.z = T / 2 + SKIN / 2 + k * 0.55;
    if (outer.current) outer.current.position.z = -(T / 2 + SKIN / 2) - k * 0.55;
  });
  return (
    <group ref={group}>
      <Studs length={def.length} opening={def.opening} />
      <group ref={inner}>
        <Skin length={def.length} opening={def.opening} z={0} />
      </group>
      {!def.innerOnly && (
        <group ref={outer}>
          <Skin length={def.length} opening={def.opening} z={0} />
        </group>
      )}
    </group>
  );
}

function Room({ progress, still }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const e = useRef(0.32);
  const pointer = useRef(new THREE.Vector2());
  const boards = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    // Rest: slightly apart. Scroll: fully exploded.
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const target = 0.32 + (1 - Math.pow(1 - p, 2)) * 0.68;
    e.current = still ? target : THREE.MathUtils.damp(e.current, target, 4, delta);
    if (!root.current) return;
    pointer.current.lerp(state.pointer, Math.min(1, delta * 2.5));
    root.current.rotation.y = -0.1 + pointer.current.x * 0.12 + (still ? 0 : Math.sin(state.clock.elapsedTime * 0.25) * 0.04);
    root.current.rotation.x = -pointer.current.y * 0.04;
    if (boards.current) boards.current.position.y = 0.12 + e.current * 0.5;
  });

  return (
    <group ref={root}>
      {/* Subfloor */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.16, 4.8]} />
        <meshStandardMaterial color="#8d6a45" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[5.0, 0.1, 5.0]} />
        <meshStandardMaterial color="#2a2e33" roughness={0.9} />
      </mesh>
      {WALLS.map((w, i) => (
        <Wall key={i} def={w} index={i} e={e} />
      ))}
      {/* Stack of fresh sheets on the floor */}
      <group ref={boards} position={[1.2, 0.12, 1.0]} rotation={[0, -0.4, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} material={[mat.boardEdge, mat.boardEdge, mat.board, mat.boardEdge, mat.boardEdge, mat.boardEdge]} position={[0, i * 0.07, 0]}>
            <boxGeometry args={[2.0, 0.05, 1.0]} />
          </mesh>
        ))}
      </group>
      {/* Tub / vanity block in the corner */}
      <mesh material={mat.mud} position={[-1.4, 0.35, -1.6]}>
        <boxGeometry args={[1.4, 0.7, 0.8]} />
      </mesh>

      {/* Orbiting tools */}
      <Floating position={[2.6, 2.4, 1.2]} rotation={[0.3, -0.6, -0.7]} scale={0.7} phase={0} still={still}>
        <TapingKnife />
      </Floating>
      <Floating position={[-3.0, 2.9, 1.6]} rotation={[0.5, 0.4, 0.3]} scale={0.66} phase={1.3} still={still}>
        <Trowel />
      </Floating>
      <Floating position={[-1.4, 3.7, -2.4]} rotation={[0.9, 0, 0.4]} scale={0.75} phase={2.1} still={still}>
        <TapeRoll />
      </Floating>
      <Floating position={[2.6, 0.5, 3.0]} rotation={[0, -0.8, 0.2]} scale={0.66} phase={0.7} still={still}>
        <ScrewGun />
      </Floating>
      <Floating position={[-2.6, 0.6, 3.0]} rotation={[0.2, 0.5, -1.0]} scale={0.62} phase={1.9} still={still}>
        <Hammer />
      </Floating>
      <Floating position={[1.9, 3.8, -2.4]} rotation={[0.4, 0.5, 0.1]} scale={0.6} phase={2.7} still={still}>
        <MudPan />
      </Floating>
      <Floating position={[3.4, 2.4, -1.2]} rotation={[0.1, -1.2, 1.3]} scale={0.55} phase={3.4} still={still}>
        <TapingKnife />
      </Floating>
      <Floating position={[0.2, 4.1, 0.6]} rotation={[1.2, 0.3, 0.2]} scale={0.6} phase={4.1} still={still}>
        <Sheet w={2.2} h={1.4} t={0.1} />
      </Floating>

      <Sparks count={260} radius={3.8} height={5} size={0.11} still={still} />
    </group>
  );
}

export default function RoomExplodeCanvas(props: SceneProps) {
  return (
    <SceneCanvas active={props.active} still={props.still} camera={{ position: [7.6, 5.6, 7.8], fov: 36 }} lookAt={[0, 1.2, 0]} env={0.3}>
      <ambientLight intensity={0.12} />
      <directionalLight position={[-5, 7, 4]} intensity={1.15} color="#ffe9d2" />
      <directionalLight position={[6, 2, -4]} intensity={1.4} color="#ff6a1a" />
      <pointLight position={[0.2, 1.4, 0.6]} intensity={16} distance={6} color="#ff5500" />
      <pointLight position={[3.5, 1.5, 3.5]} intensity={14} distance={9} color="#ff7a2a" />
      <Room {...props} />
    </SceneCanvas>
  );
}
