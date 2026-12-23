/**
 * A small three-storey sample building, framed the way a crew would: 2x6 outside walls, 2x4 partitions, studs 16 in. on center, doubled
 * top plates, king and jack studs, headers, sills, cripples, 2x12 joists, plywood, stairs. Then the board: ceilings first, walls in 54-in.
 * sheets. Inches throughout: x to the right, y up, z toward the front. Every count shown on the page is taken from these lists.
 */

export const W = 336; // 28 ft
export const D = 288; // 24 ft
export const WALL = 109.125; // 92 5/8 won't do for 9-ft walls: 104 5/8 stud + three plates
const DECK = 12; // 2x12 joists + 3/4 plywood
export const STOREY = WALL + DECK;
export const LEVELS = 3;
const [EXT, INT] = [5.5, 3.5];
const STAIR = { top: 46, foot: 203.5, wide: 42.5 }; // runs along the back wall

type Hole = { at: number; w: number; sill: number; head: number };
type Wall = { along: "x" | "z"; from: number; to: number; mid: number; t: number; holes: Hole[]; /** side that faces the weather */ out?: 1 | -1; h?: number };

const door = (at: number, w = 38, head = 82.5): Hole => ({ at, w, sill: 0, head });
const win = (at: number, w: number, sill = 28.5): Hole => ({ at, w, sill, head: 82.5 });

function walls(level: number): Wall[] {
  const low = level === 0;
  const [x0, x1, z0, z1] = [EXT, W - EXT, EXT, D - EXT];
  const list: Wall[] = [
    { along: "x", from: 0, to: W, mid: D - EXT / 2, t: EXT, out: 1, holes: low ? [door(24, 108, 90), door(172), win(248, 60)] : [win(36, 48), win(138, 60), win(252, 48)] },
    { along: "x", from: 0, to: W, mid: EXT / 2, t: EXT, out: -1, holes: low ? [door(268)] : [win(110, 36, 42), win(262, 36)] },
    { along: "z", from: z0, to: z1, mid: EXT / 2, t: EXT, out: -1, holes: low ? [win(78, 36), win(190, 48)] : [win(78, 36), win(196, 36)] },
    { along: "z", from: z0, to: z1, mid: W - EXT / 2, t: EXT, out: 1, holes: low ? [win(56, 60), win(196, 36)] : [win(62, 48), win(190, 48)] },
    // stair wall: full height below, a guard at the top
    { along: "x", from: STAIR.top, to: STAIR.foot, mid: STAIR.wide + INT / 2, t: INT, holes: [], h: level === 2 ? 42 : undefined },
  ];
  const [back, front] = [150 - INT / 2, 150 + INT / 2];
  if (level === 0)
    list.push(
      { along: "x", from: x0, to: x1, mid: 150, t: INT, holes: [door(62), door(170, 72, 96)] },
      { along: "z", from: front, to: z1, mid: 150, t: INT, holes: [door(178)] },
      { along: "z", from: z0, to: back, mid: 236, t: INT, holes: [door(92, 34)] },
    );
  else if (level === 1)
    list.push(
      { along: "x", from: x0, to: x1, mid: 150, t: INT, holes: [door(60, 34), door(150, 34), door(262, 34)] },
      { along: "z", from: front, to: z1, mid: 118, t: INT, holes: [] },
      { along: "z", from: front, to: z1, mid: 226, t: INT, holes: [door(236, 30)] },
      { along: "x", from: 118 + INT / 2, to: 226 - INT / 2, mid: 226, t: INT, holes: [door(140, 60)] },
      { along: "z", from: z0, to: back, mid: 236, t: INT, holes: [door(92, 34)] },
    );
  else
    list.push(
      { along: "x", from: x0, to: x1, mid: 150, t: INT, holes: [door(60, 34), door(196, 60, 96)] },
      { along: "z", from: front, to: z1, mid: 166, t: INT, holes: [door(168, 34)] },
      { along: "x", from: 166 + INT / 2, to: x1, mid: 222, t: INT, holes: [door(214, 60)] },
      { along: "z", from: z0, to: back, mid: 236, t: INT, holes: [door(60, 34)] },
    );
  return list;
}

