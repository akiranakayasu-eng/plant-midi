// Output port for music: anything that can play notes implements MusicSink. The graph's output node publishes here.
import type { NoteEvent } from "./music";
export interface MusicSink { id: string; label: string; send(events: NoteEvent[]): void; close?(): void }
const sinks = new Map<string, MusicSink>();
export const recent: NoteEvent[] = [];
export function addSink(s: MusicSink): void { sinks.set(s.id, s); }
export function removeSink(id: string): void { sinks.get(id)?.close?.(); sinks.delete(id); }
export const sinkIds = (): string[] => [...sinks.keys()];
export function publish(events: NoteEvent[]): void {
  if (!events.length) return;
  recent.push(...events); if (recent.length > 64) recent.splice(0, recent.length - 64);
  for (const s of sinks.values()) s.send(events);
}
