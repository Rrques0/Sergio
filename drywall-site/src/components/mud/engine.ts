import { makeProgram, type Program } from "@/lib/gl";
import rig from "./rig.json";
import { BLEND_FS, FULL_VS, LOAD_FS, STAMP_FS, STAMP_VS, VIEW_FS } from "./shaders";

/**
 * A wall you can mud. Drag the 6-inch knife: it levels what is under the blade, rolls ridges at both ends, and thick spots drip.
 * Everything is one height field on the graphics card, shaded with the lamps of the Blender scene the still pictures came from.
 */

export type MudImages = { wall: HTMLImageElement; height: HTMLImageElement; hand: HTMLImageElement; sleeve: HTMLImageElement };
type V2 = [number, number];
type Drip = { x: number; top: number; len: number; w: number; t: number; sec: number };
type Cue = { to: V2; down: boolean; speed: number; bead?: number };

const RAD = Math.PI / 180;
const [AX0, AX1, AZ0, AZ1] = rig.area as [number, number, number, number];
const AW = AX1 - AX0;
const AH = AZ1 - AZ0;
const PPI = rig.height.ppi;
const GW = Math.round(AW * PPI);
const GH = Math.round(AH * PPI);
const HALF = 3; // half of the 6-inch blade
const KNIFE0 = rig.knife * RAD;
const ARM0 = rig.sleeve * RAD;
const KNIFE_MIN = -100 * RAD;
const KNIFE_MAX = 4 * RAD;
export const SEAM = { x: -3.3, half: 3.9 };
const CELL = 0.5;
const CW = Math.ceil(AW / CELL);
const CH = Math.ceil(AH / CELL);

