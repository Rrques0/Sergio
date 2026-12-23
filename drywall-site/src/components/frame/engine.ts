import { makeProgram, type Program, type Uniforms } from "@/lib/gl";
import { GlowTarget } from "@/lib/glow";
import { board, BOX, D, dimensions, framing, LEVELS, RECT, SEG, STOREY, W, WALL, type Count, type Tag } from "./model";
import { EDGE_FS, EDGE_VS, FACE_FS, FACE_VS, FINAL_FS, LINE_FS, LINE_VS, SHEET_FS, SHEET_VS } from "./shaders";

/** Draws the sample building: it frames itself, turns under the finger, pulls apart by floor, and can be hung with board sheet by sheet. */

const FOV = (24 * Math.PI) / 180;
type Mesh = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
type Vec4 = [number, number, number, number];

export function frameSupported(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

export class FrameEngine {
  /** 0…1 the frame goes up; past 1 the dimension lines draw in */
  build = 0;
  /** 0…1 floors apart (goal) */
  open = 0;
  /** 0…1 board goes on */
  hang = 0;
  /** one floor on its own, or -1 for the whole building (goal) */
  pick = -1;
  turn = -0.72;
  tilt = 0.44;
  time = 0;
  readonly tags: Tag[];
  readonly counts: Count[];
  readonly pieces: number;

  private gl: WebGL2RenderingContext;
  private prog: Record<"face" | "edge" | "line" | "sheet", Program>;
  private target: GlowTarget;
  private sticks: Mesh;
  private dims: Mesh;
  private rects: Mesh | null = null;
  private segs: Mesh | null = null;
  private landed: { birth: number; net: number; level: number }[] = [];
  private aspect = 1.6;
  private dpr = 1;
  private at = { open: 0, turn: -0.72, tilt: 0.44, zoom: 1, show: [1, 1, 1, 1] as Vec4, lit: [1, 1, 1, 1] as Vec4, far: [0, 0, 0, 0] as Vec4 };

  constructor(
    private canvas: HTMLCanvasElement,
    private withBoard = false,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    const p = (vs: string, fs: string) => makeProgram(gl, vs, fs);
    this.prog = { face: p(FACE_VS, FACE_FS), edge: p(EDGE_VS, EDGE_FS), line: p(LINE_VS, LINE_FS), sheet: p(SHEET_VS, SHEET_FS) };
    this.target = new GlowTarget(gl, FINAL_FS, 0.62);
    const f = framing(withBoard);
    this.pieces = f.pieces;
    this.sticks = this.mesh(f.boxes, [3, 3, 3, 3], BOX);
    const d = dimensions();
    this.tags = d.tags;
    this.dims = this.mesh(d.segs, [3, 3, 3, 3], SEG);
    this.counts = [];
    if (withBoard) {
      const b = board();
      this.counts = b.counts;
      this.landed = b.sheets;
      this.rects = this.mesh(b.rects, [3, 3, 3, 3], RECT);
      this.segs = this.mesh(b.segs, [3, 3, 3, 3], SEG);
      this.build = 2;
    }
  }

  /** One record per instance, split into the given attribute sizes. */
  private mesh(data: Float32Array, sizes: number[], stride: number): Mesh {
    const { gl } = this;
    const vao = gl.createVertexArray()!;
    const buf = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let at = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, at * 4);
      gl.vertexAttribDivisor(i, 1);
      at += n;
    });
    gl.bindVertexArray(null);
    return { vao, buf, n: data.length / stride };
  }

  resize(w: number, h: number, dpr: number) {
    const [cw, ch] = [Math.max(8, Math.round(w * dpr)), Math.max(8, Math.round(h * dpr))];
    this.aspect = w / h;
    this.dpr = dpr;
    if (this.canvas.width === cw && this.canvas.height === ch && !this.target.empty) return;
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.target.resize(cw, ch);
  }

  /** Square feet of board on the wall right now, by floor. */
  hung(level = -1): number {
    return this.landed.reduce((n, s) => n + ((level < 0 || s.level === level) && s.birth + 0.02 < this.hang ? s.net : 0), 0);
  }

  /** Eases toward the goals. True while something is still on its way. */
  update(dt: number): boolean {
    const { at } = this;
    this.time += dt;
    let busy = false;
    const ease = (from: number, to: number, speed: number) => {
      const d = to - from;
      if (Math.abs(d) > 0.0008) busy = true;
      return from + d * (1 - Math.exp(-dt * speed));
    };
    at.open = ease(at.open, this.open, 5);
    at.turn = ease(at.turn, this.turn, 7);
    at.tilt = ease(at.tilt, this.tilt, 7);
    at.zoom = ease(at.zoom, this.pick >= 0 ? 0.72 : 1, 4.5);
    for (let g = 0; g < 4; g++) {
      const above = this.pick >= 0 && g > this.pick;
      at.show[g] = ease(at.show[g]!, above ? 0 : 1, 5);
      at.far[g] = ease(at.far[g]!, above ? 1 : 0, 4);
      at.lit[g] = ease(at.lit[g]!, this.pick >= 0 && g < this.pick ? 0.28 : 1, 5);
    }
    return busy;
  }

  /** Skips the easing: for stills. */
  settle() {
    for (let i = 0; i < 400; i++) this.update(0.05);
  }

  private camera() {
    const { at, aspect } = this;
    const spread = 84 * at.open;
    const tall = STOREY * (LEVELS - 1) + WALL + spread * (LEVELS - 1);
    const focus = this.pick >= 0 ? this.pick * STOREY + WALL * 0.35 : 0;
    const near = 1 - (at.zoom - 0.72) / 0.28; // 0 whole building … 1 one floor
    const ty = (tall / 2 - 18) * (1 - near) + (focus + spread * Math.max(0, this.pick)) * near;
    // fit: the box plus its dimension lines, by height on wide screens and by width on tall ones
    const wide = 268;
    const high = 0.5 * tall * Math.cos(at.tilt) + 232 * Math.sin(at.tilt) + 14;
    const half = Math.max(high * (1 - 0.28 * near), (wide * (1 + 0.03 * near)) / aspect);
    const dist = half / Math.tan(FOV / 2) + 130;
    const [st, ct, sp, cp] = [Math.sin(at.turn), Math.cos(at.turn), Math.sin(at.tilt), Math.cos(at.tilt)];
    const target = [W / 2, ty, D / 2] as const;
    const back = [st * cp, sp, ct * cp] as const;
    const eye = [target[0] + back[0] * dist, target[1] + back[1] * dist, target[2] + back[2] * dist] as const;
    const r = [ct, 0, -st] as const;
    const u = [-st * sp, cp, -ct * sp] as const;
    const s = 1 / Math.tan(FOV / 2);
    const [n, f] = [Math.max(60, dist - 700), dist + 800];
    const [a, b] = [(f + n) / (n - f), (2 * f * n) / (n - f)];
    const dot = (v: readonly number[]) => -(v[0]! * eye[0] + v[1]! * eye[1] + v[2]! * eye[2]);
    const m = [
      (r[0] * s) / aspect, u[0] * s, back[0] * a, -back[0],
      (r[1] * s) / aspect, u[1] * s, back[1] * a, -back[1],
      (r[2] * s) / aspect, u[2] * s, back[2] * a, -back[2],
      (dot(r) * s) / aspect, dot(u) * s, dot(back) * a + b, -dot(back),
    ];
    return { m, eye, span: [dist - 230, dist + 250] as const, spread };
  }

  /** Draws a frame. Returns where a spot in the building lands: 0…1 from the left and top. */
  draw() {
    const { gl, at, canvas, target } = this;
    const { m, eye, span, spread } = this.camera();
    const lift = at.far.map((v, g) => g * spread + v * 150) as Vec4;
    const [w, h] = [canvas.width, canvas.height];
    const set = (u: Uniforms) => {
      u.m4("uM", m);
      u.f("uEye", ...eye);
      u.v4("uLift", lift);
      u.v4("uShow", at.show);
      u.v4("uLit", at.lit);
      u.f("uHalf", w / 2, h / 2);
      u.f("uSpan", ...span);
      u.f("uBuild", this.build);
      u.f("uHang", this.hang);
      u.f("uPpi", h / 2 / Math.tan(FOV / 2));
      return u;
    };
    const px = 0.42 * this.dpr;
    target.begin();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.2, 3);
    set(this.prog.face.use());
    gl.bindVertexArray(this.sticks.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.sticks.n);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.rects && this.hang > 0) {
      set(this.prog.sheet.use());
      gl.bindVertexArray(this.rects.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.rects.n);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(false);
    const e = set(this.prog.edge.use());
    e.f("uWide", px);
    gl.bindVertexArray(this.sticks.vao);
    // what is behind shows through faintly, like a drawing
    gl.depthFunc(gl.GREATER);
    e.f("uGain", this.withBoard ? 0.05 : 0.085);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 72, this.sticks.n);
    gl.depthFunc(gl.LEQUAL);
    e.f("uGain", 0.8);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 72, this.sticks.n);
    const l = set(this.prog.line.use());
    l.f("uWide", px);
    l.f("uDims", this.build);
    if (this.segs && this.hang > 0) {
      gl.bindVertexArray(this.segs.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.segs.n);
    }
    gl.bindVertexArray(this.dims.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.dims.n);
    gl.depthMask(true);
    target.finish((u) => u.f("uBloom", this.withBoard ? 0.5 : 0.34));
    return (p: readonly number[], group = 0): [number, number] => {
      const [x, y, z] = [p[0]!, p[1]! + lift[group]!, p[2]!];
      const k = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
      return [((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / k) * 0.5 + 0.5, 0.5 - ((m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / k) * 0.5];
    };
  }

  dispose() {
    this.target.dispose();
    for (const p of Object.values(this.prog)) p.dispose();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
