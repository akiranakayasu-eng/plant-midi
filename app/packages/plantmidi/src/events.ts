// Sensor events from the boards (USB MIDI, docs/midi-spec.md). Provisional: the real boards do not exist yet, so the mapping is
// the documented one (plant = Note On/Off + CC90 intensity on ch1, light on ch2; touch16 = notes for pins) and may change when hardware arrives.
export type BoardKind = "plant" | "touch16" | "air" | "prox" | "unknown";
export interface SensorEvent { board: string; type: "note-on" | "note-off" | "cc" | "bend"; channel: number; a: number; b: number; t: number }

/** Guess the board kind from the MIDI port name (provisional; real boards will announce themselves). */
export function boardKind(portName: string): BoardKind {
  const n = portName.toLowerCase();
  if (/touch/.test(n)) return "touch16";
  if (/air|tof/.test(n)) return "air";
  if (/prox/.test(n)) return "prox";
  if (/plant/.test(n)) return "plant";
  return "unknown";
}

/** Parse one channel-voice MIDI message (status + data bytes). Returns null for anything else (SysEx, clock, ...). */
export function parseMidi(board: string, data: ArrayLike<number>, t: number): SensorEvent | null {
  if (data.length < 2) return null;
  const s = data[0], hi = s & 0xf0, channel = (s & 0x0f) + 1;
  if (hi === 0x90) return data[2] > 0 ? { board, type: "note-on", channel, a: data[1], b: data[2], t } : { board, type: "note-off", channel, a: data[1], b: 0, t };
  if (hi === 0x80) return { board, type: "note-off", channel, a: data[1], b: data[2] ?? 0, t };
  if (hi === 0xb0 && data.length >= 3) return { board, type: "cc", channel, a: data[1], b: data[2], t };
  if (hi === 0xe0 && data.length >= 3) return { board, type: "bend", channel, a: ((data[2] << 7) | data[1]) - 8192, b: 0, t };
  return null;
}

/** Latest state per board, updated by feed(). Read by the source node and the panel. */
export interface BoardState { kind: BoardKind; intensity: number; pins: Uint8Array; lastEvent: number; events: number }
const boards = new Map<string, BoardState>();
export const boardStates = (): ReadonlyMap<string, BoardState> => boards;
export function registerBoard(board: string, kind: BoardKind): void { if (!boards.has(board)) boards.set(board, { kind, intensity: 0, pins: new Uint8Array(16), lastEvent: 0, events: 0 }); }
export function resetBoards(): void { boards.clear(); }
export function feed(e: SensorEvent): void {
  let s = boards.get(e.board); if (!s) { registerBoard(e.board, "unknown"); s = boards.get(e.board)!; }
  s.lastEvent = e.t; s.events++;
  if (e.type === "cc" && e.a === 90) s.intensity = e.b / 127;
  else if (e.type === "note-on") { s.pins[e.a % 16] = 1; if (s.kind !== "touch16") s.intensity = Math.max(s.intensity, e.b / 127); }
  else if (e.type === "note-off") s.pins[e.a % 16] = 0;
}
