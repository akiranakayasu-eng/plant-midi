// Synthetic camera: a moving figure (a sphere-ish blob and a floor patch) seen from a camera pose, so the whole path runs without hardware.
import type { PointFrame, PointSource, Pose } from "./types";
import { transformFrame, poseFrom } from "./transform";

const hash = (n: number) => { let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x ^= x >>> 12; return ((x >>> 0) % 100000) / 100000; };

/** Where the static object of the synthetic scene sits (mm). */
export const STILL_POS: readonly [number, number, number] = [-700, 400, 500];

/** World-space points of the scene at time t (seconds): a blob orbiting a point and a grid floor. Deterministic. */
export function syntheticScene(t: number, n = 4000): PointFrame {
  const xyz = new Float32Array(n * 3), rgb = new Uint8Array(n * 3);
  const cx = 600 * Math.cos(t * 0.6), cz = 600 * Math.sin(t * 0.6);
  for (let i = 0; i < n; i++) {
    const floor = i % 3 === 0, still = i % 7 === 1;
    if (still) {
      // a static object (a pot with leaves) at STILL_POS: a squashed green cone of points
      const h = hash(i * 5), a = hash(i * 5 + 1) * Math.PI * 2, r = (1 - h) * 260 * (0.4 + 0.6 * hash(i * 5 + 2));
      xyz[3 * i] = STILL_POS[0] + r * Math.cos(a); xyz[3 * i + 1] = STILL_POS[1] - 350 + h * 650; xyz[3 * i + 2] = STILL_POS[2] + r * Math.sin(a);
      rgb[3 * i] = 40 + Math.floor(hash(i) * 40); rgb[3 * i + 1] = 130 + Math.floor(hash(i + 1) * 80); rgb[3 * i + 2] = 60;
    } else if (floor) {
      xyz[3 * i] = (hash(i * 3) - 0.5) * 3000; xyz[3 * i + 1] = 0; xyz[3 * i + 2] = (hash(i * 3 + 1) - 0.5) * 3000;
      rgb[3 * i] = rgb[3 * i + 1] = rgb[3 * i + 2] = 90 + Math.floor(hash(i) * 40);
    } else {
      const u = hash(i * 7) * Math.PI * 2, v = Math.acos(2 * hash(i * 7 + 1) - 1), r = 300;
      xyz[3 * i] = cx + r * Math.sin(v) * Math.cos(u); xyz[3 * i + 1] = 900 + r * Math.cos(v); xyz[3 * i + 2] = cz + r * Math.sin(v) * Math.sin(u);
      rgb[3 * i] = 80 + Math.floor(120 * (0.5 + 0.5 * Math.sin(v * 2))); rgb[3 * i + 1] = 190; rgb[3 * i + 2] = 110;
    }
  }
  return { camera: "scene", t, count: n, xyz, rgb };
}

/** Each camera reports a subset of the scene (every k-th point) in WORLD coordinates already moved by its pose, plus a little noise;
 *  `pose` is where the app believes the camera is (used by the app to place it). */
export function createSyntheticSource(id: string, label: string, pose: Pose = poseFrom(0, 0, 0), fps = 15, part = 0, parts = 2): PointSource {
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    id, label,
    start(onFrame) {
      const t0 = Date.now();
      timer = setInterval(() => {
        const t = (Date.now() - t0) / 1000, all = syntheticScene(t);
        const keep: number[] = []; for (let i = 0; i < all.count; i++) if (i % parts === part) keep.push(i);
        const xyz = new Float32Array(keep.length * 3), rgb = new Uint8Array(keep.length * 3);
        keep.forEach((i, j) => { for (let c = 0; c < 3; c++) { xyz[3 * j + c] = all.xyz[3 * i + c] + (hash(i * 11 + c) - 0.5) * 6; rgb[3 * j + c] = all.rgb[3 * i + c]; } });
        onFrame(transformFrame({ camera: id, t, count: keep.length, xyz, rgb }, pose));
      }, 1000 / fps);
    },
    stop() { if (timer) clearInterval(timer); timer = undefined; },
  };
}
