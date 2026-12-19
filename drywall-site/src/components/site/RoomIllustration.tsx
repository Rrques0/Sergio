import { useId } from "react";
import type { WallScene } from "@/config/company";

/**
 * One-point-perspective room interior used as a clearly-labelled stand-in for
 * job photos. `scene` decides what the walls show: damage on the "before" side,
 * the finished result on the "after" side.
 */
export function RoomIllustration({ scene, className = "", title }: { scene: WallScene; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const damaged = scene === "hole" || scene === "water-stain" || scene === "crack" || scene === "rough-texture";
  const framed = scene === "studs" || scene === "basement-framed";
  const taped = scene === "taped";
  const textured = scene === "knockdown" || scene === "orange-peel";

  const wallBack = damaged ? "#d8d0c2" : taped ? "#d6d1c7" : "#ebe6dd";
  const wallLeft = damaged ? "#c9bfae" : "#ddd7cc";
  const wallRight = damaged ? "#c2b8a6" : "#d3ccbf";

  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <filter id={id("grain")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={textured ? (scene === "knockdown" ? 0.06 : 0.35) : 0.8} numOctaves={2} seed={4} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.13 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id={id("stain")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#7a6446" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#8f7a58" stopOpacity="0.45" />
          <stop offset="1" stopColor="#8f7a58" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("light")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8ea" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff8ea" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("floor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={framed ? "#7d7a74" : "#9c8a70"} />
          <stop offset="1" stopColor={framed ? "#5e5b56" : "#6f604c"} />
        </linearGradient>
      </defs>

      {/* shell */}
      <polygon points="0,0 400,0 292,72 108,72" fill="#f3efe8" />
      <polygon points="0,0 108,72 108,206 0,300" fill={wallLeft} />
      <polygon points="400,0 292,72 292,206 400,300" fill={wallRight} />
      <rect x="108" y="72" width="184" height="134" fill={wallBack} />
      <polygon points="0,300 400,300 292,206 108,206" fill={`url(#${id("floor")})`} />
      <g filter={`url(#${id("grain")})`}>
        <polygon points="0,0 108,72 108,206 0,300" fill="#fff" />
        <polygon points="400,0 292,72 292,206 400,300" fill="#fff" />
        <rect x="108" y="72" width="184" height="134" fill="#fff" />
      </g>

      {/* window + daylight */}
      <rect x="196" y="98" width="58" height="66" fill="#f6f8fa" stroke="#fff" strokeWidth="5" />
      <line x1="225" y1="98" x2="225" y2="164" stroke="#fff" strokeWidth="3" />
      <line x1="196" y1="131" x2="254" y2="131" stroke="#fff" strokeWidth="3" />
      <polygon points="196,206 254,206 300,300 150,300" fill={`url(#${id("light")})`} />
      {/* baseboard */}
      {!framed && <polyline points="0,296 108,203 292,203 400,296" fill="none" stroke="#f7f4ef" strokeWidth="4" />}
      {!damaged && !framed && <circle cx="200" cy="34" r="9" fill="#fffbe9" opacity="0.95" />}

      {framed && (
        <g fill="#c79a62" stroke="#9c7444" strokeWidth="0.6">
          {[10, 30, 50, 70, 90].map((x, i) => (
            <polygon key={x} points={`${x},${x * 0.66} ${x + 6},${(x + 6) * 0.66} ${x + 6},${300 - (x + 6) * 0.86} ${x},${300 - x * 0.86}`} opacity={0.95 - i * 0.05} />
          ))}
          {[120, 150, 180, 280].map((x) => (
            <rect key={x} x={x} y="72" width="6" height="134" />
          ))}
        </g>
      )}

      {taped && (
        <g stroke="#f4f1ea" strokeWidth="7" opacity="0.95">
          <line x1="160" y1="72" x2="160" y2="206" />
          <line x1="54" y1="36" x2="54" y2="253" />
          <line x1="346" y1="36" x2="346" y2="253" />
        </g>
      )}

      {damaged && (
        <g>
          {/* peeling patches on the left wall */}
          <path d="M14 70 L52 92 L60 140 L40 168 L18 150 Z" fill="#a8987d" opacity="0.75" />
          <path d="M20 84 L46 98 L50 130 L30 146 Z" fill="#8c7a5e" opacity="0.55" />
          <path d="M60 180 L92 166 L98 196 L70 214 Z" fill="#b3a487" opacity="0.7" />
          {/* ceiling water stain */}
          <ellipse cx="250" cy="34" rx="70" ry="22" fill={`url(#${id("stain")})`} />
          <ellipse cx="150" cy="50" rx="34" ry="10" fill={`url(#${id("stain")})`} />
          {/* cracks */}
          <path d="M120 80 l12 18 l-6 16 l14 22 l-4 20" fill="none" stroke="#6d6252" strokeWidth="1.3" />
          <path d="M300 60 l20 30 l-8 22 l18 34" fill="none" stroke="#6d6252" strokeWidth="1.3" />
          {/* hole */}
          {scene === "hole" && <path d="M330 150 l14 -6 l10 10 l-4 16 l-14 4 l-8 -12 z" fill="#3b3026" />}
          {/* debris */}
          <g fill="#cfc4b2">
            <rect x="90" y="250" width="16" height="6" transform="rotate(-12 90 250)" />
            <rect x="300" y="262" width="22" height="7" transform="rotate(8 300 262)" />
            <rect x="150" y="276" width="12" height="5" />
          </g>
        </g>
      )}
    </svg>
  );
}