/** Ceilings, room by room: x0 z0 x1 z1. */
function rooms(level: number): [number, number, number, number][] {
  const [a, b, c, d] = [EXT, W - EXT, EXT, D - EXT];
  const back: [number, number, number, number][] =
    level === 2
      ? [[a, c, 234.25, 148.25]]
      : [
          [a, STAIR.wide + INT, 234.25, 148.25],
          [a, c, STAIR.top, STAIR.wide + INT],
          [STAIR.foot, c, 234.25, STAIR.wide + INT],
        ];
  const front: [number, number, number, number][][] = [
    [
      [a, 151.75, 148.25, d],
      [151.75, 151.75, b, d],
    ],
    [
      [a, 151.75, 116.25, d],
      [119.75, 151.75, 224.25, 224.25],
      [119.75, 227.75, 224.25, d],
      [227.75, 151.75, b, d],
    ],
    [
      [a, 151.75, 164.25, d],
      [167.75, 151.75, b, 220.25],
      [167.75, 223.75, b, d],
    ],
  ];
  return [...back, [237.75, c, b, 148.25], ...front[level]!];
}

export const KIND = { stud: 0, plate: 1, header: 2, joist: 3, deck: 4, slab: 5, stair: 6 } as const;
/** center, half size, shear (rise per inch of x), birth 0…1, group (which floor it lifts with), kind, growing direction, luck */
export const BOX = 12;
/** two ends, normal, birth, group, tone (0 board edge, 1 dimension line) */
export const SEG = 12;
/** center, half across, half up, birth, group, level */
export const RECT = 12;

export type Tag = { text: string; a: [number, number, number]; b: [number, number, number]; group: number };
export type Count = { walls: number; ceilings: number; wallSheets: number; ceilingSheets: number; tape: number; sheets: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Parts of [a, b] left after taking the given spans out. */
function cut(a: number, b: number, out: [number, number][]): [number, number][] {
  let left: [number, number][] = [[a, b]];
  for (const [p, q] of out) left = left.flatMap(([u, v]) => (q <= u || p >= v ? [[u, v]] : ([[u, Math.min(v, p)], [Math.max(u, q), v]] as [number, number][]).filter(([m, n]) => n - m > 0.01)));
  return left;
}

/** Same numbers every time, so the build always looks the same. */
function dice(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) % 10000) / 10000;
}

