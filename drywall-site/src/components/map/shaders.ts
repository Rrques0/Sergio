/** GLSL for the night map. World units are metres; colours are linear light and may go past 1 (the glow pass uses that). */
const HEAD = `#version 300 es
precision highp float; precision highp int;
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

export const FULL_VS = `#version 300 es
precision highp float; out vec2 v;
void main(){ v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }`;

/** How much of a spot is left after the haze: the metro fades into the page at its edges and toward the horizon. */
const HAZE = `
uniform vec3 uEye; uniform float uDist; uniform vec2 uMid;
float haze(vec2 p){ float r = length((p - uMid) * vec2(0.92, 1.0)); float far = length(vec3(p, 0.0) - uEye) / uDist;
  return (1.0 - smoothstep(19000.0, 30500.0, r)) * exp(-pow(max(0.0, far - 0.85) * 0.62, 2.0)); }
`;

export const GROUND_FS = `${HEAD}${HAZE}
in vec2 v; out vec4 o; uniform vec3 uRight, uUp, uFwd; uniform vec2 uTan; uniform vec3 uPage; uniform vec4 uTown[6]; uniform float uSky;
void main(){
  vec2 k = v * 2.0 - 1.0; vec3 d = uFwd + uRight * k.x * uTan.x + uUp * k.y * uTan.y; vec3 c = uPage;
  if (d.z < -0.001) {
    vec2 p = (uEye + d * (-uEye.z / d.z)).xy; float h = haze(p), warm = 0.0;
    for (int i = 0; i < 6; i++) { vec2 q = (p - uTown[i].xy) / uTown[i].z; warm += uTown[i].w * exp(-dot(q, q)); }
    float grit = hash2(floor(p / (uDist * 0.0022))) - 0.5;
    c = mix(uPage, vec3(0.0062, 0.0078, 0.0102) + vec3(0.030, 0.0125, 0.0045) * warm + grit * 0.0009, h);
  }
  c += vec3(0.034, 0.0135, 0.0050) * uSky * exp(-abs(d.z / length(d)) * 13.0);
  o = vec4(c, 1.0);
}`;

/** Flat shapes on the ground: water and city limits. */
export const FLAT_VS = `#version 300 es
precision highp float; layout(location = 0) in vec2 aAt; uniform mat4 uVP; uniform float uStep; out vec2 p;
void main(){ p = aAt * uStep; gl_Position = uVP * vec4(p, 0.0, 1.0); }`;
export const FLAT_FS = `${HEAD}${HAZE}
in vec2 p; out vec4 o; uniform vec4 uColor; uniform float uTime, uWater;
float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float h = haze(p); vec3 c = uColor.rgb;
  if (uWater > 0.5) { float s = uDist * 0.006; float w = n2(p / s + uTime * vec2(0.21, 0.13)) * n2(p / (s * 0.53) - uTime * vec2(0.17, 0.23)); c *= 0.72 + 1.5 * w * w; }
  o = vec4(c, uColor.a * h);
}`;

/** One road piece as a screen-facing ribbon with its own soft edge. Width never drops below a fraction of a pixel; the light does instead. */
export const ROAD_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeg; layout(location = 1) in vec2 aMore; // from, to | metres along, seed
uniform mat4 uVP; uniform vec2 uPx; uniform vec4 uSize; /* metres wide, least px, most px, glow px */ uniform float uNear, uFocal;
flat out vec4 vEnds; flat out vec4 vInfo; flat out vec2 vHalf; flat out vec4 vWorld;
void main(){
  vec4 A = uVP * vec4(aSeg.xy, 0.0, 1.0), B = uVP * vec4(aSeg.zw, 0.0, 1.0); vec2 wa = aSeg.xy, wb = aSeg.zw; float len = distance(wa, wb), sa = aMore.x, sb = sa + len;
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  if (A.w < uNear && B.w < uNear) return;
  if (A.w < uNear) { float t = (uNear - A.w) / (B.w - A.w); A = mix(A, B, t); wa = mix(wa, wb, t); sa = mix(sa, sb, t); }
  if (B.w < uNear) { float t = (uNear - B.w) / (A.w - B.w); B = mix(B, A, t); wb = mix(wb, wa, t); sb = mix(sb, sa, t); }
  vec2 a = A.xy / A.w * uPx * 0.5, b = B.xy / B.w * uPx * 0.5, d = b - a; float l = length(d); d = l > 1e-3 ? d / l : vec2(1.0, 0.0);
  vHalf = clamp(uSize.x * 0.5 * uFocal / vec2(A.w, B.w), uSize.y * 0.5, uSize.z * 0.5); float r = max(vHalf.x, vHalf.y) + uSize.w + 1.0;
  if (max(a.x, b.x) + r < -uPx.x * 0.5 || min(a.x, b.x) - r > uPx.x * 0.5 || max(a.y, b.y) + r < -uPx.y * 0.5 || min(a.y, b.y) - r > uPx.y * 0.5) return;
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1), at = mix(a - d * r, b + d * r, k.x) + vec2(-d.y, d.x) * (k.y * 2.0 - 1.0) * r;
  vEnds = vec4(a, b); vInfo = vec4(sa, sb, A.w, B.w); vWorld = vec4(wa, wb); gl_Position = vec4(at / (uPx * 0.5), 0.0, 1.0);
}`;
export const ROAD_FS = `${HEAD}${HAZE}
flat in vec4 vEnds; flat in vec4 vInfo; flat in vec2 vHalf; flat in vec4 vWorld; out vec4 o;
uniform vec2 uPx; uniform vec4 uSize; uniform vec3 uColor; uniform float uFocal, uGlow, uRun, uFlow, uDots, uSeed;
/* moving lights on a road: one car-cluster per slot, each with its own offset */
float cars(float s, float gap, float px){ float u = (s - uRun) / gap, i = floor(u), f = fract(u), r = hash(i + uSeed); if (r < 0.38) return 0.0;
  float x = (f - 0.2 - 0.6 * hash(i * 1.7 + uSeed + 3.0)) * gap / px; return (0.45 + 0.55 * r) * (x > 0.0 ? exp(-x * x * 0.5) : exp(x * 0.22)); }
void main(){
  vec2 p = gl_FragCoord.xy - uPx * 0.5, ab = vEnds.zw - vEnds.xy; float t = clamp(dot(p - vEnds.xy, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0), d = distance(p, vEnds.xy + ab * t);
  float half_ = mix(vHalf.x, vHalf.y, t), core = clamp(half_ + 0.5 - d, 0.0, 1.0);
  float k = (t / vInfo.w) / ((1.0 - t) / vInfo.z + t / vInfo.w), s = mix(vInfo.x, vInfo.y, k), w = mix(vInfo.z, vInfo.w, k), mpp = w / uFocal; vec2 at = mix(vWorld.xy, vWorld.zw, k);
  float thin = min(1.0, uSize.x / mpp / uSize.y), h = haze(at);
  vec3 c = uColor * (core * pow(thin, 0.42) + uGlow * exp(-pow(d / uSize.w, 2.0) * 3.5));
  if (uDots > 0.0) { /* street lamps up close, a dim thread from afar */ float near = 1.0 - smoothstep(3.0, 9.0, mpp); float x = (fract(s / 62.0) - 0.5) * 62.0 / mpp; float lamp = exp(-(x * x + d * d) * 0.55); c = mix(c, uColor * 0.45 * core + vec3(1.0, 0.56, 0.26) * lamp * uDots, near); }
  if (uFlow > 0.0) {
    float lod = max(0.0, log2(mpp * 0.55)), i = floor(lod), f = lod - i; float beam = mix(cars(s, 120.0 * exp2(i), max(mpp * 1.7, 4.5)), cars(s, 120.0 * exp2(i + 1.0), max(mpp * 1.7, 4.5)), f);
    float toward = vInfo.w < vInfo.z ? 1.0 : 0.0; float spot = exp(-pow(d / (half_ * 0.8 + 1.0), 2.0) * 1.3);
    c += mix(vec3(1.9, 0.42, 0.10), vec3(2.1, 1.55, 1.05), toward) * beam * spot * uFlow;
  }
  o = vec4(c * h, 1.0);
}`;

