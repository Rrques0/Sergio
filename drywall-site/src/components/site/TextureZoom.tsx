"use client";

import { useState } from "react";
import type { WallScene } from "@/config/company";
import { WallIllustration } from "./WallIllustration";

/** Texture swatch with a magnifier lens that follows the pointer (or sits centred on touch). */
export function TextureZoom({ scene, label, className = "" }: { scene: WallScene; label: string; className?: string }) {
  const [p, setP] = useState({ x: 50, y: 50 });
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setP({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
      role="img"
      aria-label={label}
    >
      <WallIllustration scene={scene} className="h-full w-full" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-[clip-path] duration-75"
        style={{ clipPath: `circle(18% at ${p.x}% ${p.y}%)` }}
      >
        <div className="h-full w-full" style={{ transform: "scale(2.6)", transformOrigin: `${p.x}% ${p.y}%` }}>
          <WallIllustration scene={scene} className="h-full w-full" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[36%] rounded-full border-2 border-safety shadow-[0_0_30px_rgba(255,85,0,0.6)]"
        style={{ left: `${p.x}%`, top: `${p.y}%`, aspectRatio: "1", transform: "translate(-50%,-50%)" }}
      />
    </div>
  );
}