// ───────────── framing ─────────────
export function framing(lid = false): { boxes: Float32Array; pieces: number } {
  const out: number[] = [];
  const rnd = dice(7);
  let pieces = 0;
  const put = (c: number[], h: number[], group: number, kind: number, dir: number, birth: number, shear = 0) => {
    out.push(...c, ...h, shear, birth, group, kind, dir, rnd());
    if (kind !== KIND.slab && kind !== KIND.deck) pieces++;
  };
  const wave = (x: number, z: number) => (x / W + (1 - z / D)) / 2; // sweeps from the near corner to the far one

  for (let f = 0; f < LEVELS; f++) {
    const y0 = f * STOREY;
    const t = (p: number) => (f + p) / LEVELS;
    if (f === 0) put([W / 2, -3, D / 2], [W / 2 + 1.5, 3, D / 2 + 1.5], 0, KIND.slab, 2, 0.001);
    else {
      const y = y0 - 0.75 - 5.625;
      const js = (x: number, a: number, b: number) => put([x, y, (a + b) / 2], [0.75, 5.625, (b - a) / 2], f, KIND.joist, 2, t(0.12 * (x / W)));
      for (const z of [0.75, D - 0.75]) put([W / 2, y, z], [W / 2, 5.625, 0.75], f, KIND.joist, 0, t(0));
      const xs = [0.75, ...Array.from({ length: Math.floor((W - 3) / 16) }, (_, i) => (i + 1) * 16), W - 0.75, STAIR.top - 0.75, STAIR.foot + 0.75];
      for (const x of xs) {
        js(x + 0.75, 1.5 + (x > STAIR.top && x < STAIR.foot ? STAIR.wide + 1.5 : 0), 152);
        js(x - 0.75, 148, D - 1.5);
      }
      for (const z of [STAIR.wide + 0.75, STAIR.wide + 2.25]) put([(STAIR.top + STAIR.foot) / 2, y, z], [(STAIR.foot - STAIR.top) / 2, 5.625, 0.75], f, KIND.joist, 0, t(0.1));
      const deck = (a: number, c: number, b: number, d: number) => put([(a + b) / 2, y0 - 0.375, (c + d) / 2], [(b - a) / 2, 0.375, (d - c) / 2], f, KIND.deck, 0, t(0.15));
      deck(0, STAIR.wide, W, D);
      deck(0, 0, STAIR.top, STAIR.wide);
      deck(STAIR.foot, 0, W, STAIR.wide);
      deck(STAIR.top, 0, STAIR.foot, EXT);
    }

    for (const w of walls(f)) {
      const top = w.h ?? WALL;
      const caps = w.h ? 1 : 2;
      const under = top - 1.5 * caps;
      const bar = (s0: number, s1: number, a: number, b: number, kind: number, lag: number) => {
        const [s, hs, y, hy] = [(s0 + s1) / 2, (s1 - s0) / 2, y0 + (a + b) / 2, (b - a) / 2];
        const x = w.along === "x";
        const upright = kind === KIND.stud;
        const at = x ? wave(s, w.mid) : wave(w.mid, s);
        put(x ? [s, y, w.mid] : [w.mid, y, s], x ? [hs, hy, w.t / 2] : [w.t / 2, hy, hs], f, kind, upright ? 1 : x ? 0 : 2, t(0.24 + 0.5 * at + lag));
      };
      const stick = (s: number, a: number, b: number, lag = 0.05) => b - a > 1.6 && bar(s - 0.75, s + 0.75, a, b, KIND.stud, lag);
      for (const [a, b] of cut(w.from, w.to, w.holes.filter((h) => h.sill === 0).map((h) => [h.at, h.at + h.w]))) bar(a, b, 0, 1.5, KIND.plate, 0);
      for (let i = 0; i < caps; i++) bar(w.from, w.to, under + 1.5 * i, under + 1.5 * (i + 1), KIND.plate, 0.17 + 0.02 * i);
      const on = [w.from + 0.75, w.to - 0.75];
      for (let s = w.from + 16; s < w.to - 2.5; s += 16) on.push(s);
      if (w.t === EXT) on.push(w.from + 2.25, w.to - 2.25); // backing for the board at the corners
      for (const s of on) if (!w.holes.some((h) => s > h.at - 3.7 && s < h.at + h.w + 3.7)) stick(s, 1.5, under);
      for (const h of w.holes) {
        const [a, b] = [h.at, h.at + h.w];
        const beam = h.head + (h.w > 72 ? 11.25 : h.w > 48 ? 9.25 : 7.25);
        for (const s of [a - 2.25, b + 2.25]) stick(s, 1.5, under);
        for (const s of [a - 0.75, b + 0.75]) stick(s, 1.5, h.head);
        bar(a - 1.5, b + 1.5, h.head, beam, KIND.header, 0.12);
        const short = [];
        for (let s = w.from + 16; s < b; s += 16) if (s > a + 1) short.push(s);
        for (const s of [a - 0.75, ...short, b + 0.75]) stick(s, beam, under, 0.14);
        if (h.sill) {
          bar(a, b, h.sill - 1.5, h.sill, KIND.plate, 0.1);
          for (const s of [a + 0.75, ...short, b - 0.75]) stick(s, 1.5, h.sill - 1.5, 0.08);
        }
      }
    }

    if (f < LEVELS - 1) {
      const [n, run] = [16, 10.5];
      const rise = STOREY / n;
      for (let i = 1; i < n; i++) put([STAIR.foot - (i - 0.5) * run, y0 + i * rise - 0.5, 24], [run / 2 + 0.5, 0.5, 18], f, KIND.stair, 2, t(0.86 + 0.1 * (i / n)));
      for (const z of [6.75, 24, 41.25]) put([(STAIR.top + STAIR.foot) / 2, y0 + STOREY / 2 - 7.5, z], [(STAIR.foot - STAIR.top) / 2, 5, 0.75], f, KIND.stair, 0, t(0.84), -rise / run);
    }
  }
  // ceiling joists over the top floor
  if (lid) {
    const y = (LEVELS - 1) * STOREY + WALL + 3.625;
    for (let x = 0.75; x < W; x += x < 1 ? 15.25 : 16) put([Math.min(x, W - 0.75), y, D / 2], [0.75, 3.625, D / 2], LEVELS, KIND.joist, 2, 0.99);
    put([W - 0.75, y, D / 2], [0.75, 3.625, D / 2], LEVELS, KIND.joist, 2, 0.99);
    for (const z of [0.75, D - 0.75]) put([W / 2, y, z], [W / 2, 3.625, 0.75], LEVELS, KIND.joist, 0, 0.99);
  }
  return { boxes: new Float32Array(out), pieces };
}