/** A soft light standing on a city, a little star on the chosen one. */
export const NODE_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec2 uPx; uniform vec3 uAt; uniform float uSize; out vec2 q;
void main(){ q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vec4 c = uVP * vec4(uAt, 1.0); gl_Position = vec4(c.xy / c.w + q * uSize / (uPx * 0.5), 0.0, 1.0); if (c.w <= 0.0) gl_Position = vec4(2.0, 2.0, 0.0, 1.0); }`;
export const NODE_FS = `${HEAD}
in vec2 q; out vec4 o; uniform vec3 uColor; uniform float uStar;
void main(){ float r = length(q); float a = pow(max(0.0, 1.0 - r), 3.0) * 0.55 + exp(-r * r * 240.0) * 1.6; a += uStar * (exp(-abs(q.y) * 70.0) * exp(-abs(q.x) * 5.0) + exp(-abs(q.x) * 70.0) * exp(-abs(q.y) * 6.5)) * 0.8; o = vec4(uColor * a, 1.0); }`;

/** Downtown blocks. aNorm is zero on roofs. */
export const TOWER_VS = `#version 300 es
precision highp float; layout(location = 0) in vec3 aAt; layout(location = 1) in vec2 aNorm; layout(location = 2) in vec2 aMore; // metres round the wall, seed
uniform mat4 uVP; uniform float uGrow; out vec3 p; out vec2 more; flat out vec2 norm; flat out float seed; out float top;
void main(){ p = vec3(aAt.xy, aAt.z * uGrow); norm = aNorm; more = vec2(aMore.x, aAt.z); seed = aMore.y; top = aAt.z; gl_Position = uVP * vec4(p, 1.0); }`;
export const TOWER_FS = `${HEAD}${HAZE}
in vec3 p; in vec2 more; flat in vec2 norm; flat in float seed; out vec4 o; uniform float uTime;
void main(){
  vec3 V = normalize(uEye - p); bool roof = dot(norm, norm) < 0.1; vec3 N = roof ? vec3(0.0, 0.0, 1.0) : vec3(normalize(norm), 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0), side = 0.5 + 0.5 * dot(N.xy, normalize(vec2(-0.8, 0.6)));
  vec3 c = roof ? vec3(0.010, 0.012, 0.016) : mix(vec3(0.008, 0.011, 0.016), vec3(0.030, 0.034, 0.042), side); c += vec3(0.05, 0.022, 0.008) * exp(-p.z / 16.0) + vec3(0.05, 0.06, 0.075) * rim * 0.5;
  if (!roof) {
    vec2 g = more / vec2(3.4, 3.9), id = floor(g), f = fract(g) - 0.5, w = fwidth(g); float vis = 1.0 - smoothstep(0.35, 1.1, max(w.x, w.y));
    float lit = step(0.63, hash2(id + seed)) * (0.35 + 0.65 * hash2(id * 1.7 + seed + 9.0)), row = step(0.86, hash2(vec2(id.y, seed)));
    vec2 e = smoothstep(vec2(0.0), max(w, vec2(0.05)), vec2(0.30, 0.27) - abs(f) + 0.5 * w); float pane = e.x * e.y; vec3 warm = mix(vec3(1.0, 0.60, 0.28), vec3(0.72, 0.84, 1.0), step(0.80, hash2(id * 3.1 + seed)));
    c += warm * mix(0.13, pane * max(lit, row * 0.55) * 1.25, vis) * smoothstep(0.0, 5.0, more.y);
  }
  o = vec4(mix(vec3(0.0), c, haze(p.xy)), 1.0);
}`;

export const DOWN_FS = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uPic; uniform vec2 uT; uniform float uFirst;
void main(){ vec3 a = texture(uPic, v + uT * vec2(-0.5, -0.5)).rgb, b = texture(uPic, v + uT * vec2(0.5, -0.5)).rgb, c = texture(uPic, v + uT * vec2(-0.5, 0.5)).rgb, d = texture(uPic, v + uT * vec2(0.5, 0.5)).rgb; vec3 e = (a + b + c + d) * 0.25;
  if (uFirst > 0.5) { float l = max(e.r, max(e.g, e.b)); e *= max(0.0, l - 0.16) / max(l, 1e-4); e = min(e, vec3(3.0)); } o = vec4(e, 1.0); }`;
export const UP_FS = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uPic; uniform vec2 uT; uniform float uGain;
void main(){ vec3 c = texture(uPic, v).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 k = vec2(i & 1, i >> 1) * 2.0 - 1.0; c += texture(uPic, v + uT * k).rgb; c += texture(uPic, v + uT * (i < 2 ? vec2(k.x, 0.0) : vec2(0.0, k.x))).rgb * 2.0; } o = vec4(c / 16.0 * uGain, 1.0); }`;
export const FINAL_FS = `${HEAD}
in vec2 v; out vec4 o; uniform sampler2D uPic, uGlow; uniform vec3 uPage; uniform float uBloom, uTime;
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){ vec3 c = texture(uPic, v).rgb + texture(uGlow, v).rgb * uBloom; c = 1.0 - exp(-c * 1.25) * 1.0; c = c / max(1.0, max(c.r, max(c.g, c.b)));
  vec2 e = smoothstep(vec2(0.0), vec2(0.07, 0.10), v) * smoothstep(vec2(0.0), vec2(0.07, 0.12), 1.0 - v); c = mix(1.0 - exp(-uPage * 1.25), c, 0.25 + 0.75 * e.x * e.y);
  o = vec4(enc(c) + (hash2(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0, 1.0); }`;
