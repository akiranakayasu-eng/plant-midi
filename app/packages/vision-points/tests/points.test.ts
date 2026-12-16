import { describe, it, expect } from "vitest";
import { poseFrom, transformFrame, mergeFrames, voxelize, syntheticScene, encodeFrame, decodeFrame, IDENTITY } from "../src";

const frame = (pts: number[][]) => ({ camera: "c", t: 1.5, count: pts.length, xyz: Float32Array.from(pts.flat()), rgb: Uint8Array.from(pts.flatMap(() => [10, 20, 30])) });
describe("transform", () => {
  it("identity keeps points; translation moves them", () => {
    expect(Array.from(transformFrame(frame([[1, 2, 3]]), IDENTITY).xyz)).toEqual([1, 2, 3]);
    expect(Array.from(transformFrame(frame([[1, 2, 3]]), poseFrom(10, 20, 30)).xyz)).toEqual([11, 22, 33]);
  });
  it("yaw 90 degrees turns +X into -Z", () => {
    const p = Array.from(transformFrame(frame([[1, 0, 0]]), poseFrom(0, 0, 0, 90)).xyz);
    expect(p[0]).toBeCloseTo(0, 4); expect(p[2]).toBeCloseTo(-1, 4);
  });
  it("merges frames", () => { expect(mergeFrames([frame([[0, 0, 0]]), frame([[1, 1, 1], [2, 2, 2]])]).count).toBe(3); });
});
describe("voxelize", () => {
  it("keeps one point per cell and snaps to the cell centre", () => {
    const v = voxelize(frame([[10, 10, 10], [20, 20, 20], [150, 10, 10]]), 100);
    expect(v.count).toBe(2); expect(Array.from(v.xyz.subarray(0, 3))).toEqual([50, 50, 50]);
  });
  it("shrinks a dense cloud", () => { const s = syntheticScene(1); expect(voxelize(s, 100).count).toBeLessThan(s.count / 3); });
});
describe("wire format", () => {
  it("round-trips a frame (millimetre rounding)", () => {
    const f = frame([[1.4, -2.6, 3000], [-32000, 5, 6]]), d = decodeFrame(encodeFrame(f))!;
    expect(d.camera).toBe("c"); expect(d.t).toBe(1.5); expect(d.count).toBe(2);
    expect(Array.from(d.xyz)).toEqual([1, -3, 3000, -32000, 5, 6]); expect(Array.from(d.rgb)).toEqual([10, 20, 30, 10, 20, 30]);
  });
  it("rejects garbage and truncated messages", () => {
    expect(decodeFrame(new ArrayBuffer(4))).toBeNull();
    const ok = encodeFrame(frame([[1, 2, 3]])); expect(decodeFrame(ok.slice(0, ok.byteLength - 1))).toBeNull();
    const bad = new Uint8Array(ok.slice(0)); bad[0] = 0; expect(decodeFrame(bad.buffer)).toBeNull();
  });
});
