import type { PointFrame, Pose } from "./types";

/** Pose from a position (mm) and yaw/pitch (degrees): rotate by yaw about +Y, then pitch about +X, then translate. */
export function poseFrom(x: number, y: number, z: number, yawDeg = 0, pitchDeg = 0): Pose {
  const a = (yawDeg * Math.PI) / 180, b = (pitchDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  // R = Ry(a) * Rx(b)
  return [ca, sa * sb, sa * cb, x, 0, cb, -sb, y, -sa, ca * sb, ca * cb, z, 0, 0, 0, 1];
}

/** Returns a new frame with every point moved by the pose. */
export function transformFrame(f: PointFrame, p: Pose): PointFrame {
  const out = new Float32Array(f.xyz.length);
  for (let i = 0; i < f.count; i++) {
    const x = f.xyz[3 * i], y = f.xyz[3 * i + 1], z = f.xyz[3 * i + 2];
    out[3 * i] = p[0] * x + p[1] * y + p[2] * z + p[3];
    out[3 * i + 1] = p[4] * x + p[5] * y + p[6] * z + p[7];
    out[3 * i + 2] = p[8] * x + p[9] * y + p[10] * z + p[11];
  }
  return { camera: f.camera, t: f.t, count: f.count, xyz: out, rgb: f.rgb };
}

/** Merge frames (already in the same coordinate system) into one. */
export function mergeFrames(frames: readonly PointFrame[], camera = "merged"): PointFrame {
  const count = frames.reduce((n, f) => n + f.count, 0);
  const xyz = new Float32Array(count * 3), rgb = new Uint8Array(count * 3);
  let o = 0;
  for (const f of frames) { xyz.set(f.xyz.subarray(0, f.count * 3), o * 3); rgb.set(f.rgb.subarray(0, f.count * 3), o * 3); o += f.count; }
  return { camera, t: Math.max(0, ...frames.map((f) => f.t)), count, xyz, rgb };
}

/** Voxel grid: one point per occupied cell (the cell centre, colour of the first point seen). size in mm. */
export function voxelize(f: PointFrame, size: number): PointFrame {
  const cells = new Map<string, number>();
  const idx: number[] = [];
  for (let i = 0; i < f.count; i++) {
    const k = `${Math.floor(f.xyz[3 * i] / size)},${Math.floor(f.xyz[3 * i + 1] / size)},${Math.floor(f.xyz[3 * i + 2] / size)}`;
    if (!cells.has(k)) { cells.set(k, i); idx.push(i); }
  }
  const xyz = new Float32Array(idx.length * 3), rgb = new Uint8Array(idx.length * 3);
  idx.forEach((i, j) => {
    for (let c = 0; c < 3; c++) { xyz[3 * j + c] = (Math.floor(f.xyz[3 * i + c] / size) + 0.5) * size; rgb[3 * j + c] = f.rgb[3 * i + c]; }
  });
  return { camera: f.camera, t: f.t, count: idx.length, xyz, rgb };
}
