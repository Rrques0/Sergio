/** Blueprint look: dark steel-blue lumber with pale edges that glow a little, board panels lit from inside, dimension lines. */

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uM; uniform vec3 uEye; uniform vec4 uLift, uShow, uLit; uniform vec2 uHalf, uSpan; uniform float uBuild, uPpi;
`;

/** Shared by lumber faces and lumber edges: one instance per stick, growing from its near end. */
const STICK = `
layout(location = 0) in vec3 aC; layout(location = 1) in vec3 aH; layout(location = 2) in vec3 aS; /* shear, birth, group */ layout(location = 3) in vec3 aK; /* kind, direction, luck */
float grown(){ float k = clamp((uBuild - aS.y) / 0.045, 0.0, 1.0); k = 1.0 - (1.0 - k) * (1.0 - k) * (1.0 - k); return k * smoothstep(0.0, 1.0, clamp(uShow[int(aS.z)] * 1.7 - aK.z * 0.7, 0.0, 1.0)); }
vec3 spot(vec3 q, float k){ int d = int(aK.y); q[d] = mix(-1.0, q[d], k); vec3 p = aC + aH * q; p.y += aS.x * (p.x - aC.x) + uLift[int(aS.z)]; return p; }
`;

const RIBBON = `
void ribbon(vec3 p0, vec3 p1, int c, float wide){
  vec4 a = uM * vec4(p0, 1.0), b = uM * vec4(p1, 1.0); vec2 sa = a.xy / a.w * uHalf, sb = b.xy / b.w * uHalf, t = sb - sa; float l = length(t); t = l > 1e-4 ? t / l : vec2(1, 0);
  float end = (c == 1 || c == 2 || c == 4) ? 1.0 : 0.0, side = (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0; vec4 o = end > 0.5 ? b : a;
  o.xy += (vec2(-t.y, t.x) * side * (wide + 1.0) + t * (end * 2.0 - 1.0) * 0.4) / uHalf * o.w; vSide = side * (wide + 1.0); vWide = wide; gl_Position = o;
}`;

export const FACE_VS = `${COMMON}${STICK}
out vec3 vN; out vec3 vP; out float vNew; flat out vec3 vK; out float vFar;
void main(){
  int f = gl_VertexID / 6, c = gl_VertexID % 6, ax = f / 2; float s = (f & 1) == 0 ? 1.0 : -1.0; float u = (c == 1 || c == 2 || c == 4) ? 1.0 : -1.0, v = (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0;
  vec3 q = vec3(0), n = vec3(0); q[ax] = s; n[ax] = s; q[(ax + 1) % 3] = u; q[(ax + 2) % 3] = v; float k = grown(); vec3 p = spot(q, k); if (aS.x != 0.0 && ax == 1) n = normalize(vec3(-aS.x * s, s, 0.0));
  gl_Position = k > 0.0 ? uM * vec4(p, 1.0) : vec4(2, 2, 2, 1); vN = n; vP = p - vec3(0, uLift[int(aS.z)], 0); vNew = max(0.0, 1.0 - (uBuild - aS.y) / 0.09); vK = vec3(aK.x, uLit[int(aS.z)], aK.z); vFar = clamp((gl_Position.w - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0);
}`;

export const FACE_FS = `${COMMON}
in vec3 vN; in vec3 vP; in float vNew; flat in vec3 vK; in float vFar; out vec4 o;
float line(float x, float step_, float w){ float d = abs(fract(x / step_ + 0.5) - 0.5) * step_, a = fwidth(x) * 0.8 + w; return 1.0 - smoothstep(a * 0.5, a, d); }
void main(){
  vec3 n = normalize(vN); float l = 0.42 + 0.40 * max(dot(n, normalize(vec3(-0.35, 0.80, 0.55))), 0.0) + 0.22 * max(dot(n, normalize(vec3(-0.9, 0.1, 0.2))), 0.0);
  vec3 c = vec3(0.245, 0.335, 0.455); int k = int(vK.x);
  if (k == 1) c = vec3(0.265, 0.360, 0.485); else if (k == 2) c = vec3(0.290, 0.390, 0.520); else if (k == 3) c = vec3(0.185, 0.265, 0.375);
  c *= 0.9 + 0.2 * vK.z;
  if (k == 4 && n.y > 0.5) { c = vec3(0.180, 0.275, 0.410); float row = floor(vP.z / 48.0); float seam = max(line(vP.z, 48.0, 0.25), line(vP.x + mod(row, 2.0) * 48.0, 96.0, 0.25) ); c += vec3(0.10, 0.17, 0.27) * seam * 0.55; }
  if (k == 5) { c = vec3(0.150, 0.235, 0.355); if (n.y > 0.5) c += vec3(0.10, 0.17, 0.27) * max(line(vP.x, 48.0, 0.15), line(vP.z, 48.0, 0.15)) * 0.4; }
  c = mix(vec3(0.050, 0.098, 0.165), c * l * mix(1.0, 0.52, vFar), vK.y); c += vec3(1.0, 0.42, 0.10) * vNew * vNew * 0.75; o = vec4(c, 1.0);
}`;

export const EDGE_VS = `${COMMON}${STICK}
uniform float uWide; out float vSide; out float vTone; out float vNew; flat out float vWide;
${RIBBON}
void main(){
  int e = gl_VertexID / 6, c = gl_VertexID % 6, ax = e / 4, b = (ax + 1) % 3, d = (ax + 2) % 3; float s1 = (e & 1) == 0 ? -1.0 : 1.0, s2 = (e & 2) == 0 ? -1.0 : 1.0; vec3 q = vec3(0); q[b] = s1; q[d] = s2; vec3 r = q; q[ax] = -1.0; r[ax] = 1.0;
  float k = grown(); vec3 p0 = spot(q, k), p1 = spot(r, k), to = uEye - (p0 + p1) * 0.5; bool f1 = to[b] * s1 > 0.0, f2 = to[d] * s2 > 0.0;
  if (k <= 0.0 || !(f1 || f2)) { gl_Position = vec4(2, 2, 2, 1); vSide = 0.0; vTone = 0.0; vNew = 0.0; vWide = 0.0; return; }
  ribbon(p0, p1, c, uWide); float w = gl_Position.w, slim = min(aH[b], aH[d]) * 2.0 * uPpi / w; /* how wide this stick is on screen */
  float inner = f1 && f2 ? 0.62 : 1.0; /* outlines read stronger than the edge between two visible faces */ int kind = int(aK.x);
  vTone = inner * mix(0.42, 1.0, clamp(slim / 3.2, 0.0, 1.0)) * mix(1.0, 0.36, clamp((w - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0)) * uLit[int(aS.z)] * (kind == 3 ? 0.55 : kind == 1 ? 1.12 : 1.0); vNew = max(0.0, 1.0 - (uBuild - aS.y) / 0.11);
}`;

export const EDGE_FS = `${COMMON}
in float vSide; in float vTone; in float vNew; flat in float vWide; uniform float uGain; out vec4 o;
void main(){ float a = clamp(vWide + 0.5 - abs(vSide), 0.0, 1.0) * clamp(vTone * uGain + vNew * 0.7, 0.0, 1.0); vec3 c = mix(vec3(0.68, 0.82, 0.98), vec3(1.6, 0.85, 0.40), vNew * vNew); o = vec4(c * a, a); }`;

/** Board edges and dimension lines. */
export const LINE_VS = `${COMMON}
layout(location = 0) in vec3 aA; layout(location = 1) in vec3 aB; layout(location = 2) in vec3 aN; layout(location = 3) in vec3 aS; /* birth, group, tone */ uniform float uWide, uDims, uHang; out float vSide; out float vTone; out float vNew; flat out float vWide; flat out float vDim;
${RIBBON}
void main(){
  int g = int(aS.y); bool dim = aS.z > 0.5; float k = dim ? clamp((uDims - aS.x) / 0.04, 0.0, 1.0) : clamp((uHang - aS.x) / 0.035, 0.0, 1.0); k = 1.0 - (1.0 - k) * (1.0 - k); float s = uShow[g]; vec3 lift = vec3(0.0, uLift[g], 0.0) + aN * (1.0 - k) * 16.0;
  vec3 a = aA + lift, b = dim ? mix(aA, aB, k) + lift : aB + lift; float face = dim ? 1.0 : step(0.0, dot(uEye - a, aN)); if (k <= 0.0 || face * s < 0.02) { gl_Position = vec4(2, 2, 2, 1); vSide = 0.0; vTone = 0.0; vNew = 0.0; vWide = 0.0; vDim = 0.0; return; }
  ribbon(a, b, gl_VertexID, dim ? uWide * 0.85 : uWide); float far = clamp((gl_Position.w - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0); vTone = k * s * uLit[g] * (dim ? 0.8 * uLit[g] : mix(1.0, 0.45, far)); vNew = dim ? 0.0 : max(0.0, 1.0 - (uHang - aS.x) / 0.10); vDim = dim ? 1.0 : 0.0;
}`;
export const LINE_FS = `${COMMON}
in float vSide; in float vTone; in float vNew; flat in float vWide; flat in float vDim; out vec4 o;
void main(){ float a = clamp(vWide + 0.5 - abs(vSide), 0.0, 1.0) * vTone; vec3 c = mix(vec3(0.55, 0.80, 1.10), vec3(0.72, 0.82, 0.93), vDim) + vec3(1.0, 0.45, 0.12) * vNew * vNew; o = vec4(c * a, a) * vec4(1, 1, 1, 0.9); }`;

/** Hung sheets: they swing in from the room side, flash, then settle into a soft glow. */
export const SHEET_VS = `${COMMON}
layout(location = 0) in vec3 aC; layout(location = 1) in vec3 aU; layout(location = 2) in vec3 aV; layout(location = 3) in vec3 aS; /* birth, group, level */ uniform float uHang; out vec2 vQ; out vec3 vT; out float vFar; flat out vec3 vN;
void main(){
  int c = gl_VertexID; vec2 q = vec2((c == 1 || c == 2 || c == 4) ? 1.0 : -1.0, (c == 2 || c == 4 || c == 5) ? 1.0 : -1.0); int g = int(aS.y); float k = clamp((uHang - aS.x) / 0.035, 0.0, 1.0); k = 1.0 - (1.0 - k) * (1.0 - k);
  vec3 n = normalize(cross(aU, aV)); vec3 p = aC + aU * q.x + aV * q.y; if (dot(n, uEye - p) < 0.0) n = -n; p += vec3(0.0, uLift[g], 0.0) + n * (1.0 - k) * 16.0;
  gl_Position = k * uShow[g] > 0.01 ? uM * vec4(p, 1.0) : vec4(2, 2, 2, 1); vQ = vec2(q.x, (p.y - uLift[g])); vN = n; vT = vec3(k * uShow[g], max(0.0, 1.0 - (uHang - aS.x) / 0.10), uLit[g]); vFar = clamp((gl_Position.w - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0);
}`;
export const SHEET_FS = `${COMMON}
in vec2 vQ; in vec3 vT; in float vFar; flat in vec3 vN; out vec4 o;
void main(){ vec3 n = vN; float l = 0.62 + 0.30 * max(dot(n, normalize(vec3(0.3, 0.5, 0.85))), 0.0) + 0.16 * abs(n.x); vec3 c = vec3(0.085, 0.235, 0.500) * l * mix(1.15, 0.62, vFar); c = mix(vec3(0.045, 0.092, 0.165), c, vT.z); c += vec3(0.55, 0.62, 0.70) * vT.y * vT.y * 0.9; o = vec4(c, 1.0) * vT.x; }`;

export const FINAL_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uPic, uGlow; uniform float uBloom;
void main(){ vec4 s = texture(uPic, v); vec3 g = texture(uGlow, v).rgb * uBloom; vec3 c = s.rgb + g; c = min(c, vec3(1.0)); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; o = vec4(max(c + n / 255.0, 0.0), clamp(s.a + max(g.r, max(g.g, g.b)) * 0.5, 0.0, 1.0)); }`;
