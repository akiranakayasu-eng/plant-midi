// First sinks: built-in WebAudio synth, MIDI out (Web MIDI; IAC bus etc. reaches Ableton / software synths / Max). OSC and others come later on the same port.
import type { MusicSink } from "./bus";
import type { NoteEvent } from "./music";

export const noteToHz = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);

export function createSynthSink(ctx: AudioContext): MusicSink {
  const voices = new Map<number, { osc: OscillatorNode; gain: GainNode }>();
  const master = ctx.createGain(); master.gain.value = 0.3; master.connect(ctx.destination);
  return {
    id: "synth", label: "Built-in synth",
    send(events: NoteEvent[]) {
      for (const e of events) {
        const old = voices.get(e.note);
        if (e.on) {
          if (old) { old.osc.stop(); voices.delete(e.note); }
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = "triangle"; osc.frequency.value = noteToHz(e.note);
          gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(e.velocity / 127, ctx.currentTime + 0.02);
          osc.connect(gain).connect(master); osc.start(); voices.set(e.note, { osc, gain });
        } else if (old) {
          old.gain.gain.cancelScheduledValues(ctx.currentTime); old.gain.gain.setValueAtTime(old.gain.gain.value, ctx.currentTime);
          old.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25); old.osc.stop(ctx.currentTime + 0.3); voices.delete(e.note);
        }
      }
    },
    close() { for (const v of voices.values()) v.osc.stop(); voices.clear(); master.disconnect(); },
  };
}

export const noteBytes = (e: NoteEvent): number[] => [(e.on ? 0x90 : 0x80) | ((e.channel - 1) & 0x0f), e.note & 0x7f, e.on ? e.velocity & 0x7f : 0];

export function createMidiOutSink(out: { send(data: number[]): void; name?: string | null }): MusicSink {
  return { id: "midi-out", label: `MIDI out: ${out.name ?? "?"}`, send(events) { for (const e of events) out.send(noteBytes(e)); } };
}
