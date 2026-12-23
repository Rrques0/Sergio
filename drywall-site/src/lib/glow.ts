import { makeProgram, type Program, type Uniforms } from "./gl";

/** Draw target with smooth edges, depth, and a soft glow around whatever is bright. Shared by the night map and the blueprint scenes. */

export const FULL_VS = `#version 300 es
precision highp float; out vec2 v;
void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }`;

const DOWN_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uPic; uniform vec2 uT; uniform float uCut;
void main(){ vec3 a = texture(uPic, v + uT * vec2(-0.5, -0.5)).rgb, b = texture(uPic, v + uT * vec2(0.5, -0.5)).rgb, c = texture(uPic, v + uT * vec2(-0.5, 0.5)).rgb, d = texture(uPic, v + uT * vec2(0.5, 0.5)).rgb; vec3 e = (a + b + c + d) * 0.25;
  if (uCut > 0.0) { float l = max(e.r, max(e.g, e.b)); e *= max(0.0, l - uCut) / max(l, 1e-4); e = min(e, vec3(3.0)); } o = vec4(e, 1.0); }`;
const UP_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uPic; uniform vec2 uT;
void main(){ vec3 c = texture(uPic, v).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 k = vec2(i & 1, i >> 1) * 2.0 - 1.0; c += texture(uPic, v + uT * k).rgb; c += texture(uPic, v + uT * (i < 2 ? vec2(k.x, 0.0) : vec2(0.0, k.x))).rgb * 2.0; } o = vec4(c / 16.0 * 0.82, 1.0); }`;

type Level = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

export class GlowTarget {
  private levels: Level[] = [];
  private color: WebGLRenderbuffer | null = null;
  private depth: WebGLRenderbuffer | null = null;
  private fbo: WebGLFramebuffer | null = null;
  private down: Program;
  private up: Program;
  private final: Program;
  private vao: WebGLVertexArrayObject;
  private float: boolean;

  /** finalFs gets uPic (the scene) and uGlow, and writes the screen. */
  constructor(
    private gl: WebGL2RenderingContext,
    finalFs: string,
    private cut = 0.16,
  ) {
    this.float = Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
    this.down = makeProgram(gl, FULL_VS, DOWN_FS);
    this.up = makeProgram(gl, FULL_VS, UP_FS);
    this.final = makeProgram(gl, FULL_VS, finalFs);
    this.vao = gl.createVertexArray()!;
  }

  get empty() {
    return !this.levels.length;
  }

  resize(W: number, H: number) {
    const { gl } = this;
    this.drop();
    const [inner, type] = this.float ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    this.color = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.color);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, inner, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.color);
    this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    for (let i = 0; i < 7; i++) {
      const [w, h] = [Math.max(2, W >> i), Math.max(2, H >> i)];
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.levels.push({ tex, fbo, w, h });
    }
  }

  /** Everything drawn from here until finish() lands in the scene. */
  begin() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.levels[0]!.w, this.levels[0]!.h);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }

  finish(set: (u: Uniforms) => void) {
    const { gl, levels } = this;
    const { w: W, h: H } = levels[0]!;
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, levels[0]!.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (to: Level | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
      gl.viewport(0, 0, to ? to.w : W, to ? to.h : H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let u = this.down.use();
    for (let i = 1; i < 7; i++) {
      const src = levels[i - 1]!;
      u.tex("uPic", 0, src.tex);
      u.f("uT", 1 / src.w, 1 / src.h);
      u.f("uCut", i === 1 ? this.cut : 0);
      pass(levels[i]!);
    }
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    u = this.up.use();
    for (let i = 6; i > 1; i--) {
      const src = levels[i]!;
      u.tex("uPic", 0, src.tex);
      u.f("uT", 1 / src.w, 1 / src.h);
      pass(levels[i - 1]!);
    }
    gl.disable(gl.BLEND);
    u = this.final.use();
    u.tex("uPic", 0, levels[0]!.tex);
    u.tex("uGlow", 1, levels[1]!.tex);
    set(u);
    pass(null);
  }

  private drop() {
    const { gl } = this;
    for (const l of this.levels) {
      gl.deleteTexture(l.tex);
      gl.deleteFramebuffer(l.fbo);
    }
    this.levels = [];
    gl.deleteRenderbuffer(this.color);
    gl.deleteRenderbuffer(this.depth);
    gl.deleteFramebuffer(this.fbo);
  }

  dispose() {
    this.drop();
    this.down.dispose();
    this.up.dispose();
    this.final.dispose();
  }
}
