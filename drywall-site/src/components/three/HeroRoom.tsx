"use client";

import dynamic from "next/dynamic";
import { LazyScene } from "./LazyScene";

const RoomExplodeCanvas = dynamic(() => import("./RoomExplodeCanvas"), { ssr: false, loading: () => null });

/** Static isometric room shown before WebGL loads (and instead of it without WebGL). */
function RoomFallback() {
  return (
    <svg viewBox="0 0 400 340" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="rf-glow" cx="50%" cy="60%" r="55%">
          <stop offset="0" stopColor="#ff5500" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="340" fill="url(#rf-glow)" />
      {/* floor */}
      <polygon points="200,300 350,215 200,130 50,215" fill="#b98c58" />
      <polygon points="50,215 200,300 200,312 50,227" fill="#7d5d39" />
      <polygon points="350,215 200,300 200,312 350,227" fill="#5f4529" />
      {/* back-left wall */}
      <polygon points="50,215 200,130 200,40 50,125" fill="#e7e1d6" />
      <polygon points="95,160 135,137 135,100 95,123" fill="#2a2e33" />
      {/* back-right wall */}
      <polygon points="200,130 350,215 350,125 200,40" fill="#cdc4b4" />
      <polygon points="260,205 290,222 290,168 260,151" fill="#2a2e33" />
      {/* top plates */}
      <polygon points="50,125 200,40 200,34 50,119" fill="#c79a62" />
      <polygon points="200,40 350,125 350,119 200,34" fill="#a97f4c" />
      {/* sheets on floor */}
      <polygon points="230,250 300,212 260,190 190,228" fill="#f3eee6" />
      {/* tools */}
      <g transform="translate(320 70) rotate(35)">
        <rect x="-14" y="0" width="28" height="18" fill="#c9ced4" />
        <rect x="-5" y="-26" width="10" height="26" rx="5" fill="#ff5500" />
      </g>
      <g transform="translate(70 70) rotate(-25)">
        <rect x="-22" y="0" width="44" height="6" fill="#c9ced4" />
        <rect x="-14" y="-12" width="28" height="7" rx="3.5" fill="#ff5500" />
      </g>
      <circle cx="340" cy="250" r="14" fill="none" stroke="#f1ebdd" strokeWidth="8" />
    </svg>
  );
}

export function HeroRoom({ scrollTarget }: { scrollTarget: string }) {
  return (
    <LazyScene
      Scene={RoomExplodeCanvas}
      fallback={<RoomFallback />}
      scrollTarget={scrollTarget}
      scrollStart="top top"
      scrollEnd="bottom top"
      className="aspect-[6/5] w-full max-w-[680px]"
      label="3D model of a framed room whose walls and drywall layers separate as you scroll, with drywall tools floating around it"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] -z-10 rounded-full bg-safety/25 blur-[90px]" />
    </LazyScene>
  );
}
