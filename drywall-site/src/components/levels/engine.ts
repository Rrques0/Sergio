import { makeProgram, type Program } from "@/lib/gl";
import data from "./levels.json";

/** A wall under a work light. Relief and color come from pipeline/levels.py; the light, paint and gloss are worked out per pixel. */

export type Finish = "raw" | "painted" | "peel";
export type Look = { level: number; angle: number; glossy: boolean; finish: Finish };
type Maps = { rel: WebGLTexture; col: WebGLTexture };

const VS = `#version 300 es
precision highp float; out vec2 v; void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D uRelA, uColA, uRelB, uColB, uPeel; uniform vec2 uWall; uniform vec4 uView; /* x0 z0 w h, inches */ uniform float uSeam, uMix, uRaw, uTex, uGloss, uAngle, uSwing; uniform vec4 uMacroA, uMacroB;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
vec2 grain(vec2 q){ float e = 0.35; return vec2(noise(q + vec2(e, 0.0)) - noise(q - vec2(e, 0.0)), noise(q + vec2(0.0, e)) - noise(q - vec2(0.0, e))); }
vec2 dec(vec2 e){ e = (e - 0.50196) * 2.0; return sign(e) * e * e * 0.35; }
/* slope of the slow joint shape: tapered board edges (x), and the crown left by the coats (y height, z width) */
float joint(vec4 m, float d){ float a = abs(d), t = clamp(a / 2.4, 0.0, 1.0); float s = m.x * 0.075 * 6.0 * t * (1.0 - t) / 2.4; s -= m.y * 2.0 * a / (m.z * m.z) * exp(-a * a / (m.z * m.z)); return s * sign(d); }
float ggx(float nh, float a){ float a2 = a * a, q = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * q * q); }
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 p = uView.xy + v * uView.zw, uv = p / uWall; vec3 ra = texture(uRelA, uv).rgb, rb = texture(uRelB, uv).rgb; vec3 ca = texture(uColA, uv).rgb, cb = texture(uColB, uv).rgb;
  float d = p.x - uSeam; vec2 s = mix(dec(ra.rg) + vec2(joint(uMacroA, d), 0.0), dec(rb.rg) + vec2(joint(uMacroB, d), 0.0), uMix); float mud = mix(ra.b, rb.b, uMix); vec3 bare = mix(ca, cb, uMix);
  /* paint fills the finest grain and adds its own roller stipple */
  vec2 nap = (grain(p * vec2(4.6, 7.8)) + 0.6 * grain(p.yx * vec2(15.0, 9.5) + 3.1).yx) * 0.0085 * (1.0 - mud); vec2 roll = grain(p * 9.0) * 0.0055; vec2 fuzz = vec2(noise(p * 34.0), noise(p * 34.0 + 7.7)) * 0.0045;
  vec2 peel = dec(texture(uPeel, p / 12.0).rg); s = mix(s * 0.92 + nap * 0.8 + roll, s + nap * 1.25 + fuzz, uRaw); s = mix(s, s * 0.35 + peel * 0.85, uTex);
  vec3 n = normalize(vec3(-s, 1.0)); vec2 mid = uView.xy + uView.zw * vec2(0.52, 0.48);
  float el = uAngle, far = 58.0; vec3 lamp = vec3(mid, 0.0) + far * vec3(-cos(el) * cos(uSwing), cos(el) * sin(uSwing), sin(el)); vec3 P = vec3(p, 0.0), L = lamp - P; float dist = length(L); L /= dist;
  vec3 aim = normalize(vec3(mid + vec2(6.0, -1.0), 0.0) - lamp); float cone = dot(-L, aim), beam = smoothstep(0.62, 0.90, cone) * 0.86 + 0.14 * smoothstep(0.2, 0.7, cone);
  float flat_ = sin(el), gain = 1.05 / pow(flat_ + 0.035, 0.80); float fall = pow(far / dist, 1.7); float nl = max(dot(n, L), 0.0);
  vec3 base = mix(vec3(0.775, 0.745, 0.695), bare, uRaw); vec3 warm = vec3(1.0, 0.85, 0.66), cool = vec3(0.30, 0.38, 0.52);
  vec3 c = base * (warm * nl * gain * fall * beam * 0.86 + cool * (0.055 + 0.05 * n.y) + warm * 0.018);
  /* gloss: the seam and the paper take paint differently, so they shine differently until a skim coat evens them out */
  float even = mix(uMacroA.w, uMacroB.w, uMix); float rough = mix(mix(0.62, 0.225, uGloss), 0.72, max(uRaw, 0.0)); rough *= mix(1.0 + 0.55 * (1.0 - mud), 1.0, even); rough = min(rough, 0.95);
  vec3 eye = vec3(mid + vec2(52.0, 4.0), 46.0), V = normalize(eye - P), Hh = normalize(V + L); float nh = max(dot(n, Hh), 0.0), nv = max(dot(n, V), 0.05), fr = 0.04 + 0.96 * pow(1.0 - max(dot(V, Hh), 0.0), 5.0);
  float spec = ggx(nh, rough * rough) * fr * nl / (4.0 * nv * max(nl, 0.05) + 0.2) * smoothstep(0.0, 0.05, nl);
  vec3 r = reflect(-V, n); vec2 w = r.xy / max(r.z, 0.02) - vec2(-0.95 / tan(el + 0.35), 0.10); float soft = 0.05 + rough * 0.55; vec2 win = smoothstep(vec2(0.34, 0.42) + soft, vec2(0.34, 0.42) - soft, abs(w)); float bar = 1.0 - 0.75 * smoothstep(0.035 + soft * 0.5, 0.0, min(abs(w.x), abs(w.y)));
  c += (warm * spec * 2.6 * fall * beam + vec3(0.85, 0.93, 1.0) * win.x * win.y * bar * 0.26 * fr / 0.06) * (1.0 - uRaw * 0.85) * mix(0.30, 1.0, uGloss);
  c *= 1.0 - 0.30 * smoothstep(0.55, 1.05, length((v - 0.5) * vec2(1.05, 1.0)) * 1.25); c = c * (1.0 + c * 0.10) / (1.0 + c * 0.42); o = vec4(enc(c) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

/** Relief files are gray, three pictures stacked: slope across, slope up, compound. This puts them back into one color texture. */
const SPLIT_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uPic;
void main(){ vec2 t = vec2(textureSize(uPic, 0)); vec2 p = vec2(v.x * t.x, v.y * t.y / 3.0); ivec2 i = ivec2(p); int h = int(t.y) / 3; o = vec4(texelFetch(uPic, i + ivec2(0, 2 * h), 0).r, texelFetch(uPic, i + ivec2(0, h), 0).r, texelFetch(uPic, i, 0).r, 1.0); }`;

