"use client";

import Image from "next/image";
import { useState } from "react";
import { withBase } from "@/lib/site";

const SRC = withBase("/img/repair/patch.webp"); // made by pipeline/closeups.py

/** A mudded patch in a knockdown wall, with a magnifier that follows the pointer (or a finger dragged sideways). */
export function TextureZoom({ label, className = "" }: { label: string; className?: string }) {
  const [p, setP] = useState({ x: 77, y: 37 });
  return (
    <div
      className={`relative cursor-crosshair touch-pan-y overflow-hidden rounded-2xl border border-white/10 ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setP({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
      role="img"
      aria-label={label}
    >
      <Image src={SRC} alt="" fill unoptimized className="object-cover" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ clipPath: `circle(19% at ${p.x}% ${p.y}%)` }}>
        <div className="relative h-full w-full" style={{ transform: "scale(3)", transformOrigin: `${p.x}% ${p.y}%` }}>
          <Image src={SRC} alt="" fill unoptimized className="object-cover" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full border-2 border-safety shadow-[0_0_30px_rgba(255,85,0,0.6),inset_0_0_22px_rgba(0,0,0,0.45)]"
        style={{ left: `${p.x}%`, top: `${p.y}%`, width: "calc(38% * 0.8113)", aspectRatio: "1", transform: "translate(-50%,-50%)" }}
      />
    </div>
  );
}