const lin = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const spin = (v: V2, a: number): V2 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function mudSupported(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    return Boolean(gl && (gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")) && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096);
  } catch {
    return false;
  }
}

export class MudEngine {
  private gl: WebGL2RenderingContext;
  private prog: Record<"load" | "stamp" | "blend" | "view", Program>;
  private tex: Record<"wall" | "hand" | "sleeve" | "ground" | "mud", WebGLTexture>;
  private fbo: Record<"ground" | "mud", WebGLFramebuffer>;
  private view: [number, number, number, number] = [-20, -10, 39, 17];
  private vao: WebGLVertexArrayObject;

  private at: V2 = [rig.edge[0]!, rig.edge[1]!];
  private want: V2 = [rig.edge[0]!, rig.edge[1]!];
  private knife = KNIFE0;
  private arm = ARM0;
  private lift = 0;
  private down = false;
  private near = false; // pointer is over the picture
  private touch = false;
  private S = 0;
  private fresh = true; // the next contact starts a new stroke
  private press0: V2 | null = null; // where the finger went down; the knife waits a moment to learn which way it is going
  private held = 0;
  private head: V2 = [0.8, -0.6];
  private seed = 1;
  private drips: Drip[] = [];
  private cues: Cue[] = [];
  private cueSpeed = 0;
  private load0 = 1;
  private press1 = 1; // how much mud is still pushed ahead; eased off at the end of a pull
  private cells = new Uint8Array(CW * CH);
  private dirty = true;
  private rest = 0;
  /** Fraction of the visible seam under fresh mud. */
  covered = 0;
  strokes = 0;
  steps = 12;

  constructor(
    private canvas: HTMLCanvasElement,
    private images: MudImages,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL2");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no float targets");
    this.gl = gl;
    this.prog = { load: makeProgram(gl, FULL_VS, LOAD_FS), stamp: makeProgram(gl, STAMP_VS, STAMP_FS), blend: makeProgram(gl, FULL_VS, BLEND_FS), view: makeProgram(gl, FULL_VS, VIEW_FS) };
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.tex = { wall: this.picture(images.wall, "wall"), hand: this.picture(images.hand, "cut"), sleeve: this.picture(images.sleeve, "cut"), ground: this.field(false), mud: this.field(true) };
    this.fbo = { ground: this.target(this.tex.ground), mud: this.target(this.tex.mud) };
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no float targets");
    this.loadStart();
  }

  // ───────────── set-up ─────────────
  private picture(img: HTMLImageElement, kind: "wall" | "cut" | "data") {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, kind === "cut");
    gl.texImage2D(gl.TEXTURE_2D, 0, kind === "wall" ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (kind === "cut") gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); // frames sit side by side with a small gap
    return t;
  }

  private field(mips: boolean) {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? 8 : 1, gl.R16F, GW, GH);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private target(t: WebGLTexture) {
    const { gl } = this;
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  }

  /** The swipe from the still picture, so the live wall takes over without a jump. */
  private loadStart() {
    const { gl } = this;
    const pic = this.picture(this.images.height, "data");
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.ground);
    gl.viewport(0, 0, GW, GH);
    const u = this.prog.load.use();
    u.tex("uPic", 0, pic);
    u.f("uTop", rig.height.top);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteTexture(pic);
    const path: V2[] = [[-14.6, -4.4], [-12, -0.9], [-8.4, 1.8], [-4, 3], [-0.2, 2.2], [2.6, 0.2]];
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i]!, path[i + 1]!];
      const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k <= 8; k++) this.mark([a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8], d);
    }
    this.dirty = true;
  }

  resize(w: number, h: number, dpr: number) {
    const { canvas } = this;
    this.steps = dpr < 0.9 ? 8 : 12; // a struggling device also gets shorter shadow marches
    const W = Math.max(2, Math.round(w * dpr));
    const H = Math.max(2, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    // same crop as an object-cover picture
    const base = window.matchMedia("(max-width: 639px)").matches ? rig.tall : rig.wide;
    const frame = base.px[0]! / base.px[1]!;
    const wide = w / h > frame;
    const vh = wide ? (base.h * frame * h) / w : base.h;
    const vw = wide ? base.h * frame : (base.h * w) / h;
    this.view = [base.mid[0]! - vw / 2, base.mid[1]! - vh / 2, vw, vh];
    this.count();
    this.dirty = true;
  }

  // ───────────── what the visitor does ─────────────
  private place(x: number, y: number): V2 {
    const r = this.canvas.getBoundingClientRect();
    const p: V2 = [this.view[0] + ((x - r.left) / r.width) * this.view[2], this.view[1] + (1 - (y - r.top) / r.height) * this.view[3]];
    if (this.touch) {
      p[0] -= 2.4; // keep the blade in sight, next to the finger
      p[1] += 1.7;
    }
    return [clamp(p[0], AX0 + 1.5, AX1 - 1.5), clamp(p[1], AZ0 + 1.5, AZ1 - 1.5)];
  }
  hover(x: number, y: number) {
    if (this.cues.length || this.down) return;
    this.touch = false;
    this.near = true;
    this.want = this.place(x, y);
  }
  press(x: number, y: number, touch: boolean) {
    this.cues = [];
    this.touch = touch;
    this.near = true;
    this.want = this.place(x, y);
    this.down = true;
    this.fresh = true;
    this.press0 = [...this.want];
    this.held = 0;
  }
  drag(x: number, y: number) {
    if (this.down && !this.cues.length) this.want = this.place(x, y);
  }
  release() {
    if (this.cues.length) return;
    this.down = false;
    this.endStroke();
  }
  leave() {
    this.near = false;
  }
  get busy() {
    return this.cues.length > 0;
  }

  /** Lets the crew do it: one pull, or as many as it takes to cover the seam. */
  play(whole: boolean) {
    const [x0, z0, w, h] = this.view;
    const left = Math.max(SEAM.x - SEAM.half - 3.4, x0 - 3);
    const right = Math.min(SEAM.x + SEAM.half + 3.2, x0 + w - 3);
    this.down = false;
    this.cues = [];
    const rows = whole ? Math.ceil((h - 1) / 5.2) : 1;
    for (let i = 0; i < rows; i++) {
      const z = whole ? z0 + h - 2.4 - (i * (h - 4.6)) / Math.max(1, rows - 1) : Math.max(z0 + 2.6, -5.6);
      if (whole && this.rowDone(z)) continue;
      const bow = whole ? 0.5 : 0.9;
      const end = right + (Math.random() * 2 - 1) * 0.9; // no two pulls stop at the same spot
      const lean = (Math.random() - 0.5) * 0.7;
      this.cues.push({ to: [left, z - bow], down: false, speed: whole ? 70 : 34 });
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        this.cues.push({ to: [left + (end - left) * t, z + bow * (Math.sin(t * Math.PI) - 1 + t * 0.9) + lean * t], down: true, speed: whole ? 34 : 17, bead: k >= 7 ? 0.12 : 1 });
      }
    }
    if (this.cues.length) this.cues.push({ to: [Math.min(right + 1.6, x0 + w - 2.5), whole ? z0 + h * 0.56 : clamp(this.cues[this.cues.length - 1]!.to[1] - 0.6, z0 + 2, z0 + h - 2)], down: false, speed: whole ? 30 : 16 });
    this.near = false;
  }
  private rowDone(z: number) {
    let n = 0;
    let c = 0;
    for (let x = SEAM.x - SEAM.half; x <= SEAM.x + SEAM.half; x += CELL)
      for (let dz = -2; dz <= 2; dz += CELL) {
        n++;
        c += this.cells[this.cell(x, z + dz)] ?? 0;
      }
    return c / n > 0.94;
  }

  clear() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.ground);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.drips = [];
    this.cues = [];
    this.down = false;
    this.cells.fill(0);
    this.strokes = 0;
    this.count();
    this.dirty = true;
  }

  // ───────────── bookkeeping: how much of the seam is covered ─────────────
  private cell(x: number, z: number) {
    return clamp(Math.floor((z - AZ0) / CELL), 0, CH - 1) * CW + clamp(Math.floor((x - AX0) / CELL), 0, CW - 1);
  }
  private mark(c: V2, dir: number) {
    const e: V2 = [-Math.sin(dir), Math.cos(dir)];
    for (let u = -HALF + 0.15; u <= HALF - 0.14; u += 0.33) this.cells[this.cell(c[0] + e[0] * u, c[1] + e[1] * u)] = 1;
  }
  private count() {
    const [x0, z0, w, h] = this.view;
    let n = 0;
    let c = 0;
    for (let x = Math.max(SEAM.x - SEAM.half, x0 + 0.3); x <= Math.min(SEAM.x + SEAM.half, x0 + w - 0.3); x += CELL)
      for (let z = Math.max(z0, AZ0) + 0.3; z <= Math.min(z0 + h, AZ1) - 0.3; z += CELL) {
        n++;
        c += this.cells[this.cell(x, z)]!;
      }
    this.covered = n ? c / n : 0;
  }

  // ───────────── motion ─────────────
  private endStroke() {
    if (!this.fresh && this.S > 2) this.strokes++;
    this.fresh = true;
    this.S = 0;
    this.count();
  }

  private stamp(c: V2, dir: V2, step: number, heap: number) {
    const { gl } = this;
    const e: V2 = [-Math.sin(this.knife), Math.cos(this.knife)];
    this.press1 += ((this.cues[0]?.bead ?? 1) - this.press1) * (1 - Math.exp(-step * 1.5));
    const load = (0.62 + 0.38 * Math.exp(-this.S / 34)) * (0.45 + 0.55 * this.press1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.ground);
    gl.viewport(0, 0, GW, GH);
    const u = this.prog.stamp.use();
    u.f("uArea", AX0, AZ0, 1 / AW, 1 / AH);
    u.f("uC", c[0], c[1]);
    u.f("uE", e[0], e[1]);
    u.f("uD", dir[0], dir[1]);
    u.f("uStep", step);
    u.f("uS", this.S);
    u.f("uHalf", HALF);
    u.f("uLoad", load);
    u.f("uLoad0", step ? this.load0 : load);
    this.load0 = load;
    u.f("uSeed", this.seed);
    u.f("uHeap", heap);
    u.f("uBead", this.press1);
    u.f("uReach", HALF + 0.8, heap > 0 ? 3 : step + 0.8, heap > 0 ? 2 : 0.9, 0);
    if (!heap) {
      u.i("uPass", 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    u.i("uPass", 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
    this.mark(c, this.knife);
    this.wipe(c, e);
    this.dirty = true;
  }

  /** The blade takes running drips with it; what hangs above the blade stays. */
  private wipe(c: V2, e: V2) {
    for (const d of this.drips) {
      const u = Math.abs(e[0]) > 0.12 ? (d.x - c[0]) / e[0] : clamp((d.top - d.len / 2 - c[1]) * Math.sign(e[1]), -HALF, HALF);
      if (Math.abs(u) > HALF || Math.abs(c[0] + e[0] * u - d.x) > 0.3) continue;
      const z = c[1] + e[1] * u;
      if (z > d.top + 0.3 || z < d.top - d.len - 0.2) continue;
      d.len = Math.max(0, d.top - z - 0.25);
      if (d.len < 0.3) d.t = 1e3; // gone
    }
    this.drips = this.drips.filter((d) => d.t < 1e3);
  }

  private runDown(c: V2, dir: V2) {
    // thick mud sags: a few drips from the underside of the first heap (an ellipse behind the blade)
    const e: V2 = [-Math.sin(this.knife), Math.cos(this.knife)];
    const d = spin(e, -Math.PI / 2);
    const [A, B] = [HALF, 1.25];
    const mid: V2 = [c[0] - dir[0] * 0.7, c[1] - dir[1] * 0.7];
    const reach = Math.hypot(A * e[0], B * d[0]);
    const n = reach < 1.8 ? 1 + Math.floor(Math.random() * 1.6) : 1 + Math.floor(Math.random() * 2.6);
    for (let i = 0; i < n && this.drips.length < 8; i++) {
      const x = (((i + 0.5 + (Math.random() - 0.5) * 0.6) / n) * 2 - 1) * reach * 0.72;
      const a = (e[1] / A) ** 2 + (d[1] / B) ** 2;
      const b = ((e[0] * e[1]) / A ** 2 + (d[0] * d[1]) / B ** 2) * x;
      const k = ((e[0] / A) ** 2 + (d[0] / B) ** 2) * x * x - 1;
      const low = (-b - Math.sqrt(Math.max(0, b * b - a * k))) / a;
      this.drips.push({ x: mid[0] + x, top: mid[1] + low + 0.25, len: 0.9 + Math.random() * 2.4, w: 0.11 + Math.random() * 0.075, t: -0.25 - Math.random() * 0.8, sec: 1.8 + Math.random() * 1.6 });
    }
  }

  private setDown(c: V2) {
    this.seed = Math.random() * 400;
    this.S = 0;
    this.press1 = 1;
    const gap: V2 = [this.want[0] - c[0], this.want[1] - c[1]];
    const g = Math.hypot(gap[0], gap[1]);
    const next = this.cues[0];
    if (next) this.head = [next.to[0] - c[0], next.to[1] - c[1]];
    else if (g > 0.4) this.head = [gap[0] / g, gap[1] / g];
    else this.head = spin([1, 0], this.knife);
    const m = Math.hypot(this.head[0], this.head[1]) || 1;
    this.head = [this.head[0] / m, this.head[1] / m];
    this.stamp(c, this.head, 0, 0.75 + Math.random() * 0.3);
    if (Math.random() < 0.8) this.runDown(c, this.head);
    this.fresh = false;
  }

  /** Moves everything forward. Returns true while there is something left to animate. */
  update(dt: number): boolean {
    dt = Math.min(dt, 0.05);
    let limit = 120;
    const cue = this.cues[0];
    if (cue) {
      this.want = cue.to;
      this.cueSpeed += (cue.speed - this.cueSpeed) * Math.min(1, dt * 7);
      limit = this.cueSpeed;
      if (cue.down !== this.down) {
        if (this.down) this.endStroke();
        this.down = cue.down;
        if (cue.down) this.fresh = true;
      }
    }
    // raise or lower the knife
    const far = Math.hypot(this.want[0] - this.at[0], this.want[1] - this.at[1]);
    let waiting = false;
    if (this.down && this.fresh && !cue && this.press0) {
      // swing the blade square to the pull before it touches the wall
      this.held += dt;
      const go: V2 = [this.want[0] - this.press0[0], this.want[1] - this.press0[1]];
      const m = Math.hypot(go[0], go[1]);
      if (m > 0.35) {
        this.head = [go[0] / m, go[1] / m];
        this.steer(dt * 30);
      }
      waiting = (m < 0.35 && this.held < 0.22) || Math.hypot(this.press0[0] - this.at[0], this.press0[1] - this.at[1]) > 0.5 || (m > 0.35 && Math.abs(this.knife - this.angle()) > 0.2);
      if (!waiting) this.press0 = null;
    }
    const goal = waiting ? this.press0! : this.want;
    const aim = this.down ? (waiting ? 0.8 : 0) : cue || (this.near && far > 0.05) ? 1 : this.near ? 0.75 : 0.35;
    this.lift += (aim - this.lift) * (1 - Math.exp(-dt * (this.down ? 26 : 9)));
    const contact = this.down && !waiting && this.lift < 0.3;

    // follow
    const k = 1 - Math.exp(-dt * (contact ? 20 : waiting ? 30 : 13));
    let mx = (goal[0] - this.at[0]) * (cue ? 1 : k);
    let mz = (goal[1] - this.at[1]) * (cue ? 1 : k);
    let len = Math.hypot(mx, mz);
    const max = limit * dt;
    if (len > max) {
      mx *= max / len;
      mz *= max / len;
      len = max;
    }
    const from: V2 = [...this.at];
    if (contact) {
      if (this.fresh) this.setDown(this.at);
      const n = Math.ceil(len / 0.28);
      for (let i = 1; i <= n && len > 0.004; i++) {
        const step = len / n;
        const c: V2 = [from[0] + (mx * i) / n, from[1] + (mz * i) / n];
        const d: V2 = [mx / len, mz / len];
        const blend = 1 - Math.exp(-step * 2.2);
        this.head = [this.head[0] + (d[0] - this.head[0]) * blend, this.head[1] + (d[1] - this.head[1]) * blend];
        this.steer(step);
        this.S += step;
        const m = Math.hypot(this.head[0], this.head[1]) || 1;
        this.stamp(c, [this.head[0] / m, this.head[1] / m], step, 0);
      }
    } else if (len > 0.001 && cue && !cue.down) {
      const next = this.cues[1];
      if (next) this.head = [next.to[0] - cue.to[0], next.to[1] - cue.to[1]];
      this.steer(len * 0.6);
    }
    this.at = [from[0] + mx, from[1] + mz];
    if (cue && Math.hypot(cue.to[0] - this.at[0], cue.to[1] - this.at[1]) < 0.12) {
      this.cues.shift();
      if (!this.cues.length) {
        if (this.down) this.endStroke();
        this.down = false;
        this.want = [...this.at];
      }
    }

    // the arm comes from the lower right and follows the knife loosely
    const dk = this.knife - KNIFE0;
    const arm = ARM0 + (dk > 0 ? 0.12 : 0.62) * dk + clamp((rig.edge[1]! - this.at[1]) * 0.02, -0.12, 0.2);
    const armOld = this.arm;
    this.arm += (arm - this.arm) * (1 - Math.exp(-dt * 9));

    let run = false;
    for (const d of this.drips) {
      d.t += dt;
      if (d.t < d.sec) run = true;
    }
    const moving = len > 0.0015 || Math.abs(aim - this.lift) > 0.004 || Math.abs(this.arm - armOld) > 0.0004;
    if (moving) this.dirty = true;
    this.rest = moving || run || this.down || this.cues.length ? 0 : this.rest + dt;
    if (contact) this.count();
    return this.rest < 0.4;
  }

  /** Best handle angle for the current pull: in line with it, within what a right wrist can do. */
  private angle() {
    const go = Math.atan2(this.head[1], this.head[0]);
    let best = this.knife;
    let cost = 1e9;
    for (const a of [go, go + Math.PI]) {
      let w = wrap(a);
      if (w > Math.PI / 2 + 0.6) w -= 2 * Math.PI;
      const c = clamp(w, KNIFE_MIN, KNIFE_MAX);
      const s = Math.abs(w - c) * 2 + Math.abs(c - this.knife);
      if (s < cost) {
        cost = s;
        best = c;
      }
    }
    return best;
  }
  private steer(step: number) {
    this.knife += (this.angle() - this.knife) * (1 - Math.exp(-step * 0.55));
  }

  // ───────────── drawing ─────────────
  private frames(turns: number[], delta: number): V3 {
    const d = delta / RAD;
    const x = clamp((d - turns[0]!) / (turns[1]! - turns[0]!), 0, turns.length - 1);
    const i = Math.min(Math.floor(x), turns.length - 2);
    return [i, i + 1, x - i];
  }

  /** Draws only when something changed. */
  draw() {
    if (!this.dirty && !this.drips.length) return;
    const { gl, canvas } = this;
    // drips that have stopped become part of the wall
    const live = this.drips.filter((d) => d.t < d.sec);
    const done = this.drips.filter((d) => d.t >= d.sec);
    const shape = (d: Drip) => {
      const t = clamp(d.t / d.sec, 0, 1);
      return [d.x, d.top, Math.max(0.05, d.len * (1 - (1 - t) ** 2.4)), d.w * Math.min(1, 0.4 + t * 3)];
    };
    const blend = (fbo: WebGLFramebuffer, src: WebGLTexture, list: Drip[]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, GW, GH);
      const u = this.prog.blend.use();
      u.tex("uMud", 0, src);
      u.f("uArea", AX0, AZ0, 1 / AW, 1 / AH);
      u.f("uTexel", 1 / GW, 1 / GH);
      const on = list.filter((d) => d.t > 0).slice(0, 8);
      u.i("uDrips", on.length);
      if (on.length) u.v4("uDrip", on.flatMap(shape));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    blend(this.fbo.mud, this.tex.ground, [...live, ...done]);
    if (done.length) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.mud);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.ground);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, GW, GH);
      this.drips = live;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.mud);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const u = this.prog.view.use();
    const { hand, sleeve } = rig.parts;
    const dk = this.knife - KNIFE0;
    const da = this.arm - ARM0;
    u.tex("uMud", 0, this.tex.mud);
    u.tex("uWall", 1, this.tex.wall);
    u.tex("uHand", 2, this.tex.hand);
    u.tex("uArm", 3, this.tex.sleeve);
    u.f("uView", ...this.view);
    u.f("uArea", AX0, AZ0, 1 / AW, 1 / AH);
    u.f("uTexel", 1 / GW, 1 / GH);
    u.f("uC", ...this.at);
    u.f("uLift", this.lift);
    u.f("uTurn", this.knife, dk, this.arm, da);
    u.f("uHandBox", ...(hand.box as [number, number, number, number]));
    u.f("uArmBox", ...(sleeve.box as [number, number, number, number]));
    u.f("uHandSheet", hand.frame[0]!, hand.frame[1]!, hand.sheet[0]!, hand.sheet[1]!);
    u.f("uArmSheet", sleeve.frame[0]!, sleeve.frame[1]!, sleeve.sheet[0]!, sleeve.sheet[1]!);
    u.f("uHandMix", ...this.frames(hand.turn, dk));
    u.f("uArmMix", ...this.frames(sleeve.turn, da));
    u.f("uWrist", rig.wrist[0]!, rig.wrist[1]!);
    // the arm in space, for its shadow
    const [wrist, fore, elbow, end] = rig.bones as [V3, V3, V3, V3];
    const w = spin([wrist[0], wrist[1]], dk);
    const along = (b: V3): V3 => {
      const v = spin([b[0] - wrist[0], b[1] - wrist[1]], da);
      return [w[0] + v[0], w[1] + v[1], b[2]];
    };
    const g = spin([1, 0], this.knife);
    u.v3("uBone", [g[0] * 6.4, g[1] * 6.4, 4.1, w[0], w[1], wrist[2], ...along(fore), ...along(elbow), ...along(end)]);
    // key lamp, front fill, warm kicker
    const lamps = ["key", "fill", "warm"].map((n) => rig.lamps.find((l) => l[0] === n) as Lamp);
    const point = (p: V3): V3 => [p[0], p[2], -p[1]];
    const K = 1 / Math.PI ** 2;
    u.v3("uLampAt", lamps.flatMap((l) => point(l[1])));
    u.v3("uLampAim", lamps.flatMap((l) => {
      const [a, b] = [point(l[1]), point(l[2])];
      const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const m = Math.hypot(...v);
      return v.map((c) => c / m);
    }));
    u.v3("uLampColor", lamps.flatMap((l) => lin(l[4]).map((c) => c * l[3] * K)));
    u.v3("uSky", lin(rig.sky[0] as string).map((c) => c * (rig.sky[1] as number)));
    const key = point(lamps[0]![1]);
    const dist = (p: V2) => (p[0] + 6 - key[0]) ** 2 + (p[1] - key[1]) ** 2 + (key[2] - 4) ** 2;
    u.f("uGain", clamp((dist([rig.edge[0]!, rig.edge[1]!]) / dist(this.at)) ** 0.3, 0.88, 1.2));
    u.i("uSteps", this.steps);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.dirty = false;
  }

  dispose() {
    const { gl } = this;
    for (const t of Object.values(this.tex)) gl.deleteTexture(t);
    for (const f of Object.values(this.fbo)) gl.deleteFramebuffer(f);
    for (const p of Object.values(this.prog)) p.dispose();
    gl.deleteVertexArray(this.vao);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

type V3 = [number, number, number];
type Lamp = [string, V3, V3, number, string, number];
