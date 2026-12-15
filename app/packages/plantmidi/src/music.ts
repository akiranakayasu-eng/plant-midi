// Sensor value (0..1) -> note events. Same idea as the firmware (core/plant_core.c): a value is quantised to a scale degree and
// a note starts when the degree changes (not faster than minGap), and ends after hold.
import { degreeCount, scaleNote } from "./scales";
export interface NoteEvent { on: boolean; note: number; velocity: number; channel: number; t: number }
export interface MapperParams { scale: number; root: number; range: number; hold: number; minGap: number; minVel: number; maxVel: number; channel: number }
export interface MapperState { degree: number; lastOn: number; open: { note: number; until: number }[]; prev: number }
export const newMapper = (): MapperState => ({ degree: -1, lastOn: -1e9, open: [], prev: 0 });

/** One tick. Returns the events produced at time t (seconds). */
export function stepMapper(s: MapperState, p: MapperParams, value: number, t: number): NoteEvent[] {
  const out: NoteEvent[] = [];
  s.open = s.open.filter((o) => { if (t >= o.until) { out.push({ on: false, note: o.note, velocity: 0, channel: p.channel, t }); return false; } return true; });
  const v = Math.max(0, Math.min(1, value));
  const n = degreeCount(p.scale, p.root, p.range);
  const degree = Math.min(n - 1, Math.floor(v * n));
  if (degree !== s.degree && t - s.lastOn >= p.minGap && v > 0.02) {
    const note = scaleNote(p.scale, p.root, p.range, degree);
    const vel = Math.round(p.minVel + (p.maxVel - p.minVel) * Math.min(1, Math.abs(v - s.prev) * 4 + v * 0.5));
    out.push({ on: true, note, velocity: Math.max(1, Math.min(127, vel)), channel: p.channel, t });
    s.open.push({ note, until: t + p.hold }); s.degree = degree; s.lastOn = t;
  }
  s.prev = v;
  return out;
}
