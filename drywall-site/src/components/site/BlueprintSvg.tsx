/**
 * Static isometric blueprint of a framed building (blue line drawing).
 * Used as the WebGL fallback and as a secondary illustration.
 */

const W = 6;
const D = 4.4;
const FH = 1.9;

function iso(x: number, y: number, z: number): [number, number] {
  // Isometric projection, 30°.
  const px = (x - z) * 0.866;
  const py = (x + z) * 0.5 - y;
  return [px * 23 + 200, py * 23 + 255];
}

function lines(floors: number, gap: number): string {
  const out: string[] = [];
  const seg = (a: [number, number, number], b: [number, number, number]) => {
    const [x1, y1] = iso(...a);
    const [x2, y2] = iso(...b);
    out.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`);
  };
  for (let f = 0; f < floors; f++) {
    const y0 = f * (FH + gap);
    for (const y of [y0, y0 + FH]) {
      seg([-W / 2, y, -D / 2], [W / 2, y, -D / 2]);
      seg([W / 2, y, -D / 2], [W / 2, y, D / 2]);
      seg([W / 2, y, D / 2], [-W / 2, y, D / 2]);
      seg([-W / 2, y, D / 2], [-W / 2, y, -D / 2]);
    }
    // Studs on the two walls facing the viewer; corner posts elsewhere.
    for (let x = -W / 2; x <= W / 2 + 1e-6; x += 0.75) seg([x, y0, D / 2], [x, y0 + FH, D / 2]);
    for (let z = -D / 2; z <= D / 2 + 1e-6; z += 0.73) seg([W / 2, y0, z], [W / 2, y0 + FH, z]);
    seg([-W / 2, y0, -D / 2], [-W / 2, y0 + FH, -D / 2]);
    seg([-W / 2, y0, D / 2], [-W / 2, y0 + FH, D / 2]);
    seg([W / 2, y0, -D / 2], [W / 2, y0 + FH, -D / 2]);
    // Window header and sill on the front wall.
    seg([-1.8, y0 + 0.6, D / 2], [-0.6, y0 + 0.6, D / 2]);
    seg([-1.8, y0 + 1.5, D / 2], [-0.6, y0 + 1.5, D / 2]);
  }
  return out.join("");
}

export function BlueprintSvg({ className = "", exploded = false }: { className?: string; exploded?: boolean }) {
  return (
    <svg viewBox="0 0 400 350" className={className} aria-hidden="true">
      <defs>
        <filter id="bp-glow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g>
        <path d={lines(3, exploded ? 0.55 : 0)} fill="none" stroke="#9cc8ff" strokeWidth="0.9" strokeOpacity="0.85" filter="url(#bp-glow)" />
      </g>
    </svg>
  );
}
