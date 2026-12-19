/**
 * Procedural surface maps for the GA-214 finish-level simulator.
 * One pass per pixel builds a height map (for bump) and a color map, modelling:
 * the tapered board seam, paper tape, compound coats of increasing width and
 * smoothness, fastener dimples / spots, and the Level 5 full skim coat.
 */

export const TEX_W = 768;
export const TEX_H = 576;

export type SurfaceView = "raw" | "painted";

// Deterministic value noise so every visit renders the same wall.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(cells: number, seed: number) {
  const rand = mulberry32(seed);
  const grid = new Float32Array((cells + 1) * (cells + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rand() * 2 - 1;
  // Coordinates wrap, so scaled lookups (u * 3, etc.) tile instead of overflowing the grid.
  const wrap = (t: number) => t - Math.floor(t);
  return (u: number, v: number) => {
    const x = wrap(u) * cells;
    const y = wrap(v) * cells;
    const xi = Math.min(cells - 1, Math.floor(x));
    const yi = Math.min(cells - 1, Math.floor(y));
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const g = (ix: number, iy: number) => grid[iy * (cells + 1) + ix] ?? 0;
    const a = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * sx;
    const b = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
}

const fine = makeNoise(220, 11);
const medium = makeNoise(60, 23);
const trowel = makeNoise(18, 37);

const SEAM_X = TEX_W / 2;
const PX_PER_IN = TEX_W / 2 / 48; // each sheet is 48 in wide
const SCREWS: [number, number][] = [];
for (const inch of [16, 32, 47, 49, 64, 80]) {
  for (let row = 0; row < 6; row++) SCREWS.push([inch * PX_PER_IN, (row + 0.5) * (TEX_H / 6)]);
}

const BAND: Record<number, number> = { 2: 46, 3: 78, 4: 124 };
const BAND_NOISE: Record<number, number> = { 2: 0.13, 3: 0.065, 4: 0.025 };
const BAND_RIDGE: Record<number, number> = { 2: 0.16, 3: 0.08, 4: 0.025 };
const SPOT: Record<number, number> = { 2: 13, 3: 19, 4: 26 };

const PAPER = [207, 202, 192];
const TAPE = [232, 221, 198];
const MUD = [245, 242, 235];
const SCREW = [108, 112, 117];
const GAP = [92, 88, 82];
const PAINT = [243, 239, 232];

export function buildSurfaceMaps(level: number, view: SurfaceView): { color: ImageData; height: ImageData } {
  const color = new ImageData(TEX_W, TEX_H);
  const height = new ImageData(TEX_W, TEX_H);
  const cd = color.data;
  const hd = height.data;
  const skim = level === 5;

  for (let y = 0; y < TEX_H; y++) {
    const v = y / TEX_H;
    for (let x = 0; x < TEX_W; x++) {
      const u = x / TEX_W;
      const dx = Math.abs(x - SEAM_X);
      let h = fine(u, v) * 0.02;
      let mud = 0; // compound coverage 0..1
      let tape = 0;
      let screw = 0;
      let gap = 0;

      // Tapered edges of both sheets form a shallow recess along the seam.
      if (level <= 1) h -= 0.26 * (1 - smoothstep(0, 40, dx));
      if (level === 0 && dx < 1.6) {
        h -= 0.6;
        gap = 1;
      }

      // Paper tape over the seam.
      if (level >= 1 && dx < 11) {
        h += 0.16;
        tape = 1;
      }
      if (level === 1 && dx >= 9 && dx < 17) {
        const squeeze = Math.max(0, medium(u * 3, v * 3)) * 0.22;
        h += squeeze;
        mud = Math.max(mud, squeeze * 3);
      }

      // Compound band over the joint — wider and smoother with each coat.
      const band = BAND[level];
      if (band !== undefined) {
        if (dx < band) {
          const t = 1 - dx / band;
          h += 0.1 * t * t + trowel(u * 1.4, v * 0.6) * BAND_NOISE[level]! * t + medium(u, v) * BAND_NOISE[level]! * 0.4;
          mud = Math.max(mud, smoothstep(0, 0.25, t));
        }
        h += BAND_RIDGE[level]! * Math.exp(-(((dx - band) / 3) ** 2)) * (0.6 + 0.4 * medium(u * 2, v * 2));
      }

      // Fasteners: exposed dimples (L0–L1) or compound spots (L2–L4).
      for (const [sx, sy] of SCREWS) {
        const ddx = x - sx;
        const ddy = y - sy;
        const r2 = ddx * ddx + ddy * ddy;
        if (r2 > 1600) continue;
        const r = Math.sqrt(r2);
        if (level <= 1) {
          h -= 0.42 * Math.exp(-((r / 5.5) ** 2));
          if (r < 4) screw = 1;
        } else if (SPOT[level] !== undefined) {
          const s = SPOT[level]!;
          if (r < s) {
            h += BAND_NOISE[level]! * 1.1 * medium(u * 4, v * 4) * (1 - r / s) + 0.04 * (1 - r / s);
            mud = Math.max(mud, smoothstep(s, s * 0.6, r));
          }
          h -= (level === 2 ? 0.1 : 0.03) * Math.exp(-((r / 5) ** 2));
        }
      }

      if (skim) {
        // Full skim coat: everything underneath is buried under one uniform surface.
        h = h * 0.05 + fine(u * 1.3, v * 1.3) * 0.012;
        mud = 1;
        tape = 0;
        screw = 0;
      }

      const hv = Math.max(0, Math.min(255, 128 + h * 127));
      const i = (y * TEX_W + x) * 4;
      hd[i] = hd[i + 1] = hd[i + 2] = hv;
      hd[i + 3] = 255;

      let rgb: number[];
      if (view === "painted") {
        // Paint hides color, not texture. Porosity differences between paper and
        // compound still "flash" faintly through below Level 5.
        const flash = skim ? 0 : mud * 0.018 - tape * 0.008;
        rgb = PAINT.map((c) => c * (1 + flash));
      } else {
        rgb = PAPER;
        if (gap) rgb = GAP;
        else if (screw) rgb = SCREW;
        else {
          if (tape) rgb = TAPE;
          if (mud > 0) rgb = mix(rgb, MUD, Math.min(1, mud));
        }
      }
      const grain = 1 + fine(u * 2, v * 2) * (view === "painted" ? 0.01 : 0.035);
      cd[i] = clamp255(rgb[0]! * grain);
      cd[i + 1] = clamp255(rgb[1]! * grain);
      cd[i + 2] = clamp255(rgb[2]! * grain);
      cd[i + 3] = 255;
    }
  }
  return { color, height };
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((c, i) => c + ((b[i] ?? c) - c) * t);
}

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}
