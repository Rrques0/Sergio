import * as THREE from "three";
import { IN, room } from "./timeline";

/** Light effects drawn in shaders: the visible beam, dust in the beam, sparks, and soft glows. */

type Box = [color: string, power: number, w: number, h: number, at: [number, number, number]];

function bakeEnv(gl: THREE.WebGLRenderer, top: string, bottom: string, dome: number, boxes: Box[]): THREE.Texture {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(20, 32, 24);
  const pos = g.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(top).multiplyScalar(dome);
  const b = new THREE.Color(bottom).multiplyScalar(dome);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 40 + 0.5;
    c.copy(b).lerp(a, t * t * (3 - 2 * t)).toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [color, power, w, h, at] of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const gen = new THREE.PMREMGenerator(gl);
  const t = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  return t;
}

/** A dark studio with a few softboxes, for the room. No network fetch. */
export const studio = (gl: THREE.WebGLRenderer) =>
  bakeEnv(gl, "#39414d", "#1d1712", 0.5, [
    ["#fff3e2", 9, 7, 5, [3, 9, 5]],
    ["#cfe0ff", 5, 2.4, 9, [-10, 3, 2]],
    ["#ffb37a", 4, 2, 8, [9, 2, -6]],
    ["#ffffff", 3, 9, 1.4, [0, 2, 12]],
  ]);

/** A bright photo tent, for steel and plastic tools. */
export const tent = (gl: THREE.WebGLRenderer) =>
  bakeEnv(gl, "#dfe8f2", "#4c4640", 0.85, [
    ["#ffffff", 5, 8, 8, [6, 9, 7]],
    ["#ffffff", 2.6, 9, 12, [-11, 3, 5]],
    ["#ffcf9f", 4, 3, 10, [11, 1, -5]],
    ["#0c0e11", 1, 10, 3, [0, -4, 11]],
  ]);

const NOISE = /* glsl */ `
  float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/** The cone of light you can see in dusty air. Opens along +Z from a small rectangle. */
export function makeBeam(length: number, startR: number, endR: number) {
  const g = new THREE.CylinderGeometry(endR, startR, length, 56, 1, true);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, length / 2);
  g.scale(1.25, 1, 1);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 }, uLen: { value: length }, uColor: { value: new THREE.Color("#ffe3b8") } },
    vertexShader: /* glsl */ `
      varying vec3 vN, vV, vW; varying float vZ;
      void main(){ vZ = position.z; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w;
        vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uPower, uTime, uLen; uniform vec3 uColor; varying vec3 vN, vV, vW; varying float vZ;
      ${NOISE}
      void main(){
        float t = clamp(vZ/uLen, 0., 1.);
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.6);
        float fall = pow(1.-t, 1.7) * (0.35 + 0.65*exp(-t*3.4));
        float dust = 0.72 + 0.5*vnoise(vW*2.2 + vec3(uTime*.05, -uTime*.03, uTime*.02));
        float a = edge*fall*dust*uPower;
        gl_FragColor = vec4(uColor*a, a);
      }`,
  });
  return new THREE.Mesh(g, m);
}

/** Dust that only shows where the light hits it. */
export function makeDust(count: number, dpr: number) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3);
  const r = new Float32Array(count);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    room(4 + Math.random() * 112, -2 - Math.random() ** 1.5 * 78, 8 + Math.random() * 84, v);
    v.toArray(p, i * 3);
    r[i] = Math.random();
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("aR", new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uSize: { value: 11 * dpr },
      uPos: { value: new THREE.Vector3() },
      uDir: { value: new THREE.Vector3(0, 0, 1) },
      uColor: { value: new THREE.Color("#ffe9c9") },
    },
    vertexShader: /* glsl */ `
      attribute float aR; uniform float uTime, uSize; uniform vec3 uPos, uDir; varying float vA;
      void main(){
        vec3 q = position; float t = uTime*(.05+aR*.08);
        q += vec3(sin(t*1.7+aR*40.), sin(t+aR*91.)*.8 , cos(t*1.3+aR*17.))*.12;
        vec3 d = q-uPos; float l = length(d); float c = dot(d/l, uDir);
        vA = smoothstep(.55, .86, c) * min(1.6, 1.5/(.35+l*l*.5)) * (.35+.65*fract(aR*7.31)) * (.7+.3*sin(uTime*(1.+aR*2.)+aR*60.));
        vec4 mv = viewMatrix*modelMatrix*vec4(q,1.);
        gl_PointSize = clamp(uSize*(.45+aR*.9)/-mv.z, 1., 14.);
        vA *= smoothstep(.12, .5, -mv.z);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uPower; varying float vA;
      void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1., .1, d)*vA*uPower; if(a<.004) discard; gl_FragColor = vec4(uColor*a, a); }`,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  return o;
}

/** Orange sparks drifting around the room, like the concept art. */
export function makeSparks(count: number, dpr: number) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3);
  const r = new Float32Array(count * 2);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 74 + Math.random() * 58;
    room(62 + Math.cos(a) * rad, -52 + Math.sin(a) * rad, -16 + Math.random() * 142, v);
    v.toArray(p, i * 3);
    r[i * 2] = Math.random();
    r[i * 2 + 1] = Math.random();
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("aR", new THREE.BufferAttribute(r, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uSize: { value: 26 * dpr } },
    vertexShader: /* glsl */ `
      attribute vec2 aR; uniform float uTime, uSize; varying float vA; varying float vH;
      void main(){
        vec3 q = position; float life = fract(uTime*(.03+aR.x*.05)+aR.y);
        q.y += (life-.5)*1.1; q.x += sin(uTime*.4+aR.x*30.)*.12; q.z += cos(uTime*.33+aR.y*30.)*.12;
        vA = sin(life*3.14159)*(.45+.55*aR.x)*(.75+.25*sin(uTime*(3.+aR.y*6.)+aR.x*50.)); vH = aR.y;
        vec4 mv = viewMatrix*modelMatrix*vec4(q,1.);
        gl_PointSize = clamp(uSize*(.25+aR.x*aR.x*1.25)/-mv.z*4., 1.5, 26.); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uPower; varying float vA; varying float vH;
      void main(){ float d = length(gl_PointCoord-.5)*2.; float core = smoothstep(.34,.0,d), halo = pow(max(0.,1.-d),2.6)*.5;
        vec3 c = mix(vec3(1.,.26,.02), vec3(1.,.55,.18), vH); float a = (core*1.3+halo)*vA*uPower; if(a<.004) discard; gl_FragColor = vec4(c*a+vec3(core*.35*vA*uPower), a); }`,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  return o;
}

let glowTex: THREE.CanvasTexture | null = null;
function radial() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [s, a] of [[0, 1], [0.12, 0.62], [0.3, 0.25], [0.6, 0.06], [1, 0]] as const) g.addColorStop(s, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

/** A soft additive glow that always faces the camera. size in inches. */
export function makeGlow(color: string, size: number, depthTest = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(), color, transparent: true, opacity: 0, depthWrite: false, depthTest, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size * IN);
  return s;
}
