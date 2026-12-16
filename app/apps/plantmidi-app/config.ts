// plant-midi PC app (app side): which plugins to embed. The base and the shell do not know this file.
// Build: npm run build:shell   (NODEBASE_APP points here; see tools/build-shell.sh)
import type { Graph, Plugin } from "nodebase/packages/core/src";
import { createHistory } from "nodebase/packages/core/src";
import { stdPlugin } from "nodebase/packages/std/src";
import { createElement, Fragment } from "react";
import { makeLayout, standardFourPanel, loadUiCore, ResetLayoutButton, VersionLabel, createOneUndo } from "nodebase/packages/app-kit/src";
import { plantmidiPlugin } from "../../packages/plantmidi/src";

export const plugins: Plugin[] = [stdPlugin, plantmidiPlugin];
export const jobIds: string[] = [];
export const spawnWorker = (): Worker => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

/** Start screen: simulated sensor -> notes -> output, and the same sensor placed at the synthetic pot (so it plays and glows without any board). */
export function extend(graph: Graph): void {
  graph.nodes.length = 0; graph.edges.length = 0; graph.groups.length = 0;
  const n = (id: string, type: string, pos: [number, number], params: Record<string, unknown> = {}) => graph.nodes.push({ id, type, pos, params });
  n("pm.sim", "plantmidi.source.sim", [40, 80], { channels: 1 });
  n("pm.notes", "plantmidi.music.notes", [340, 80], { scale: 3 });
  n("pm.out", "plantmidi.output.sink", [640, 80]);
  n("pm.place", "plantmidi.sensor.place", [340, 260], { x: -700, y: 400, z: 500, radius: 350 });
  graph.edges.push({ from: ["pm.sim", "value"], to: ["pm.notes", "value"] }, { from: ["pm.notes", "notes"], to: ["pm.out", "notes"] }, { from: ["pm.sim", "value"], to: ["pm.place", "value"] });
}

export async function makeHost(graph: Graph) {
  const core = await loadUiCore();
  const one = createOneUndo(core);
  return {
    layout: makeLayout(graph, core, { appId: "plant-midi", standard: standardFourPanel }),
    toolbarExtra: createElement(Fragment, null, createElement(VersionLabel), createElement(ResetLayoutButton)),
    historyFor: (g: Graph, owner: string) => { const h = createHistory(g, { max: Infinity, onStep: one.onStep(owner) }); one.detach(owner); one.attach(owner, h); return h; },
    undoRedo: (redo: boolean) => { if (redo) one.redo(); else one.undo(); },
  };
}
