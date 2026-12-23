/**
 * Shaders for the live mud wall.
 * Wall space is inches: x to the right, z up. Mud is a height field: inches of wet compound standing off the wall.
 * Light positions and strengths come from the same Blender scene that rendered the stills (rig.json).
 */

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

const NOISE = `
uint hash(uvec2 v){ v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return v.x; }
float rnd(ivec2 i){ return float(hash(uvec2(i + 32768))) / 4294967295.0; }
/* smooth noise, -1..1 */
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); ivec2 k = ivec2(i);
  return mix(mix(rnd(k), rnd(k + ivec2(1, 0)), f.x), mix(rnd(k + ivec2(0, 1)), rnd(k + ivec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
float fbm(vec2 p){ return (noise(p) + 0.5 * noise(p * 2.03 + 11.0) + 0.25 * noise(p * 4.1 + 23.0)) / 1.3; }
`;

/** Full-target triangle. */
export const FULL_VS = `${HEAD}
out vec2 v;
void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }`;

/** Loads the starting heights from the picture (stored as a square root). */
export const LOAD_FS = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uPic; uniform float uTop;
void main(){ vec2 t = 1.0 / vec2(textureSize(uPic, 0)); float h = 0.0, w = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float s = texture(uPic, v + vec2(x, y) * t).r, k = exp(-float(x * x + y * y) * 0.42); h += s * s * k; w += k; }
  o = vec4(h / w * uTop, 0.0, 0.0, 1.0); }`;

/** A box around the blade, in inches. */
export const STAMP_VS = `${HEAD}
uniform vec4 uArea; uniform vec2 uC, uE, uD; uniform vec4 uReach; /* half width, behind, ahead */
out vec2 p;
void main(){ vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = uC + uE * (k.x * 2.0 - 1.0) * uReach.x + uD * mix(-uReach.y, uReach.z, k.y);
  gl_Position = vec4((p - uArea.xy) * uArea.zw * 2.0 - 1.0, 0.0, 1.0); }`;

/**
 * One short pull of the knife. Two passes share this code:
 *   uPass 0 replaces what lies under the blade with a flat film (that is how a knife levels old mud),
 *   uPass 1 only ever adds: rolled ridges at both blade ends, the bead being pushed, the first heap.
 */
export const STAMP_FS = `${HEAD}
in vec2 p; out vec4 o;
uniform vec2 uC, uE, uD; uniform float uStep, uS, uHalf, uLoad, uLoad0, uSeed, uHeap, uBead; uniform int uPass;
${NOISE}
float cross2(vec2 a, vec2 b){ return a.x * b.y - a.y * b.x; }
void main(){
  vec2 q = p - uC; float k = cross2(uE, uD); k = (k < 0.0 ? -1.0 : 1.0) * max(abs(k), 0.35);
  float u = cross2(q, uD) / k, back = -cross2(uE, q) / k, s = uS - back;
  float load = mix(uLoad, uLoad0, clamp(back / max(uStep, 0.001), 0.0, 1.0));
  float e = uHalf + 0.17 * noise(vec2(s * 0.95, uSeed)) + 0.08 * noise(vec2(s * 3.4, uSeed + 3.0));
  float e2 = uHalf + 0.20 * noise(vec2(s * 1.05, uSeed + 7.0)) + 0.09 * noise(vec2(s * 3.7, uSeed + 9.0));
  float wander = 0.05 * noise(vec2(s * 0.35, uSeed + 5.0));
  float lines = 0.6 * noise(vec2((u + wander) * 11.0, uSeed + s * 0.03)) + noise(vec2((u + wander) * 3.8, uSeed + 20.0 + s * 0.02));
  float film = (0.100 + 0.013 * lines + 0.020 * fbm(p * 0.45 + uSeed) + 0.030 * cos(clamp(u / uHalf, -1.0, 1.0) * 1.5708)) * load;
  if (uPass == 0) {
    if (u > e - 0.06 || u < -e2 + 0.06 || back < 0.0 || back > uStep + 0.08 || s < 0.45) discard;
    o = vec4(film, 0.0, 0.0, 1.0); return;
  }
  float h = 0.0;
  if (back > -0.02 && back < uStep + 0.1 && s > 0.0) {
    float edge = u > 0.0 ? e - u : e2 + u;
    if (s < 1.0) h = film * sqrt(clamp(edge / 0.1, 0.0, 1.0)) * smoothstep(0.0, 0.35, s);
    float a1 = max(0.05, 0.185 + 0.110 * noise(vec2(s * 1.8, uSeed + 31.0)) + 0.055 * noise(vec2(s * 5.2, uSeed + 35.0))), w1 = 0.19 + 0.06 * noise(vec2(s * 1.6, uSeed + 33.0));
    float a2 = max(0.05, 0.215 + 0.120 * noise(vec2(s * 2.0, uSeed + 41.0)) + 0.060 * noise(vec2(s * 5.6, uSeed + 45.0))), w2 = 0.21 + 0.06 * noise(vec2(s * 1.6, uSeed + 43.0));
    float d1 = (u - e + 0.05) / w1, d2 = (u + e2 - 0.05) / w2;
    h = max(h, smoothstep(0.0, 0.7, s) * load * max(a1 * exp(-d1 * d1), a2 * exp(-d2 * d2)));
  }
  /* the bead rolling in front of the blade: the next pull flattens it, the last one leaves it standing */
  float side = clamp(1.0 - pow(abs(u) / uHalf, 6.0), 0.0, 1.0), b = (back + 0.20) / 0.15;
  if (back < 0.06) h = max(h, side * uLoad * uBead * (0.135 + 0.05 * noise(vec2(u * 1.4, s * 0.7 + uSeed))) * exp(-b * b) * smoothstep(0.2, 1.4, uS));
  if (uHeap > 0.0) {
    float a = -dot(q, uD) - 0.7, w = dot(q, uE), ang = atan(w / uHalf, a / 1.3);
    float r = length(vec2(w / (uHalf * 1.05), a / 1.35)) / (1.0 + 0.07 * sin(3.0 * ang + uSeed) + 0.05 * sin(7.0 * ang + 2.0 + uSeed) + 0.03 * sin(13.0 * ang));
    h = max(h, uHeap * 0.27 * sqrt(clamp(1.0 - pow(r, 2.6), 0.0, 1.0)) * (1.0 + 0.24 * fbm(p * 1.1 + uSeed) - 0.30 * exp(-w * w / 1.44)));
  }
  if (h < 0.002) discard;
  o = vec4(h, 0.0, 0.0, 1.0);
}`;

/** Softens the field a touch and adds the drips that are still running. */
export const BLEND_FS = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uMud; uniform vec4 uArea; uniform vec2 uTexel; uniform vec4 uDrip[8]; uniform int uDrips;
void main(){
  vec2 t = uTexel; float h = texture(uMud, v).r * 4.0 + (texture(uMud, v + vec2(t.x, 0.0)).r + texture(uMud, v - vec2(t.x, 0.0)).r + texture(uMud, v + vec2(0.0, t.y)).r + texture(uMud, v - vec2(0.0, t.y)).r) * 2.0
    + texture(uMud, v + t).r + texture(uMud, v - t).r + texture(uMud, v + vec2(t.x, -t.y)).r + texture(uMud, v + vec2(-t.x, t.y)).r; h /= 16.0;
  vec2 p = v / uArea.zw + uArea.xy;
  for (int i = 0; i < uDrips; i++) {
    vec4 d = uDrip[i]; float x = p.x - d.x, a = clamp((d.y - p.y) / d.z, 0.0, 1.0);
    if (abs(x) > 0.5 || p.y > d.y + 0.2 || p.y < d.y - d.z - 0.4) continue;
    float w = d.w * (0.62 + 0.25 * exp(-pow((a - 0.02) / 0.12, 2.0)) + 0.55 * exp(-pow((a - 0.94) / 0.075, 2.0))), u = (x - 0.05 * sin(p.y * 1.7)) / w;
    float body = p.y > d.y - d.z ? sqrt(max(0.0, 1.0 - u * u)) * w * 0.85 : 0.0;
    float tail = sqrt(max(0.0, 1.0 - dot(vec2(x, p.y - d.y + d.z), vec2(x, p.y - d.y + d.z)) / (d.w * d.w * 1.32))) * d.w * 0.95;
    h = max(h, max(body, tail));
  }
  o = vec4(h, 0.0, 0.0, 1.0);
}`;

