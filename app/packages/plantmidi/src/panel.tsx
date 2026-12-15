// Screen part "plantmidi.sensors": connected boards, latest notes, and the output switches (built-in synth, MIDI out).
// Uses the base's Controls only (no raw HTML buttons).
import { createElement as h, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { PanelDef } from "nodebase/packages/core/src";
import { ToggleButton, ChoiceButton } from "nodebase/packages/ui/src/Controls";
import { boardStates, boardKind, feed, parseMidi, registerBoard } from "./events";
import { addSink, removeSink, recent } from "./bus";
import { createSynthSink, createMidiOutSink } from "./sinks";

interface MidiPort { id: string; name?: string | null; onmidimessage: ((e: { data: Uint8Array }) => void) | null }
interface MidiAccess { inputs: Map<string, MidiPort>; outputs: Map<string, MidiPort & { send(d: number[]): void }>; onstatechange: (() => void) | null }

function Sensors() {
  const [, tick] = useState(0);
  const [synth, setSynth] = useState(false);
  const [outId, setOutId] = useState("none");
  const [access, setAccess] = useState<MidiAccess | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 100); return () => clearInterval(id); }, []);
  useEffect(() => {
    const nav = navigator as unknown as { requestMIDIAccess?: () => Promise<MidiAccess> };
    if (!nav.requestMIDIAccess) { setErr("Web MIDI is not available here. / この環境では Web MIDI が使えません。"); return; }
    let a: MidiAccess | null = null;
    const attach = () => { if (!a) return; for (const p of a.inputs.values()) { const name = p.name ?? p.id; registerBoard(name, boardKind(name)); p.onmidimessage = (m) => { const e = parseMidi(name, m.data, performance.now() / 1000); if (e) feed(e); }; } setAccess({ ...a, inputs: a.inputs, outputs: a.outputs } as MidiAccess); };
    nav.requestMIDIAccess().then((m) => { a = m; m.onstatechange = attach; attach(); }, (e) => setErr(String(e)));
    return () => { if (a) { a.onstatechange = null; for (const p of a.inputs.values()) p.onmidimessage = null; } };
  }, []);
  useEffect(() => {
    if (!synth) return; const ctx = new AudioContext(); addSink(createSynthSink(ctx));
    return () => { removeSink("synth"); void ctx.close(); };
  }, [synth]);
  useEffect(() => {
    removeSink("midi-out"); const o = outId !== "none" ? access?.outputs.get(outId) : undefined;
    if (o) addSink(createMidiOutSink(o)); return () => removeSink("midi-out");
  }, [outId, access]);
  const outs = access ? [...access.outputs.values()] : [];
  const row = { display: "flex", gap: 8, alignItems: "center", padding: "4px 8px" } as const;
  return h("div", { style: { font: "12px sans-serif", color: "var(--fg, #ddd)" } },
    h("div", { style: row }, h(ToggleButton, { on: synth, onToggle: () => setSynth(!synth), title: "Built-in synth", children: "Synth" }),
      h(ChoiceButton, { value: outId, options: [{ value: "none", label: "MIDI out: none" }, ...outs.map((o) => ({ value: o.id, label: `MIDI out: ${o.name ?? o.id}` }))], onChange: (v: string | number) => setOutId(String(v)) })),
    err ? h("div", { style: row }, err) : null,
    h("div", { style: { ...row, flexDirection: "column", alignItems: "stretch" } },
      boardStates().size === 0 ? h("div", null, "No boards. Use the simulated source, or connect a board. / 基板なし。疑似センサーを使うか基板をつなぎます。") : null,
      [...boardStates()].map(([name, s]) => h("div", { key: name, style: { display: "flex", gap: 8 } },
        h("span", { style: { flex: "1 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, `${name} (${s.kind})`),
        h("span", { style: { width: 64, textAlign: "right", fontVariantNumeric: "tabular-nums" } }, s.intensity.toFixed(2)),
        h("span", { style: { width: 64, textAlign: "right", fontVariantNumeric: "tabular-nums" } }, String(s.events))))),
    h("div", { style: { ...row, height: 120, overflow: "hidden", flexDirection: "column", alignItems: "stretch", fontVariantNumeric: "tabular-nums" } },
      recent.slice(-6).reverse().map((e, i) => h("div", { key: i }, `${e.on ? "on " : "off"} ${String(e.note).padStart(3)} v${String(e.velocity).padStart(3)} ch${e.channel}`))));
}

export const sensorPanel: PanelDef = {
  id: "plantmidi.sensors", title: "Sensors", icon: "plant", minSize: { w: 280, h: 240 }, regions: ["main", "side"], minInstances: 0, maxInstances: 1, slot: "side",
  mount(container) { const root = createRoot(container as HTMLElement); root.render(h(Sensors)); return () => root.unmount(); },
};
