"use client";

import dynamic from "next/dynamic";
import { LazyScene } from "./LazyScene";

const ToolsCanvas = dynamic(() => import("./ToolsCanvas"), { ssr: false, loading: () => null });

function ToolsFallback() {
  return (
    <svg viewBox="0 0 400 320" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="tools-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ff5500" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="160" r="160" fill="url(#tools-glow)" />
      {/* drywall lift */}
      <g stroke="#ff5500" strokeWidth="7" strokeLinecap="round">
        <line x1="220" y1="70" x2="220" y2="260" />
        <line x1="160" y1="70" x2="280" y2="70" />
        <line x1="220" y1="250" x2="170" y2="285" />
        <line x1="220" y1="250" x2="275" y2="285" />
      </g>
      <circle cx="232" cy="190" r="14" fill="none" stroke="#5d646c" strokeWidth="4" />
      {/* boot */}
      <path d="M70 200 h50 v55 h45 q18 0 18 18 v12 H70 z" fill="#c4904c" />
      <rect x="66" y="282" width="122" height="12" rx="5" fill="#3a2c22" />
      {/* knife + square */}
      <g transform="rotate(-35 90 90)">
        <rect x="70" y="60" width="16" height="50" rx="5" fill="#ff5500" />
        <rect x="58" y="108" width="40" height="38" rx="3" fill="#dfe3e7" />
      </g>
      <g transform="rotate(35 320 100)">
        <rect x="290" y="60" width="64" height="10" fill="#dfe3e7" />
        <rect x="318" y="70" width="9" height="110" fill="#dfe3e7" />
      </g>
    </svg>
  );
}

export function FloatingTools({ className = "" }: { className?: string }) {
  return <LazyScene Scene={ToolsCanvas} fallback={<ToolsFallback />} className={className} label="3D drywall tools floating: a panel lift, work boot, taping knife, T-square and utility knife" />;
}