// ───────────── board ─────────────
type Sheet = { level: number; group: number; net: number; ceiling: boolean; birth: number };

/** Lays out every sheet, cuts the openings out, and counts what a takeoff counts. */
export function board() {
  const rects: number[] = [];
  const segs: number[] = [];
  const sheets: Sheet[] = [];
  const tape = [0, 0, 0];
  type V = [number, number, number];

  /** One sheet on a flat face. p = o + s·u + t·v; the opening rectangles are in the same (s, t). */
  const hang = (o: V, u: V, v: V, n: V, s0: number, t0: number, s1: number, t1: number, holes: number[][], level: number, ceiling: boolean, birth: number) => {
    const group = ceiling ? level + 1 : level;
    const at = (s: number, t: number): V => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t];
    const mine = holes.map(([a, b, c, d]) => [Math.max(a!, s0), Math.max(b!, t0), Math.min(c!, s1), Math.min(d!, t1)]).filter(([a, b, c, d]) => c! - a! > 0.01 && d! - b! > 0.01) as [number, number, number, number][];
    let net = 0;
    // pieces around the openings, left to right
    const xs = [...new Set([s0, s1, ...mine.flatMap((h) => [h[0], h[2]])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i]!, xs[i + 1]!];
      const gone = mine.filter((h) => h[0] < b - 0.01 && h[2] > a + 0.01).map((h) => [h[1], h[3]] as [number, number]);
      for (const [c, d] of cut(t0, t1, gone)) {
        const m = at((a + b) / 2, (c + d) / 2);
        rects.push(...m, ...u.map((k) => (k * (b - a)) / 2), ...v.map((k) => (k * (d - c)) / 2), birth, group, level);
        net += (b - a) * (d - c);
      }
    }
    if (net < 1) return;
    const line = (a: V, b: V, joint: boolean) => {
      segs.push(...a, ...b, ...n, birth, group, 0);
      if (joint) tape[level]! += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 24; // two sheets share every joint
    };
    for (const [t, joint] of [
      [t0, ceiling || t0 > 1],
      [t1, true],
    ] as [number, boolean][])
      for (const [a, b] of cut(s0, s1, mine.filter((h) => Math.abs(h[1] - t) < 0.01 || Math.abs(h[3] - t) < 0.01 || (h[1] < t && h[3] > t)).map((h) => [h[0], h[2]]))) line(at(a, t), at(b, t), joint);
    for (const s of [s0, s1])
      for (const [a, b] of cut(t0, t1, mine.filter((h) => h[0] <= s + 0.01 && h[2] >= s - 0.01).map((h) => [h[1], h[3]]))) line(at(s, a), at(s, b), true);
    for (const h of mine) {
      for (const t of [h[1], h[3]]) if (t > t0 + 0.01 && t < t1 - 0.01) line(at(h[0], t), at(h[2], t), false);
      for (const s of [h[0], h[2]]) if (s > s0 + 0.01 && s < s1 - 0.01) line(at(s, h[1]), at(s, h[3]), false);
    }
    sheets.push({ level, group, net: net / 144, ceiling, birth });
  };

  /** Rows of 12-ft sheets with the butt joints staggered. */
  const row = (a: number, b: number, odd: boolean) => {
    const ends = [a];
    for (let s = a + (odd && b - a > 100 ? 72 : 144); s < b - 14; s += 144) ends.push(s);
    ends.push(b);
    return ends.slice(1).map((e, i) => [ends[i]!, e] as [number, number]);
  };

  for (let f = 0; f < LEVELS; f++) {
    const y0 = f * STOREY;
    const t = (p: number) => (f + p * 0.94) / LEVELS;
    for (const [x0, z0, x1, z1] of rooms(f)) {
      for (let z = z0, i = 0; z < z1 - 1; z += 48, i++)
        for (const [a, b] of row(x0, x1, i % 2 === 1)) hang([0, y0 + WALL - 0.3, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], a, z, b, Math.min(z + 48, z1), [], f, true, t(0.3 * mix((a + b) / 2 / W, 1 - z / D, 0.5)));
    }
    const all = walls(f);
    for (const w of all) {
      const holes = w.holes.map((h) => [h.at, h.sill, h.at + h.w, h.head]);
      for (const side of [1, -1] as const) {
        if (w.out === side) continue;
        const face = w.mid + (side * w.t) / 2;
        const met = all
          .filter((o) => o.along !== w.along && (side > 0 ? o.from <= face + 0.6 && o.to > face + 2 : o.to >= face - 0.6 && o.from < face - 2))
          .map((o) => [o.mid - o.t / 2, o.mid + o.t / 2] as [number, number]);
        const x = w.along === "x";
        const p = face + side * 0.35;
        const top = w.h ?? WALL - 0.625;
        for (const [a, b] of cut(w.from, w.to, met)) {
          if (b - a < 2) continue;
          const rows: [number, number, boolean][] = w.h ? [[0.5, top, false]] : [[54.5, 108.5, false], [0.5, 54.5, true]];
          rows.forEach(([lo, hi, odd], i) => {
            for (const [c, d] of row(a, b, odd)) {
              const mid = (c + d) / 2;
              const wave = x ? mix(mid / W, 1 - w.mid / D, 0.5) : mix(w.mid / W, 1 - mid / D, 0.5);
              hang(x ? [0, y0, p] : [p, y0, 0], x ? [1, 0, 0] : [0, 0, 1], [0, 1, 0], x ? [0, 0, side] : [side, 0, 0], c, lo, d, hi, holes, f, false, t((w.out ? 0.32 : 0.6) + 0.3 * wave + 0.04 * i));
            }
          });
        }
      }
    }
  }
  const counts: Count[] = Array.from({ length: LEVELS }, (_, level) => {
    const own = sheets.filter((s) => s.level === level);
    const area = (c: boolean) => own.filter((s) => s.ceiling === c).reduce((n, s) => n + s.net, 0);
    const [wa, ce] = [area(false), area(true)];
    return { walls: wa, ceilings: ce, wallSheets: Math.ceil((wa * 1.1) / 54), ceilingSheets: Math.ceil((ce * 1.1) / 48), tape: tape[level]!, sheets: own.length };
  });
  return { rects: new Float32Array(rects), segs: new Float32Array(segs), sheets, counts };
}

