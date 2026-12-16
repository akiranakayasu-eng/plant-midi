import type { NodeTypeDef, Plugin, PortDef } from "nodebase/packages/core/src";
import { simValue } from "./sim";
import { boardStates } from "./events";
import { newMapper, stepMapper, type MapperParams, type MapperState, type NoteEvent } from "./music";
import { publish } from "./bus";
import { SCALES } from "./scales";
import { sensorPanel } from "./panel";
import { cloudPanel, SENSOR_NODE } from "./cloudPanel";

const bundle = (name: string, def?: unknown): PortDef => ({ name, type: "bundle", default: def ?? new Float32Array(0) });
// Note events travel on a "bundle" port (the base has a fixed port-type list); the value is a NoteEvent[].
const notesPort = (name: string): PortDef => ({ name, type: "bundle", default: [] as unknown });
const P = (name: string, d: unknown, min?: number, max?: number, group?: string) => ({ name, default: d, min, max, group });
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

const simSource: NodeTypeDef = {
  type: "plantmidi.source.sim", category: "Sensors", tags: ["source"], timeDependent: true,
  params: [P("channels", 1, 1, 16), P("seed", 1, 0, 9999), P("activity", 0.6, 0, 1)],
  inputs: () => [], outputs: () => [bundle("value")],
  evaluate(c) {
    const n = Math.max(1, Math.min(16, Math.floor(num(c.params.channels, 1))));
    c.outputs.value = Float32Array.from({ length: n }, (_, i) => simValue(num(c.params.seed, 1), i, c.time, num(c.params.activity, 0.6)));
  },
};

/** Reads a connected board (USB MIDI). `board` is the MIDI port name; empty = the first board seen. */
const midiSource: NodeTypeDef = {
  type: "plantmidi.source.midi", category: "Sensors", tags: ["source"], timeDependent: true,
  params: [P("board", "")],
  inputs: () => [], outputs: () => [bundle("value"), bundle("pins")],
  evaluate(c) {
    const want = String(c.params.board ?? ""), all = boardStates();
    const s = want ? all.get(want) : all.values().next().value;
    c.outputs.value = Float32Array.of(s ? s.intensity : 0);
    c.outputs.pins = s ? Float32Array.from(s.pins) : new Float32Array(16);
  },
};

const mapperParams = (p: Record<string, unknown>): MapperParams => ({
  scale: num(p.scale, 3), root: num(p.root, 60), range: num(p.range, 36), hold: num(p.hold, 0.25), minGap: num(p.minGap, 0.12),
  minVel: num(p.minVel, 40), maxVel: num(p.maxVel, 110), channel: num(p.channel, 1),
});
const notesNode: NodeTypeDef = {
  type: "plantmidi.music.notes", category: "Music", tags: ["music"], timeDependent: true,
  params: [P("scale", 3, 0, SCALES.length - 1), P("root", 60, 0, 127), P("range", 36, 0, 127), P("hold", 0.25, 0.02, 5), P("minGap", 0.12, 0, 5), P("minVel", 40, 1, 127), P("maxVel", 110, 1, 127), P("channel", 1, 1, 16)],
  inputs: () => [bundle("value", Float32Array.of(0))], outputs: () => [notesPort("notes")],
  evaluate(c) {
    const st = c.state as { m?: MapperState }; const m = (st.m ??= newMapper());
    const v = c.inputs.value as Float32Array, p = mapperParams(c.params);
    c.outputs.notes = stepMapper(m, p, v.length ? v[0] : 0, c.time);
  },
};

/** Hands the notes to every sink on the output port (built-in synth, MIDI out, ...). */
const sinkNode: NodeTypeDef = {
  type: "plantmidi.output.sink", category: "Output", tags: ["output"], timeDependent: true,
  params: [], inputs: () => [notesPort("notes")], outputs: () => [],
  evaluate(c) { publish((c.inputs.notes as NoteEvent[]) ?? []); },
};

/** Marks where a sensor is mounted (millimetres, +Y up) and how far it senses (radius). Passes its value through; the Cloud panel lights the points around it. */
const sensorPlace: NodeTypeDef = {
  type: SENSOR_NODE, category: "Sensors", tags: ["source"], timeDependent: true,
  params: [P("x", -700, -20000, 20000, "Position"), P("y", 400, -20000, 20000, "Position"), P("z", 500, -20000, 20000, "Position"), P("radius", 350, 10, 5000, "Footprint")],
  inputs: () => [bundle("value", Float32Array.of(0))], outputs: () => [bundle("value")],
  evaluate(c) { c.outputs.value = c.inputs.value as Float32Array; },
};

export const plantmidiPlugin: Plugin = {
  id: "plantmidi", version: "0.1.0",
  register(host) {
    for (const n of [simSource, midiSource, notesNode, sinkNode, sensorPlace]) host.registerNodeType(n);
    host.registerPanel(sensorPanel); host.registerPanel(cloudPanel);
  },
};
