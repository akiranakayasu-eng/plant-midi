// Neutral point-cloud parts (candidate to move into nodebase): a frame of coloured 3D points from one camera, and a source of frames.
// Units: millimetres, right-handed, +Y up. Colours 0..255.
export interface PointFrame { camera: string; t: number; count: number; xyz: Float32Array; rgb: Uint8Array }
export interface PointSource { id: string; label: string; start(onFrame: (f: PointFrame) => void): void; stop(): void }
/** Row-major 4x4 pose (camera -> world). */
export type Pose = readonly number[];
export const IDENTITY: Pose = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
