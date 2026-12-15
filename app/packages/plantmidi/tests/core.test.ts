import { describe, it, expect } from "vitest";
import { scaleNote, SCALES, parseMidi, feed, resetBoards, boardStates, registerBoard, boardKind, simValue, newMapper, stepMapper, noteBytes } from "../src";

describe("scales (same table as core/scales.c)", () => {
  it("has 13 scales; pentatonic major degrees 0..5 from C4", () => {
    expect(SCALES.length).toBe(13);
    expect([0, 1, 2, 3, 4, 5].map((d) => scaleNote(3, 60, 36, d))).toEqual([60, 62, 64, 67, 69, 72]);
  });
  it("never exceeds root+range or 127", () => {
    for (let d = 0; d < 60; d++) { const n = scaleNote(0, 60, 24, d); expect(n).toBeLessThanOrEqual(84); expect(n).toBeGreaterThanOrEqual(60); }
    expect(scaleNote(2, 120, 127, 50)).toBeLessThanOrEqual(127);
  });
});
describe("MIDI parsing and board state", () => {
  it("parses note on/off (velocity 0 = off), CC and bend", () => {
    expect(parseMidi("b", [0x90, 60, 100], 1)).toMatchObject({ type: "note-on", channel: 1, a: 60, b: 100 });
    expect(parseMidi("b", [0x91, 60, 0], 1)).toMatchObject({ type: "note-off", channel: 2 });
    expect(parseMidi("b", [0xb0, 90, 64], 1)).toMatchObject({ type: "cc", a: 90, b: 64 });
    expect(parseMidi("b", [0xe0, 0, 64], 1)).toMatchObject({ type: "bend", a: 0 });
    expect(parseMidi("b", [0xf8], 1)).toBeNull();
  });
  it("tracks CC90 intensity and touch pins per board", () => {
    resetBoards(); registerBoard("t", boardKind("Touch16 USB"));
    expect(boardStates().get("t")!.kind).toBe("touch16");
    feed({ board: "t", type: "note-on", channel: 1, a: 18, b: 90, t: 0 });
    expect(boardStates().get("t")!.pins[2]).toBe(1);
    feed({ board: "t", type: "note-off", channel: 1, a: 18, b: 0, t: 1 });
    expect(boardStates().get("t")!.pins[2]).toBe(0);
    feed({ board: "p", type: "cc", channel: 1, a: 90, b: 127, t: 2 });
    expect(boardStates().get("p")!.intensity).toBe(1);
  });
});
describe("simulator and mapper", () => {
  it("is deterministic and within 0..1", () => {
    for (let t = 0; t < 30; t += 0.37) { const v = simValue(3, 0, t); expect(v).toBe(simValue(3, 0, t)); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
  const p = { scale: 3, root: 60, range: 36, hold: 0.25, minGap: 0.12, minVel: 40, maxVel: 110, channel: 1 };
  it("starts a note when the degree changes, respects minGap, and ends it after hold", () => {
    const m = newMapper(), ev = [...stepMapper(m, p, 0.5, 0), ...stepMapper(m, p, 0.9, 0.05)];
    expect(ev.filter((e) => e.on).length).toBe(1);                // second change within minGap is dropped
    const off = [...stepMapper(m, p, 0.9, 0.2), ...stepMapper(m, p, 0.9, 0.3)];
    expect(off.filter((e) => !e.on).length).toBe(1);
  });
  it("is silent for a near-zero value", () => { expect(stepMapper(newMapper(), p, 0, 0)).toEqual([]); });
  it("encodes MIDI bytes", () => { expect(noteBytes({ on: true, note: 60, velocity: 100, channel: 2, t: 0 })).toEqual([0x91, 60, 100]); expect(noteBytes({ on: false, note: 60, velocity: 0, channel: 1, t: 0 })).toEqual([0x80, 60, 0]); });
});