/** taper left open, crown height, crown width (inches), how evenly the wall takes paint */
const MACRO = [
  [1, 0, 1, 0.25],
  [0.8, 0, 1, 0.2],
  [0.42, 0.006, 3, 0.15],
  [0.06, 0.013, 4.2, 0.1],
  [0, 0.016, 6.2, 0],
  [0, 0.004, 9, 1],
] as const;

export function wallSupported(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

export class WallEngine {
  private gl: WebGL2RenderingContext;
  private prog: Program;
  private split: Program;
  private maps = new Map<number, Maps>();
  private loading = new Map<number, Promise<void>>();
  private peel: WebGLTexture;
  private from = 4;
  private to = 4;
  private mix = 1;
  private now = { raw: 0, tex: 0, gloss: 0, angle: 0.16, swing: 0.42 };
  private aspect = 4 / 3;
  look: Look;
  swing = 0.42;

  constructor(
    private canvas: HTMLCanvasElement,
    private url: (name: string) => string,
    look: Look,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    this.prog = makeProgram(gl, VS, FS);
    this.split = makeProgram(gl, VS, SPLIT_FS);
    this.peel = this.blank();
    this.look = look;
    this.from = this.to = look.level;
    this.now = { raw: look.finish === "raw" ? 1 : 0, tex: look.finish === "peel" ? 1 : 0, gloss: look.glossy ? 1 : 0, angle: (look.angle * Math.PI) / 180, swing: this.swing };
  }

  private blank() {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255]));
    return t;
  }

  private async picture(name: string, color: boolean, repeat = false): Promise<WebGLTexture> {
    const img = new Image();
    img.src = this.url(name);
    await img.decode();
    const { gl } = this;
    let t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, color ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (!color) t = this.unstack(t, img.naturalWidth, img.naturalHeight / 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const edge = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }

  private unstack(src: WebGLTexture, w: number, h: number): WebGLTexture {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h);
    this.split.use().tex("uPic", 0, src);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f);
    gl.deleteTexture(src);
    gl.bindTexture(gl.TEXTURE_2D, t);
    return t;
  }

  /** Fetches one level's maps (once). */
  need(level: number): Promise<void> {
    let p = this.loading.get(level);
    if (!p) {
      p = Promise.all([this.picture(`rel${level}`, false), this.picture(`col${level}`, true)]).then(([rel, col]) => void this.maps.set(level, { rel, col }));
      this.loading.set(level, p);
      p.catch(() => this.loading.delete(level)); // ask again next time
    }
    return p;
  }
  async needPeel() {
    this.peel = await this.picture("peel", false, true);
  }

  resize(w: number, h: number, dpr: number) {
    this.aspect = w / h;
    this.canvas.width = Math.max(2, Math.round(w * dpr));
    this.canvas.height = Math.max(2, Math.round(h * dpr));
  }

  /** Eases everything toward the chosen look. True while something still moves. */
  update(dt: number): boolean {
    const { now, look } = this;
    if (look.level !== this.to && this.maps.has(look.level) && this.mix >= 1) {
      this.from = this.to;
      this.to = look.level;
      this.mix = 0;
    }
    let busy = look.level !== this.to && this.loading.has(look.level);
    if (this.mix < 1) {
      this.mix = Math.min(1, this.mix + dt / 0.45);
      busy = true;
    }
    const goal = { raw: look.finish === "raw" ? 1 : 0, tex: look.finish === "peel" ? 1 : 0, gloss: look.glossy ? 1 : 0, angle: (look.angle * Math.PI) / 180, swing: this.swing };
    for (const k of Object.keys(goal) as (keyof typeof goal)[]) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0004) busy = true;
      now[k] += d * (1 - Math.exp(-dt * 9));
    }
    return busy;
  }

  draw() {
    const [a, b] = [this.maps.get(this.from) ?? this.maps.get(this.to), this.maps.get(this.to)];
    if (!a || !b) return;
    const { gl, canvas, now } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const u = this.prog.use();
    u.tex("uRelA", 0, a.rel);
    u.tex("uColA", 1, a.col);
    u.tex("uRelB", 2, b.rel);
    u.tex("uColB", 3, b.col);
    u.tex("uPeel", 4, this.peel);
    const { width: W, height: H, seam } = data.wall;
    // cover, like a picture, but keep the joint in view
    const [w, h] = this.aspect > W / H ? [W, W / this.aspect] : [H * this.aspect, H];
    const x0 = Math.max(0, Math.min(W - w, seam + 5 - w / 2));
    u.f("uView", x0, (H - h) / 2, w, h);
    u.f("uWall", W, H);
    u.f("uSeam", seam);
    u.f("uMix", this.mix * this.mix * (3 - 2 * this.mix));
    u.f("uRaw", now.raw);
    u.f("uTex", now.tex);
    u.f("uGloss", now.gloss);
    u.f("uAngle", now.angle);
    u.f("uSwing", now.swing);
    u.v4("uMacroA", MACRO[this.from]!);
    u.v4("uMacroB", MACRO[this.to]!);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.prog.dispose();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
