import metro from "./metro.json";

/** Camera math for the night map. Plain numbers only, so the server can place the city labels before any script runs. */

export type View = { x: number; y: number; d: number; pitch: number; head: number };
export type Slug = string;

export const FOV = 34;
const RAD = Math.PI / 180;
export const cities = metro.cities as { slug: Slug; name: string; at: [number, number]; box: number[] }[];

/** Column-major view-projection matrix plus the eye. Metres: x east, y north, z up. */
export function camera(v: View, aspect: number) {
  const [p, h] = [v.pitch * RAD, v.head * RAD];
  const f = [Math.sin(h) * Math.sin(p), Math.cos(h) * Math.sin(p), -Math.cos(p)] as const; // looking direction
  const r = [Math.cos(h), -Math.sin(h), 0] as const;
  const u = [Math.sin(h) * Math.cos(p), Math.cos(h) * Math.cos(p), Math.sin(p)] as const;
  const eye = [v.x - f[0] * v.d, v.y - f[1] * v.d, -f[2] * v.d] as const;
  const s = 1 / Math.tan((FOV * RAD) / 2);
  const near = v.d * 0.04;
  const far = v.d * 14;
  const dot = (a: readonly number[]) => -(a[0]! * eye[0] + a[1]! * eye[1] + a[2]! * eye[2]);
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  // rows: right*s/aspect, up*s, depth, forward
  const m = [
    (r[0] * s) / aspect, u[0] * s, -f[0] * a, f[0],
    (r[1] * s) / aspect, u[1] * s, -f[1] * a, f[1],
    (r[2] * s) / aspect, u[2] * s, -f[2] * a, f[2],
    (dot(r) * s) / aspect, dot(u) * s, -dot(f) * a + b, dot(f),
  ];
  return { m, eye, near, scale: s };
}

/** Where a spot on the map lands in the picture: 0…1 from the left and from the top. */
export function project(m: number[], x: number, y: number, z = 0): [number, number, number] {
  const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  return [((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w) * 0.5 + 0.5, 0.5 - ((m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) * 0.5, w];
}

/** All six cities in one frame, whatever its shape. */
export function overview(aspect: number): View {
  const v: View = { x: 4000, y: -5000, d: 60000, pitch: aspect > 1.2 ? 50 : 40, head: -7 };
  const room = aspect > 1.2 ? { l: 0.15, r: 0.86, t: 0.2, b: 0.86 } : { l: 0.17, r: 0.8, t: 0.2, b: 0.8 };
  for (let i = 0; i < 60; i++) {
    const { m } = camera(v, aspect);
    const p = cities.map((c) => project(m, c.at[0], c.at[1]));
    const [l, r, t, b] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
    v.d *= Math.max((r - l) / (room.r - room.l), (b - t) / (room.b - room.t)) ** 0.7;
    const across = 2 * v.d * Math.tan((FOV * RAD) / 2);
    const dx = ((l + r) / 2 - (room.l + room.r) / 2) * across * aspect * 0.7;
    const dy = (-((t + b) / 2 - (room.t + room.b) / 2) * across * 0.7) / Math.cos(v.pitch * RAD);
    const h = v.head * RAD;
    v.x += dx * Math.cos(h) + dy * Math.sin(h);
    v.y += -dx * Math.sin(h) + dy * Math.cos(h);
  }
  return v;
}

/** One stop per city. Downtown gets a low pass over the river; the rest look back toward the skyline. */
const STOPS: Record<Slug, Omit<View, "x" | "y"> & { dx?: number; dy?: number }> = {
  tulsa: { d: 2350, pitch: 73, head: 34, dx: 150, dy: 160 },
  "broken-arrow": { d: 17500, pitch: 58, head: -44, dx: 300, dy: -400 },
  bixby: { d: 14500, pitch: 60, head: -18, dx: -200, dy: 1100 },
  jenks: { d: 13000, pitch: 63, head: -6, dx: 200, dy: 1300 },
  owasso: { d: 14500, pitch: 56, head: 28, dx: 500, dy: 200 },
  "sand-springs": { d: 13500, pitch: 60, head: 74, dx: 600, dy: 100 },
};

export function stop(slug: Slug, aspect: number): View {
  const c = cities.find((k) => k.slug === slug)!;
  const s = STOPS[slug]!;
  return { x: c.at[0] + (s.dx ?? 0), y: c.at[1] + (s.dy ?? 0), d: s.d * (aspect > 1.2 ? 1 : 1.25), pitch: s.pitch, head: s.head };
}
