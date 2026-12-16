// WebGL2 point renderer with "highlights": spheres in space inside which points glow (the glow is computed in the vertex shader, so a
// highlight costs nothing per point on the CPU). Orbit camera. Neutral: it knows nothing about what a highlight means.
export interface Highlight { x: number; y: number; z: number; radius: number; intensity: number }
export interface Orbit { yaw: number; pitch: number; dist: number; target: [number, number, number] }
export const MAX_HIGHLIGHTS = 8;

const VS = `#version 300 es
in vec3 aPos; in vec3 aCol;
uniform mat4 uVP; uniform float uSize; uniform vec4 uHiPos[${MAX_HIGHLIGHTS}]; uniform float uHiI[${MAX_HIGHLIGHTS}]; uniform int uN; uniform float uBase;
out vec3 vCol;
void main(){
  float g = 0.0;
  for (int i = 0; i < ${MAX_HIGHLIGHTS}; i++) { if (i >= uN) break; float d = distance(aPos, uHiPos[i].xyz); g = max(g, uHiI[i] * (1.0 - smoothstep(uHiPos[i].w * 0.35, uHiPos[i].w, d))); }
  vec3 c = aCol / 255.0;
  vCol = mix(c, vec3(1.0, 0.93, 0.55), g) + g * vec3(0.45, 0.25, 0.0);
  vec4 p = uVP * vec4(aPos, 1.0); gl_Position = p;
  gl_PointSize = max(1.5, uSize * uBase / max(0.2, p.w) * (1.0 + g * 1.2));
}`;
const FS = `#version 300 es
precision mediump float; in vec3 vCol; out vec4 o;
void main(){ vec2 q = gl_PointCoord - 0.5; if (dot(q, q) > 0.25) discard; o = vec4(vCol, 1.0); }`;

function mul(a: number[], b: number[]): number[] { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; }   // column-major
export function viewProjection(o: Orbit, aspect: number): number[] {
  const cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
  const e = [o.target[0] + o.dist * cp * sy, o.target[1] + o.dist * sp, o.target[2] + o.dist * cp * cy];
  let f = [o.target[0] - e[0], o.target[1] - e[1], o.target[2] - e[2]]; const fl = Math.hypot(...f); f = f.map((v) => v / fl);
  let s = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]; s = [-f[2], 0, f[0]]; const sl = Math.hypot(...s) || 1; s = s.map((v) => v / sl);
  const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  const view = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -(s[0] * e[0] + s[1] * e[1] + s[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2], 1];
  const fov = 1 / Math.tan(0.5 * 0.9), n = 50, fa = 40000;
  const proj = [fov / aspect, 0, 0, 0, 0, fov, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
  return mul(proj, view);
}

export function createCloudRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) throw new Error("WebGL2 is not available");
  const sh = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); return s; };
  const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const mk = () => { const vao = gl.createVertexArray()!, pb = gl.createBuffer()!, cb = gl.createBuffer()!; return { vao, pb, cb, n: 0 }; };
  const cloud = mk(), rings = mk();
  const up = (b: ReturnType<typeof mk>, xyz: Float32Array, rgb: Uint8Array, n: number) => {
    gl.bindVertexArray(b.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pb); gl.bufferData(gl.ARRAY_BUFFER, xyz.subarray(0, n * 3), gl.DYNAMIC_DRAW);
    const a = gl.getAttribLocation(prog, "aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.cb); gl.bufferData(gl.ARRAY_BUFFER, rgb.subarray(0, n * 3), gl.DYNAMIC_DRAW);
    const c = gl.getAttribLocation(prog, "aCol"); gl.enableVertexAttribArray(c); gl.vertexAttribPointer(c, 3, gl.UNSIGNED_BYTE, false, 0, 0);
    b.n = n;
  };
  let hi: Highlight[] = [], orbit: Orbit = { yaw: 0.6, pitch: 0.35, dist: 3600, target: [0, 500, 0] }, size = 4, dirtyRings = true;
  return {
    setPoints(xyz: Float32Array, rgb: Uint8Array, n: number) { up(cloud, xyz, rgb, n); },
    setHighlights(h: Highlight[]) { hi = h.slice(0, MAX_HIGHLIGHTS); dirtyRings = true; },
    setOrbit(o: Orbit) { orbit = o; }, setPointSize(s: number) { size = s; },
    draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.floor(canvas.clientWidth * dpr)), h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (dirtyRings) {   // a ring (and a centre dot) on the floor plane of each highlight, white, drawn without glow
        const pts: number[] = [], col: number[] = [];
        for (const m of hi) { for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push(m.x + m.radius * Math.cos(a), m.y, m.z + m.radius * Math.sin(a)); col.push(230, 230, 230); } pts.push(m.x, m.y, m.z); col.push(255, 255, 255); }
        up(rings, Float32Array.from(pts), Uint8Array.from(col), pts.length / 3); dirtyRings = false;
      }
      gl.viewport(0, 0, w, h); gl.clearColor(0.04, 0.05, 0.07, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(prog); gl.uniformMatrix4fv(loc("uVP"), false, viewProjection(orbit, w / h));
      gl.uniform1f(loc("uSize"), size * dpr); gl.uniform1f(loc("uBase"), 900);
      const pos = new Float32Array(MAX_HIGHLIGHTS * 4), inten = new Float32Array(MAX_HIGHLIGHTS);
      hi.forEach((m, i) => { pos.set([m.x, m.y, m.z, m.radius], i * 4); inten[i] = Math.max(0, Math.min(1, m.intensity)); });
      gl.uniform4fv(loc("uHiPos"), pos); gl.uniform1fv(loc("uHiI"), inten);
      gl.uniform1i(loc("uN"), hi.length); gl.bindVertexArray(cloud.vao); gl.drawArrays(gl.POINTS, 0, cloud.n);
      gl.uniform1i(loc("uN"), 0); gl.bindVertexArray(rings.vao); gl.drawArrays(gl.POINTS, 0, rings.n);
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
