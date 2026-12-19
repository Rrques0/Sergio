import type { ServiceSlug } from "@/config/company";

/**
 * Small isometric "drywall block" illustrations for the service cards.
 * Each one shows the job: a punched hole, stacked sheets, a textured face, a
 * framed room, a stud frame, or a water stain.
 */

const TOP = "#efe9de";
const LEFT = "#cfc6b6";
const RIGHT = "#b9ae9b";
const WOOD = "#c79a62";
const WOOD_D = "#9c7444";

/** Isometric cube with corners computed from an origin. */
function Cube({ x, y, s, top = TOP, left = LEFT, right = RIGHT, h = s }: { x: number; y: number; s: number; top?: string; left?: string; right?: string; h?: number }) {
  const dx = s * 0.866;
  const dy = s * 0.5;
  const t = `${x},${y} ${x + dx},${y + dy} ${x},${y + 2 * dy} ${x - dx},${y + dy}`;
  const l = `${x - dx},${y + dy} ${x},${y + 2 * dy} ${x},${y + 2 * dy + h} ${x - dx},${y + dy + h}`;
  const r = `${x + dx},${y + dy} ${x},${y + 2 * dy} ${x},${y + 2 * dy + h} ${x + dx},${y + dy + h}`;
  return (
    <g>
      <polygon points={l} fill={left} />
      <polygon points={r} fill={right} />
      <polygon points={t} fill={top} />
    </g>
  );
}

export function IsoGlyph({ slug, className = "" }: { slug: ServiceSlug; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`g-${slug}`} cx="50%" cy="70%" r="50%">
          <stop offset="0" stopColor="#ff5500" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="54" rx="24" ry="7" fill={`url(#g-${slug})`} />
      {slug === "drywall-repair" && (
        <>
          <Cube x={32} y={10} s={22} />
          {/* punched hole on the right face */}
          <path d="M42 36 l4 -3 l3 4 l-1 5 l-5 1 z" fill="#3a2f25" />
          <path d="M41 35 l6 -4 M43 43 l5 -1" stroke="#fff" strokeWidth="0.8" opacity="0.7" />
        </>
      )}
      {slug === "hang-and-finish" && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Cube key={i} x={32} y={26 - i * 5} s={22} h={3.5} top={i === 3 ? "#f7f3ec" : TOP} />
          ))}
        </>
      )}
      {slug === "texture-matching" && (
        <>
          <Cube x={32} y={10} s={22} />
          {[
            [26, 20],
            [33, 17],
            [38, 23],
            [30, 26],
            [22, 23],
            [36, 28],
            [42, 20],
          ].map(([cx, cy], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx="2.6" ry="1.4" fill="#ffffff" opacity="0.9" />
          ))}
        </>
      )}
      {slug === "remodels-and-basements" && (
        <>
          <Cube x={32} y={14} s={22} h={18} top={WOOD} left={LEFT} right={RIGHT} />
          <polygon points="32,6 51,17 32,28 13,17" fill="#f4efe6" opacity="0.95" />
          <rect x="18" y="30" width="6" height="10" fill="#3a2f25" transform="skewY(30) translate(0 -14)" />
        </>
      )}
      {slug === "new-construction" && (
        <>
          <Cube x={32} y={30} s={22} h={3} top={WOOD} left={WOOD_D} right={WOOD_D} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={14 + i * 6} y={14 + i * 3.4} width="2.4" height="22" fill={WOOD} stroke={WOOD_D} strokeWidth="0.4" />
          ))}
          <polygon points="13,15 33,26 33,28 13,17" fill={WOOD_D} />
          <rect x="36" y="20" width="14" height="18" fill="#efe9de" transform="skewY(-30) translate(0 24)" />
        </>
      )}
      {slug === "water-damage-restoration" && (
        <>
          <Cube x={32} y={10} s={22} />
          <ellipse cx="24" cy="38" rx="6" ry="8" fill="#9b8462" opacity="0.55" transform="skewY(30) translate(0 -14)" />
          <path d="M44 6 C47 11 49 13 49 16 a5 5 0 0 1 -10 0 c0 -3 2 -5 5 -10z" fill="#ff5500" />
        </>
      )}
    </svg>
  );
}