export const total = (c: Count[]): Count =>
  c.reduce((a, b) => ({ walls: a.walls + b.walls, ceilings: a.ceilings + b.ceilings, wallSheets: a.wallSheets + b.wallSheets, ceilingSheets: a.ceilingSheets + b.ceilingSheets, tape: a.tape + b.tape, sheets: a.sheets + b.sheets }));

// ───────────── dimension lines ─────────────
export function dimensions(): { segs: Float32Array; tags: Tag[] } {
  const out: number[] = [];
  const tags: Tag[] = [];
  type V = [number, number, number];
  const line = (a: V, b: V, group: number) => out.push(...a, ...b, 0, 0, 0, 0.96, group, 1);
  const [off, gap] = [46, 8];
  const dim = (a: V, b: V, away: V, group: number, text: string) => {
    const at = (p: V, k: number): V => [p[0] + away[0] * k, p[1] + away[1] * k, p[2] + away[2] * k];
    line(at(a, gap), at(a, off + 7), group);
    line(at(b, gap), at(b, off + 7), group);
    line(at(a, off), at(b, off), group);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (const p of [a, b]) {
      const c = at(p, off);
      const k = (i: 0 | 1 | 2, s: number) => c[i] + s * 5 * ((b[i] - a[i]) / l + away[i]);
      line([k(0, -1), k(1, -1), k(2, -1)], [k(0, 1), k(1, 1), k(2, 1)], group);
    }
    tags.push({ text, a: at(a, off), b: at(b, off), group });
  };
  dim([0, 0, D], [W, 0, D], [0, 0, 1], 0, "28′-0″");
  dim([0, 0, 0], [0, 0, D], [-1, 0, 0], 0, "24′-0″");
  for (let f = 0; f < LEVELS; f++) dim([0, f * STOREY, 0], [0, f * STOREY + WALL, 0], [-0.7, 0, -0.7], f, "9′-1⅛″");
  return { segs: new Float32Array(out), tags };
}
