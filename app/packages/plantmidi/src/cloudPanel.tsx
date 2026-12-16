// Screen part "plantmidi.cloud": live 3D point cloud (or voxels) from one or more cameras, with each placed sensor shown as a ring.
// The points inside a sensor's ring glow with that sensor's value (so a touched plant lights up). Uses the base's Controls only.
import { createElement as h, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { PanelApi, PanelDef } from "nodebase/packages/core/src";
import { ChoiceButton } from "nodebase/packages/ui/src/Controls";
import { createCloudRenderer, createSyntheticSource, createWebSocketSource, mergeFrames, poseFrom, voxelize, type Highlight, type PointFrame, type PointSource } from "../../vision-points/src";

export const SENSOR_NODE = "plantmidi.sensor.place";
type View = "points" | "voxels"; type Src = "synthetic" | "bridge";
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

function Cloud({ api }: { api: PanelApi }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>("points"), [src, setSrc] = useState<Src>("synthetic"), [url, setUrl] = useState("ws://127.0.0.1:8765"), [status, setStatus] = useState("");
  const viewRef = useRef(view); viewRef.current = view;
  useEffect(() => {
    const canvas = cv.current!; let r: ReturnType<typeof createCloudRenderer>;
    try { r = createCloudRenderer(canvas); } catch (e) { setStatus(`WebGL2 is not available: ${String(e)}`); return; }
    const frames = new Map<string, PointFrame>(), glow = new Map<string, number>();
    const sources: PointSource[] = src === "synthetic"
      ? [createSyntheticSource("cam-A", "Camera A (synthetic)", poseFrom(0, 0, 0), 15, 0, 2), createSyntheticSource("cam-B", "Camera B (synthetic)", poseFrom(0, 0, 0), 15, 1, 2)]
      : [createWebSocketSource("bridge", "Bridge", url)];
    sources.forEach((s) => s.start((f) => frames.set(f.camera, f)));
    const orbit = { yaw: 0.6, pitch: 0.35, dist: 3600, target: [0, 500, 0] as [number, number, number] };
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!drag) return; orbit.yaw -= (e.clientX - drag.x) * 0.008; orbit.pitch = Math.max(-1.4, Math.min(1.4, orbit.pitch + (e.clientY - drag.y) * 0.008)); drag = { x: e.clientX, y: e.clientY }; };
    const up = () => { drag = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); orbit.dist = Math.max(600, Math.min(15000, orbit.dist * Math.exp(e.deltaY * 0.001))); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("wheel", wheel, { passive: false });
    let raf = 0, last = 0, n = 0;
    const loop = (now: number) => {
      const hi: Highlight[] = [];
      for (const node of api.getGraph().nodes) {
        if (node.type !== SENSOR_NODE) continue;
        const out = api.getOutput(node.id, "value") as Float32Array | undefined, v = out && out.length ? out[0] : 0;
        const lit = Math.max(0, Math.min(1, (v - 0.1) / 0.5)), g = Math.max(lit, (glow.get(node.id) ?? 0) * 0.93); glow.set(node.id, g);   // quick attack, slow fade; a sensor value of 0.1..0.6 maps to no glow..full glow (values rarely reach 1)
        hi.push({ x: num(node.params.x, 0), y: num(node.params.y, 0), z: num(node.params.z, 0), radius: num(node.params.radius, 350), intensity: g });
      }
      r.setHighlights(hi); r.setOrbit(orbit);
      if (now - last > 66 && frames.size) {   // ~15 fps upload
        last = now; let m = mergeFrames([...frames.values()]);
        if (viewRef.current === "voxels") m = voxelize(m, 60);
        r.setPoints(m.xyz, m.rgb, m.count); r.setPointSize(viewRef.current === "voxels" ? 9 : 4); n = m.count;
        setStatus(`${frames.size} camera(s), ${n} points`);
      }
      r.draw(); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); sources.forEach((s) => s.stop()); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("wheel", wheel); r.dispose(); };
  }, [src, url, api]);
  const row = { display: "flex", gap: 8, alignItems: "center", padding: "4px 8px", height: 32, overflow: "hidden" } as const;
  return h("div", { style: { font: "12px sans-serif", color: "var(--fg, #ddd)" } },
    h("div", { style: row },
      h(ChoiceButton, { value: view, options: [{ value: "points", label: "Points" }, { value: "voxels", label: "Voxels" }], onChange: (v: string | number) => setView(v as View) }),
      h(ChoiceButton, { value: src, options: [{ value: "synthetic", label: "Source: synthetic" }, { value: "bridge", label: "Source: bridge" }], onChange: (v: string | number) => setSrc(v as Src) }),
      src === "bridge" ? h("input", { value: url, onChange: (e: { target: { value: string } }) => setUrl(e.target.value), style: { flex: "1 1 auto", minWidth: 0 }, "aria-label": "Bridge URL" }) : null),
    h("canvas", { ref: cv, style: { display: "block", width: "100%", height: 360, touchAction: "none", background: "#0a0c10", cursor: "grab" } }),
    h("div", { style: { ...row, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } }, status || "…"));
}

export const cloudPanel: PanelDef = {
  id: "plantmidi.cloud", title: "Cloud", icon: "cube", minSize: { w: 360, h: 420 }, regions: ["main", "side"], minInstances: 0, maxInstances: 1, slot: "side",
  mount(container, api) { const root = createRoot(container as HTMLElement); root.render(h(Cloud, { api })); return () => root.unmount(); },
};
