/** Small helpers shared by the hand-written WebGL2 scenes (live mud wall, night map). */

export type Uniforms = {
  f: (name: string, ...v: number[]) => void;
  i: (name: string, v: number) => void;
  v2: (name: string, v: ArrayLike<number>) => void;
  v3: (name: string, v: ArrayLike<number>) => void;
  v4: (name: string, v: ArrayLike<number>) => void;
  m4: (name: string, v: ArrayLike<number>) => void;
  tex: (name: string, unit: number, t: WebGLTexture) => void;
};
export type Program = { use: () => Uniforms; dispose: () => void };

export function makeProgram(gl: WebGL2RenderingContext, vs: string, fs: string): Program {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`shader: ${gl.getProgramInfoLog(p)}\n${log}`);
  }
  const at = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n));
    return at.get(n) ?? null;
  };
  const u: Uniforms = {
    f: (n, ...v) => {
      const l = loc(n);
      if (v.length === 1) gl.uniform1f(l, v[0]!);
      else if (v.length === 2) gl.uniform2f(l, v[0]!, v[1]!);
      else if (v.length === 3) gl.uniform3f(l, v[0]!, v[1]!, v[2]!);
      else gl.uniform4f(l, v[0]!, v[1]!, v[2]!, v[3]!);
    },
    i: (n, v) => gl.uniform1i(loc(n), v),
    v2: (n, v) => gl.uniform2fv(loc(n), v as Float32List),
    v3: (n, v) => gl.uniform3fv(loc(n), v as Float32List),
    v4: (n, v) => gl.uniform4fv(loc(n), v as Float32List),
    m4: (n, v) => gl.uniformMatrix4fv(loc(n), false, v as Float32List),
    tex: (n, unit, t) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(loc(n), unit);
    },
  };
  return {
    use: () => {
      gl.useProgram(p);
      return u;
    },
    dispose: () => gl.deleteProgram(p),
  };
}
