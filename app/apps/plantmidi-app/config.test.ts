import { describe, it, expect, beforeEach } from "vitest";
import { Registry, createEngine, type Graph } from "nodebase/packages/core/src";
import { plugins, extend } from "./config";
import { addSink, removeSink, type NoteEvent } from "../../packages/plantmidi/src";

describe("plantmidi-app start graph", () => {
  beforeEach(() => removeSink("t"));
  it("registers the nodes and the sensors panel, and plays notes from the simulated sensor", () => {
    const registry = new Registry(); for (const p of plugins) registry.use(p);
    expect(registry.panels.has("plantmidi.sensors")).toBe(true); expect(registry.panels.has("plantmidi.cloud")).toBe(true);
    expect([...registry.nodeTypes.keys()].filter((k) => k.startsWith("plantmidi.")).length).toBe(5);
    const got: NoteEvent[] = []; addSink({ id: "t", label: "t", send: (e) => got.push(...e) });
    const graph: Graph = { schemaVersion: 2, plugins: [], nodes: [], edges: [], groups: [], assets: [] };
    extend(graph);
    const engine = createEngine(graph, registry, { dt: 0.05, seed: 1 });
    for (let i = 0; i < 400; i++) engine.tick();           // 20 s
    expect(got.filter((e) => e.on).length).toBeGreaterThan(3);
    expect(got.filter((e) => e.on).length - got.filter((e) => !e.on).length).toBeLessThanOrEqual(4); // notes end after hold
  });
});