/** The picture: pre-lit wall, mud shaded live under the same lamps, soft shadows of blade, hand and arm, then the two cut-outs on top. */
export const VIEW_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform vec4 uView, uArea; uniform vec2 uTexel; uniform sampler2D uMud, uWall, uHand, uArm;
uniform vec2 uC; uniform float uLift; uniform vec4 uTurn;      /* knife angle, its change from the rendered pose, the same two for the arm */
uniform vec4 uHandBox, uArmBox, uHandSheet, uArmSheet;         /* box: inches. sheet: frame w, frame h, sheet w, sheet h (pixels) */
uniform vec3 uHandMix, uArmMix;                                /* two lit frames and how far between them */
uniform vec2 uWrist; uniform vec3 uBone[5]; uniform float uGain;
uniform vec3 uLampAt[3], uLampAim[3], uLampColor[3], uSky; uniform int uSteps;
const float PAD = 8.0;
${NOISE}

vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toScreen(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
/* Khronos PBR Neutral, the tone curve the stills were made with */
vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off; float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
  float d = 0.24, top = 1.0 - d * d / (peak + d - 0.76); c *= top / peak; return mix(c, vec3(top), 1.0 - 1.0 / (0.15 * (peak - top) + 1.0)); }
vec3 unNeutral(vec3 c){ float y = min(c.r, min(c.g, c.b)); return c + (y < 0.04 ? 0.4 * sqrt(max(y, 0.0)) - y : 0.04); }
mat2 turn(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float mud(vec2 uv, float l){ return textureLod(uMud, uv, l).r; }

/* light of lamp i arriving at a point, before shadows */
vec3 lamp(int i, vec3 X, vec3 n, out vec3 l, out float nl){
  vec3 d = uLampAt[i] - X; float r2 = dot(d, d); l = d / sqrt(r2); float s = 0.1; nl = dot(n, l); nl = nl > s ? nl : max(nl + s, 0.0) * max(nl + s, 0.0) / (4.0 * s);
  return uLampColor[i] * (max(dot(-l, uLampAim[i]), 0.0) / (r2 * 0.00064516)); }

/* how much of the key lamp gets past a round bar */
float bar(vec3 p, vec3 l, vec3 a, vec3 b, float ra, float rb){
  vec3 ba = b - a, oa = p - a; float bb = dot(ba, ba), bl = dot(ba, l), bo = dot(ba, oa), lo = dot(l, oa);
  float s = clamp((bo - lo * bl) / max(bb - bl * bl, 1e-3), 0.0, 1.0), t = s * bl - lo; if (t <= 0.0) return 1.0;
  float d = length(oa + t * l - s * ba) - mix(ra, rb, s), pen = 0.104 * t + 0.05; return smoothstep(-pen, pen, d); }
float near(vec3 p, vec3 a, vec3 b, float r){ vec3 ba = b - a; float s = clamp(dot(p - a, ba) / dot(ba, ba), 0.0, 1.0); vec3 d = a + ba * s - p; float D = length(d); return clamp(r / D, 0.0, 1.0) * clamp(d.z / D, 0.0, 1.0); }

void main(){
  vec2 p = uView.xy + v * uView.zw, uv = (p - uArea.xy) * uArea.zw;
  float h = mud(uv, 0.0); vec2 t = uTexel;
  vec2 g = vec2(mud(uv + vec2(t.x, 0.0), 0.0) - mud(uv - vec2(t.x, 0.0), 0.0), mud(uv + vec2(0.0, t.y), 0.0) - mud(uv - vec2(0.0, t.y), 0.0)) * 0.5 * uArea.zw / t;
  float wet = smoothstep(0.008, 0.022, h);
  vec3 grain = vec3(noise(p * 21.0), noise(p * 21.0 + 60.0), fbm(p * 1.6));
  vec3 n = normalize(vec3(-g - grain.xy * 0.010 * wet, 1.0)), up = vec3(0.0, 0.0, 1.0), X = vec3(p, h);

  /* shadows inside the mud: walk toward the window */
  vec3 l; float nl; vec3 E0 = lamp(0, X, n, l, nl); vec2 dir = normalize(l.xy); float climb = l.z / length(l.xy), sun = 1.0, jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < uSteps; i++) { float a = 0.045 + pow((float(i) + 0.8 * jit) / float(uSteps), 1.7) * 2.5; float b = mud(uv + dir * a * uArea.zw, clamp(log2(a * 9.0), 0.0, 2.5)) - h - climb * a; sun = min(sun, 0.5 - 0.5 * b / (a * 0.104 + 0.002)); }
  sun = clamp(sun, 0.0, 1.0);
  float low = max(mud(uv, 2.6) - h, 0.0) / 0.16 + max(mud(uv, 4.0) - h, 0.0) / 0.42 + max(mud(uv, 5.4) - h, 0.0) / 1.1, open = 1.0 / (1.0 + 0.9 * low);

  /* shadows of the blade, the hand and the arm */
  float th = uTurn.x; vec3 C = vec3(uC, uLift), H = vec3(cos(th), sin(th), 0.0), E3 = vec3(-H.y, H.x, 0.0), A3 = H * 0.8660 + up * 0.5, N = cross(E3, A3);
  float pass = 1.0, tt = dot(C - X, N) / dot(l, N);
  if (tt > 0.0) { vec3 q = X + tt * l - C; float u = abs(dot(q, E3)), s = dot(q, A3), w = s < 0.9 ? 3.0 : mix(2.95, 0.78, clamp((s - 0.9) / 3.2, 0.0, 1.0)), pen = 0.104 * tt + 0.03; pass = smoothstep(-pen, pen, max(u - w, max(-s, s - 4.6))); }
  pass = min(pass, bar(X, l, C + A3 * 4.4, C + A3 * 10.1, 0.52, 0.52));
  pass = min(pass, bar(X, l, C + uBone[0], C + uBone[1], 1.55, 1.75));
  pass = min(pass, bar(X, l, C + uBone[1], C + uBone[2], 1.85, 2.1)); pass = min(pass, bar(X, l, C + uBone[2], C + uBone[3], 2.1, 2.2)); pass = min(pass, bar(X, l, C + uBone[3], C + uBone[4], 2.2, 2.4));
  float shade = 1.0 - 0.42 * max(near(X, C + uBone[0], C + uBone[1], 1.7), max(near(X, C + uBone[1], C + uBone[2], 2.0), max(near(X, C + uBone[2], C + uBone[3], 2.2), near(X, C + uBone[3], C + uBone[4], 2.3))));
  shade *= 1.0 - 0.45 * near(X, C + A3 * 0.8, C + A3 * 4.4, 0.9);

  /* bare wall: the rendered picture, dimmed where light is missing */
  vec3 l1, l2, X0 = vec3(p, 0.0); float a0, a1, a2; vec3 k0 = lamp(0, X0, up, l1, a0) * a0, k1 = lamp(1, X0, up, l1, a1) * a1 + lamp(2, X0, up, l2, a2) * a2 + uSky;
  vec3 wall = unNeutral(texture(uWall, uv).rgb), col = wall * (k0 * sun * pass + k1 * open * shade) / (k0 + k1);

  /* mud */
  if (wet > 0.0) {
    vec3 F = lamp(1, X, n, l1, a1) * a1 + lamp(2, X, n, l2, a2) * a2, base = mix(vec3(0.790, 0.735, 0.640), vec3(0.885, 0.843, 0.770), 0.5 + 0.5 * grain.z);
    vec3 lit = E0 * nl * sun * pass, soft = (F + uSky * (0.55 + 0.45 * n.z)) * shade; float glow = open / (1.0 - 0.8 * (1.0 - open));
    vec3 c = base * (lit + soft * glow + 0.10 * k0 * pass * (1.0 - sun * nl / max(a0, 0.1)) * open);
    vec3 half_ = normalize(l + up); float nh = max(dot(n, half_), 0.0), m = 0.176, dn = nh * nh * (m * m - 1.0) + 1.0; c += E0 * nl * sun * pass * 0.04 * (m * m / (dn * dn)) * 0.25 / max(0.12, dot(n, l) * 0.5 + 0.5);
    col = mix(col, c, wet);
  }
  vec3 px = toScreen(neutral(col));

  /* hand and knife */
  float grow = 1.0 + uLift * 0.024; vec2 q = p - uC, f = turn(-uTurn.x) * (q / grow), b = (f - uHandBox.xy) / (uHandBox.zw - uHandBox.xy);
  if (all(greaterThan(b, vec2(0.0))) && all(lessThan(b, vec2(1.0)))) {
    float row = uHandSheet.y + 2.0 * PAD; vec2 at = vec2(PAD + b.x * uHandSheet.x, PAD + (1.0 - b.y) * uHandSheet.y);
    vec4 c = mix(texture(uHand, vec2(at.x, uHandSheet.w - at.y - uHandMix.x * row) / uHandSheet.zw), texture(uHand, vec2(at.x, uHandSheet.w - at.y - uHandMix.y * row) / uHandSheet.zw), uHandMix.z);
    px = c.rgb * uGain + (1.0 - c.a) * px;
  }
  /* sleeve: turns about the wrist */
  vec2 w = turn(-uTurn.w) * (q / grow - turn(uTurn.y) * uWrist) + uWrist; f = turn(-(uTurn.z - uTurn.w)) * w; b = (f - uArmBox.xy) / (uArmBox.zw - uArmBox.xy);
  if (all(greaterThan(b, vec2(0.0))) && all(lessThan(b, vec2(1.0)))) {
    float row = uArmSheet.y + 2.0 * PAD; vec2 at = vec2(PAD + b.x * uArmSheet.x, PAD + (1.0 - b.y) * uArmSheet.y);
    vec4 c = mix(texture(uArm, vec2(at.x, uArmSheet.w - at.y - uArmMix.x * row) / uArmSheet.zw), texture(uArm, vec2(at.x, uArmSheet.w - at.y - uArmMix.y * row) / uArmSheet.zw), uArmMix.z);
    px = c.rgb * uGain + (1.0 - c.a) * px;
  }
  o = vec4(px + (rnd(ivec2(gl_FragCoord.xy) + 77) - 0.5) / 255.0, 1.0);
}`;
