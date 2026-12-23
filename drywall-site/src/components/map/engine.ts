import { makeProgram, type Program } from "@/lib/gl";
import { camera, cities, overview, project, stop, FOV, type Slug, type View } from "./camera";
import metro from "./metro.json";
import { DOWN_FS, FINAL_FS, FLAT_FS, FLAT_VS, FULL_VS, GROUND_FS, NODE_FS, NODE_VS, ROAD_FS, ROAD_VS, TOWER_FS, TOWER_VS, UP_FS } from "./shaders";

/** The Tulsa metro at night, drawn from real street, river, city-limit and building data. Plain WebGL2; no 3D library. */

type Pack = Map<string, Int16Array | Uint16Array | Uint32Array>;
type Roads = { vao: WebGLVertexArrayObject; n: number };
type Shape = { vao: WebGLVertexArrayObject; n: number };

const STEP = metro.step;
const GLOW = [
  [3600, 1],
  [2600, 0.5],
  [2000, 0.38],
  [2000, 0.38],
  [2300, 0.42],
  [2000, 0.36],
] as const;
/** Page background behind the map (#101214), in linear light. */
const PAGE = [0.0052, 0.006, 0.007];

export async function loadPack(url: string): Promise<Pack> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`map data ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const [bytes, view, out] = [new Uint8Array(buf), new DataView(buf), new Map() as Pack];
  for (let at = 0; at < bytes.length; ) {
    const name = String.fromCharCode(...bytes.subarray(at, at + 4)).replace(/\0+$/, "");
    const n = view.getUint32(at + 4, true);
    const size = bytes[at + 8]!;
    at += 12;
    // stored low bytes first, then high bytes
    const raw = new Uint8Array(n * size);
    for (let b = 0; b < size; b++) for (let i = 0; i < n; i++) raw[i * size + b] = bytes[at + b * n + i]!;
    const signed = /[xyXY]$/.test(name);
    out.set(name, size === 4 ? new Uint32Array(raw.buffer) : signed ? new Int16Array(raw.buffer) : new Uint16Array(raw.buffer));
    at += Math.ceil((n * size) / 4) * 4;
  }
  return out;
}

export function mapSupported(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2")) && typeof DecompressionStream !== "undefined";
  } catch {
    return false;
  }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mean = (v: ArrayLike<number>, from: number, n: number) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += v[from + i]!;
  return s / n;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class MapEngine {
  private gl: WebGL2RenderingContext;
  private prog: Record<"ground" | "flat" | "road" | "node" | "tower" | "down" | "up" | "final", Program>;
  private full: WebGLVertexArrayObject;
  private roads: Record<"A" | "B" | "C" | "D", Roads>;
  private water: Shape;
  private limits: { line: Roads; fill: Shape }[];
  private towers: Shape;
  private float: boolean;
  private msaa: WebGLRenderbuffer | null = null;
  private depth: WebGLRenderbuffer | null = null;
  private msFbo: WebGLFramebuffer | null = null;
  private levels: { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number }[] = [];
  private aspect = 2;
  private time = 0;
  private run = 0;
  private flight: { from: View; to: View; t: number; sec: number; arc: number } | null = null;
  private on: number[];
  private turn = { x: 0, y: 0, tx: 0, ty: 0 };
  private sway = 0.6;
  private beacons: [number, number, number][] = [];
  view: View;
  focus: Slug | null = null;
  lit: Slug;

  constructor(
    private canvas: HTMLCanvasElement,
    pack: Pack,
    lit: Slug,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    this.float = Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
    const p = (v: string, f: string) => makeProgram(gl, v, f);
    this.prog = { ground: p(FULL_VS, GROUND_FS), flat: p(FLAT_VS, FLAT_FS), road: p(ROAD_VS, ROAD_FS), node: p(NODE_VS, NODE_FS), tower: p(TOWER_VS, TOWER_FS), down: p(FULL_VS, DOWN_FS), up: p(FULL_VS, UP_FS), final: p(FULL_VS, FINAL_FS) };
    this.full = gl.createVertexArray()!;
    this.roads = { A: this.road(pack, "A"), B: this.road(pack, "B"), C: this.road(pack, "C"), D: this.road(pack, "D") };
    this.water = this.shape(pack.get("WVx")!, pack.get("WVy")!, pack.get("WI")!);
    this.limits = cities.map((_, i) => ({ line: this.road(pack, `L${i}`), fill: this.shape(pack.get(`F${i}x`)!, pack.get(`F${i}y`)!, pack.get(`F${i}i`)!) }));
    this.towers = this.blocks(pack);
    this.lit = lit;
    this.on = cities.map((c) => (c.slug === lit ? 1 : 0));
    this.view = overview(this.aspect);
  }

  // ───────────── geometry ─────────────
  private buffer(loc: number, data: AllowSharedBufferSource, size: number, type: number, each: number, stride = 0, offset = 0) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, type, false, stride, offset);
    gl.vertexAttribDivisor(loc, each);
  }

  private road(pack: Pack, name: string): Roads {
    const { gl } = this;
    const [count, dx, dy] = [pack.get(`${name}n`)!, pack.get(`${name}x`)!, pack.get(`${name}y`)!];
    const seg = new Float32Array((dx.length - count.length) * 6);
    let [i, k, x, y] = [0, 0, 0, 0];
    for (let l = 0; l < count.length; l++) {
      let s = 0;
      const seed = (l * 7.31) % 97;
      for (let j = 0; j < count[l]!; j++, i++) {
        const [px, py] = [x, y];
        x += dx[i]! * STEP;
        y += dy[i]! * STEP;
        if (!j) continue;
        seg.set([px, py, x, y, s, seed], k);
        s += Math.hypot(x - px, y - py);
        k += 6;
      }
    }
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.buffer(0, seg, 4, gl.FLOAT, 1, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    gl.vertexAttribDivisor(1, 1);
    return { vao, n: seg.length / 6 };
  }

  private shape(x: ArrayLike<number>, y: ArrayLike<number>, index: ArrayLike<number>): Shape {
    const { gl } = this;
    const at = new Int16Array(x.length * 2);
    for (let i = 0; i < x.length; i++) at.set([x[i]!, y[i]!], i * 2);
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.buffer(0, at, 2, gl.SHORT, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    return { vao, n: index.length };
  }

  private blocks(pack: Pack): Shape {
    const { gl } = this;
    const [n, X, Y, H, T, I] = ["BN", "BX", "BY", "BH", "BT", "BI"].map((k) => pack.get(k)!) as [Uint16Array, Int16Array, Int16Array, Uint16Array, Uint16Array, Uint16Array];
    const v: number[] = [];
    let [p, t] = [0, 0];
    for (let b = 0; b < n.length; b++) {
      const h = H[b]! / 10;
      const seed = (b * 13.7) % 61;
      const at = (i: number) => [X[p + i]! / 2, Y[p + i]! / 2] as const;
      if (b < 6) this.beacons.push([mean(X, p, n[b]!) / 2, mean(Y, p, n[b]!) / 2, h]);
      let along = 0;
      for (let i = 0; i < n[b]!; i++) {
        const [a, c] = [at(i), at((i + 1) % n[b]!)];
        const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        const [nx, ny] = [(c[1] - a[1]) / len, -(c[0] - a[0]) / len];
        const q = [
          [a, 0, along],
          [c, 0, along + len],
          [c, h, along + len],
          [a, 0, along],
          [c, h, along + len],
          [a, h, along],
        ] as const;
        for (const [k, z, s] of q) v.push(k[0], k[1], z, nx, ny, s, seed);
        along += len;
      }
      for (let i = 0; i < T[b]!; i++) {
        const k = at(I[t + i]!);
        v.push(k[0], k[1], h, 0, 0, 0, seed);
      }
      p += n[b]!;
      t += T[b]!;
    }
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.buffer(0, new Float32Array(v), 3, gl.FLOAT, 0, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 20);
    return { vao, n: v.length / 7 };
  }

  // ───────────── size ─────────────
  resize(w: number, h: number, dpr: number) {
    const { gl, canvas } = this;
    const [W, H] = [Math.max(8, Math.round(w * dpr)), Math.max(8, Math.round(h * dpr))];
    const aspect = w / h;
    if (Math.abs(aspect - this.aspect) > 0.001 || !this.levels.length) {
      this.aspect = aspect;
      this.flight = null;
      this.view = this.focus ? stop(this.focus, aspect) : overview(aspect);
    }
    if (canvas.width === W && canvas.height === H && this.levels.length) return;
    canvas.width = W;
    canvas.height = H;
    this.drop();
    const [inner, type] = this.float ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    this.msFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFbo);
    this.msaa = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.msaa);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, inner, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msaa);
    this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    for (let i = 0; i < 7; i++) {
      const [lw, lh] = [Math.max(2, W >> i), Math.max(2, H >> i)];
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, lw, lh, 0, gl.RGBA, type, null);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ] as const)
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.levels.push({ tex, fbo, w: lw, h: lh });
    }
  }
  private drop() {
    const { gl } = this;
    for (const l of this.levels) {
      gl.deleteTexture(l.tex);
      gl.deleteFramebuffer(l.fbo);
    }
    this.levels = [];
    gl.deleteRenderbuffer(this.msaa);
    gl.deleteRenderbuffer(this.depth);
    gl.deleteFramebuffer(this.msFbo);
  }

  // ───────────── moving around ─────────────
  /** Fly to a city, or back out to the whole metro. */
  go(slug: Slug | null, light: Slug) {
    this.lit = light;
    if (slug === this.focus && !this.flight) return;
    this.focus = slug;
    const from = { ...this.view };
    const to = slug ? stop(slug, this.aspect) : overview(this.aspect);
    // turn the short way round
    while (to.head - from.head > 180) to.head -= 360;
    while (to.head - from.head < -180) to.head += 360;
    this.turn.tx = this.turn.ty = 0;
    const far = Math.hypot(to.x - from.x, to.y - from.y) / Math.max(from.d, to.d);
    this.flight = { from, to, t: 0, sec: 1.7 + Math.min(1.4, far * 0.9 + Math.abs(Math.log(to.d / from.d)) * 0.35), arc: Math.min(1.1, far * 0.8) };
  }
  look(x: number, y: number) {
    this.turn.tx = x;
    this.turn.ty = y;
  }
  /** Where the camera is: the view, a slow sway, and the visitor's own nudge. */
  private now(): View {
    const { view: v, turn, sway, time } = this;
    return { ...v, head: v.head + turn.x * 16 + Math.sin(time * 0.11) * 2.2 * sway, pitch: Math.max(8, Math.min(80, v.pitch + turn.y * 9 + Math.sin(time * 0.083) * 0.8 * sway)) };
  }
  get moving() {
    return Boolean(this.flight);
  }

  update(dt: number) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    const f = this.flight;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.sec);
      const k = ease(f.t);
      const [a, b] = [f.from, f.to];
      const d = Math.exp(mix(Math.log(a.d), Math.log(b.d), k)) * (1 + f.arc * Math.sin(Math.PI * k));
      // move over the ground in step with the zoom, so the target grows steadily
      const g = Math.abs(a.d - b.d) < 1 ? k : mix(k, (d / (1 + f.arc * Math.sin(Math.PI * k)) - a.d) / (b.d - a.d), 0.75);
      this.view = { x: mix(a.x, b.x, g), y: mix(a.y, b.y, g), d, pitch: mix(a.pitch, b.pitch, k), head: mix(a.head, b.head, k) };
      if (f.t >= 1) this.flight = null;
    }
    const e = 1 - Math.exp(-dt * 4);
    this.turn.x += (this.turn.tx - this.turn.x) * e;
    this.turn.y += (this.turn.ty - this.turn.y) * e;
    cities.forEach((c, i) => (this.on[i]! += ((c.slug === this.lit ? 1 : 0) - this.on[i]!) * (1 - Math.exp(-dt * 3))));
    this.sway += ((this.focus ? 1 : 0.6) - this.sway) * (1 - Math.exp(-dt));
    this.run += dt * this.view.d * 0.016;
  }

  // ───────────── drawing ─────────────
  draw(): (x: number, y: number) => [number, number, number] {
    const { gl, canvas, prog } = this;
    const [W, H] = [canvas.width, canvas.height];
    const v = this.now();
    const cam = camera(v, this.aspect);
    const focal = (cam.scale * H) / 2; // pixels per metre at one metre
    const dpr = W / Math.max(1, canvas.clientWidth);
    const haze = (u: ReturnType<Program["use"]>) => {
      u.f("uEye", ...(cam.eye as unknown as [number, number, number]));
      u.f("uDist", v.d);
      u.f("uMid", 3500, -4500);
    };
    const wide = Math.min(1, Math.max(0, Math.log(v.d / 3500) / Math.log(12))); // 0 over downtown, 1 for the whole metro
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFbo);
    gl.viewport(0, 0, W, H);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    let u = prog.ground.use();
    haze(u);
    const [p, h] = [(v.pitch * Math.PI) / 180, (v.head * Math.PI) / 180];
    u.f("uFwd", Math.sin(h) * Math.sin(p), Math.cos(h) * Math.sin(p), -Math.cos(p));
    u.f("uRight", Math.cos(h), -Math.sin(h), 0);
    u.f("uUp", Math.sin(h) * Math.cos(p), Math.cos(h) * Math.cos(p), Math.sin(p));
    const tan = Math.tan((FOV * Math.PI) / 360);
    u.f("uTan", tan * this.aspect, tan);
    u.f("uSky", 1 - wide);
    u.f("uPage", ...(PAGE as [number, number, number]));
    u.v4("uTown", cities.flatMap((c, i) => [c.at[0], c.at[1], GLOW[i]![0], (GLOW[i]![1] + this.on[i]! * 0.25) * (0.35 + 0.65 * wide)]));
    gl.bindVertexArray(this.full);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    u = prog.flat.use();
    haze(u);
    u.m4("uVP", cam.m);
    u.f("uStep", STEP);
    u.f("uTime", this.time);
    u.f("uWater", 0);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    this.limits.forEach((l, i) => {
      if (this.on[i]! < 0.01) return;
      u.f("uColor", 0.05, 0.016, 0.003, this.on[i]! * wide * wide);
      gl.bindVertexArray(l.fill.vao);
      gl.drawElements(gl.TRIANGLES, l.fill.n, gl.UNSIGNED_INT, 0);
    });
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    u.f("uWater", 1);
    u.f("uColor", 0.004 + 0.005 * wide, 0.030 + 0.050 * wide, 0.042 + 0.060 * wide, 1);
    gl.bindVertexArray(this.water.vao);
    gl.drawElements(gl.TRIANGLES, this.water.n, gl.UNSIGNED_INT, 0);

    // roads: brightest wins, so crossings and joints stay even
    gl.blendEquation(gl.MAX);
    u = prog.road.use();
    haze(u);
    u.m4("uVP", cam.m);
    u.f("uPx", W, H);
    u.f("uNear", cam.near);
    u.f("uFocal", focal);
    u.f("uRun", this.run % 1e7);
    const line = (r: Roads, size: [number, number, number, number], color: [number, number, number], glow: number, flow = 0, dots = 0) => {
      u.f("uSize", size[0], size[1] * dpr, size[2] * dpr, size[3] * dpr);
      u.f("uColor", ...color);
      u.f("uGlow", glow);
      u.f("uFlow", flow);
      u.f("uDots", dots);
      gl.bindVertexArray(r.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r.n);
    };
    const [k, n] = [0.30 + 0.70 * wide, 1 - wide];
    line(this.roads.D, [8, 0.85, 3, 1.2], [0.035 + 0.030 * wide, 0.060 + 0.085 * wide, 0.080 + 0.100 * wide], 0, 0, 0.55);
    line(this.roads.C, [11, 0.85, 4.5, 1.5], [0.28 * k, 0.110 * k, 0.040 * k], 0, 0.25 * n, 0.7);
    line(this.roads.B, [15, 0.95, 6, 2.2], [0.62 * k, 0.185 * k, 0.040 * k], 0.1, 0.16 + 0.6 * n, 0.8 * n);
    this.limits.forEach((l, i) => {
      const on = this.on[i]! * (0.25 + 0.75 * wide);
      if (on > 0.01) line(l.line, [20, 1, 2, 5], [0.62 * on, 0.18 * on, 0.04 * on], 0.35, 0.22 * on);
    });
    line(this.roads.A, [15, 1.7, 8, 5], [0.98 * k, 0.275 * k, 0.042 * k], 0.2, 1, 0.9 * n);

    if (v.d < 42000) {
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      u = prog.tower.use();
      haze(u);
      u.m4("uVP", cam.m);
      u.f("uTime", this.time);
      u.f("uGrow", Math.min(1, Math.max(0.02, (42000 - v.d) / 16000)) * 1.2);
      gl.bindVertexArray(this.towers.vao);
      gl.drawArrays(gl.TRIANGLES, 0, this.towers.n);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
    }

    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    u = prog.node.use();
    u.m4("uVP", cam.m);
    u.f("uPx", W, H);
    gl.bindVertexArray(this.full);
    // aviation lights on the tallest roofs
    if (v.d < 9000)
      this.beacons.forEach(([x, y, z], i) => {
        const b = Math.max(0, Math.sin(this.time * 2.1 + i * 1.9)) ** 3 + 0.12;
        u.f("uAt", x, y, z * 1.2 + 3);
        u.f("uSize", 13 * dpr);
        u.f("uStar", 0);
        u.f("uColor", 1.7 * b, 0.08 * b, 0.04 * b);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    cities.forEach((c, i) => {
      const on = this.on[i]!;
      const s = Math.max(0, wide * 1.12 - 0.12) * (0.75 + 0.45 * on + (i ? 0 : 0.35));
      if (s < 0.01) return;
      u.f("uAt", ...c.at, 0);
      u.f("uSize", 46 * dpr * s);
      u.f("uStar", on * 0.9 * wide + (i ? 0 : 0.35 * wide));
      u.f("uColor", 1.0 * s, 0.56 * s, 0.28 * s);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    // glow
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msFbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.levels[0]!.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (to: { fbo: WebGLFramebuffer; w: number; h: number } | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
      gl.viewport(0, 0, to ? to.w : W, to ? to.h : H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    u = prog.down.use();
    for (let i = 1; i < 7; i++) {
      const src = this.levels[i - 1]!;
      u.tex("uPic", 0, src.tex);
      u.f("uT", 1 / src.w, 1 / src.h);
      u.f("uFirst", i === 1 ? 1 : 0);
      pass(this.levels[i]!);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    u = prog.up.use();
    for (let i = 6; i > 1; i--) {
      const src = this.levels[i]!;
      u.tex("uPic", 0, src.tex);
      u.f("uT", 1 / src.w, 1 / src.h);
      u.f("uGain", 0.82);
      pass(this.levels[i - 1]!);
    }
    gl.disable(gl.BLEND);
    u = prog.final.use();
    u.tex("uPic", 0, this.levels[0]!.tex);
    u.tex("uGlow", 1, this.levels[1]!.tex);
    u.f("uPage", ...(PAGE as [number, number, number]));
    u.f("uBloom", 0.27 + 0.15 * wide);
    u.f("uTime", this.time);
    pass(null);
    return (x, y) => project(cam.m, x, y);
  }

  dispose() {
    this.drop();
    for (const p of Object.values(this.prog)) p.dispose();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
