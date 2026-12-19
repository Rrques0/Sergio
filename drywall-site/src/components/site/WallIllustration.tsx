import { useId } from "react";
import type { WallScene } from "@/config/company";

/**
 * Illustrated stand-ins for job photos (clearly marked as placeholders where used).
 * Real photos dropped into /public/gallery replace these automatically.
 * Plaster textures are generated with SVG turbulence + lighting filters — no image downloads.
 */
export function WallIllustration({ scene, className = "", title }: { scene: WallScene; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `${name}-${uid}`;

  const textureFreq: Partial<Record<WallScene, number>> = {
    "rough-texture": 0.035,
    knockdown: 0.022,
    "orange-peel": 0.22,
    smooth: 0.9,
    hole: 0.9,
    crack: 0.9,
    "water-stain": 0.028,
  };
  const textureScale: Partial<Record<WallScene, number>> = {
    "rough-texture": 5,
    knockdown: 3.2,
    "orange-peel": 1.6,
    smooth: 0.35,
    hole: 0.35,
    crack: 0.35,
    "water-stain": 2.2,
  };

  const showStuds = scene === "studs" || scene === "basement-framed";
  const wallFill = scene === "taped" ? "#d8d4cb" : "#ece7de";

  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={title ?? `Illustration: ${scene.replace("-", " ")} wall`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id("light")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
        <filter id={id("plaster")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={textureFreq[scene] ?? 0.9} numOctaves={scene === "orange-peel" ? 2 : 3} seed={7} result="noise" />
          <feDiffuseLighting in="noise" lightingColor="#fffaf2" surfaceScale={textureScale[scene] ?? 0.5} result="lit">
            <feDistantLight azimuth={215} elevation={scene === "knockdown" || scene === "rough-texture" ? 38 : 55} />
          </feDiffuseLighting>
          <feComposite in="lit" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" />
        </filter>
        <radialGradient id={id("stain")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#8a6a3c" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#a5824e" stopOpacity="0.35" />
          <stop offset="0.78" stopColor="#7a5a2e" stopOpacity="0.6" />
          <stop offset="1" stopColor="#a5824e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("wood")} x1="0" x2="1">
          <stop offset="0" stopColor="#b88b55" />
          <stop offset="0.5" stopColor="#d2a874" />
          <stop offset="1" stopColor="#a97c47" />
        </linearGradient>
      </defs>

      {/* back wall / cavity */}
      <rect width="400" height="300" fill={showStuds ? "#2a2522" : wallFill} />

      {!showStuds && (
        <>
          <rect width="400" height="300" fill={wallFill} filter={`url(#${id("plaster")})`} opacity={scene === "smooth" ? 0.55 : 0.9} />
          <rect width="400" height="300" fill={`url(#${id("light")})`} />
        </>
      )}

      {showStuds && (
        <g>
          <rect width="400" height="300" fill="#1c1917" />
          {scene === "basement-framed" && <rect y="190" width="400" height="110" fill="#6b6964" opacity="0.6" />}
          {[20, 100, 180, 260, 340].map((x) => (
            <rect key={x} x={x} y="0" width="26" height="300" fill={`url(#${id("wood")})`} />
          ))}
          <rect x="0" y="0" width="400" height="16" fill={`url(#${id("wood")})`} />
          <rect x="0" y="276" width="400" height="24" fill={`url(#${id("wood")})`} />
          <rect x="0" y="0" width="400" height="300" fill={`url(#${id("light")})`} opacity="0.5" />
          {scene === "basement-framed" && (
            <g stroke="#e2e8f0" strokeWidth="2" opacity="0.6">
              <line x1="120" y1="60" x2="120" y2="240" />
              <rect x="112" y="120" width="16" height="22" fill="#e2e8f0" opacity="0.8" />
            </g>
          )}
        </g>
      )}

      {scene === "hole" && (
        <g>
          <path d="M186 120 l18 -6 l14 10 l6 18 l-8 16 l-16 6 l-18 -4 l-8 -14 l2 -16 z" fill="#2b2420" />
          <path d="M186 120 l18 -6 l14 10 l6 18 l-8 16 l-16 6 l-18 -4 l-8 -14 l2 -16 z" fill="none" stroke="#c9c2b5" strokeWidth="3" />
          <g stroke="#8d857a" strokeWidth="1.4" fill="none">
            <path d="M224 142 l22 -8 l14 4" />
            <path d="M178 150 l-20 10 l-8 14" />
            <path d="M204 114 l4 -18" />
          </g>
        </g>
      )}

      {scene === "crack" && (
        <g>
          <rect x="250" y="60" width="110" height="120" fill="#9fb4c8" stroke="#f8f6f2" strokeWidth="8" />
          <path d="M250 180 l-14 18 l6 12 l-18 20 l4 14 l-16 22 l-10 34" stroke="#5f574d" strokeWidth="2.4" fill="none" />
          <path d="M236 198 l-12 -2" stroke="#5f574d" strokeWidth="1.4" fill="none" />
        </g>
      )}

      {scene === "water-stain" && (
        <g>
          <ellipse cx="200" cy="80" rx="150" ry="70" fill={`url(#${id("stain")})`} />
          <ellipse cx="226" cy="96" rx="70" ry="34" fill={`url(#${id("stain")})`} />
          <path d="M120 120 q80 40 170 0" stroke="#7a5a2e" strokeOpacity="0.35" strokeWidth="2" fill="none" />
          <rect x="0" y="210" width="400" height="90" fill="#d8d1c5" />
          <rect x="0" y="206" width="400" height="6" fill="#bfb6a8" />
        </g>
      )}

      {scene === "taped" && (
        <g>
          <rect x="190" y="0" width="22" height="300" fill="#f4efe6" />
          <rect x="176" y="0" width="50" height="300" fill="#fbf8f2" opacity="0.6" />
          <rect x="0" y="140" width="400" height="20" fill="#f4efe6" />
          <rect x="0" y="130" width="400" height="40" fill="#fbf8f2" opacity="0.55" />
          {[60, 330].map((x) => [50, 110, 210, 260].map((y) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="9" ry="7" fill="#fbf8f2" />))}
        </g>
      )}

      {!showStuds && scene !== "water-stain" && (
        <g>
          <rect x="0" y="276" width="400" height="24" fill="#f7f4ee" />
          <rect x="0" y="274" width="400" height="3" fill="#d6cfc2" />
        </g>
      )}
    </svg>
  );
}
