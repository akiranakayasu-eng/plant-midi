// The 13 scales of docs/midi-spec.md, same table as core/scales.c (the firmware). Intervals in semitones from the root.
export const SCALES: readonly { name: string; intervals: readonly number[] }[] = [
  { name: "Major", intervals: [0, 2, 4, 5, 7, 9, 11] },
  { name: "Natural minor", intervals: [0, 2, 3, 5, 7, 8, 10] },
  { name: "Chromatic", intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { name: "Pentatonic major", intervals: [0, 2, 4, 7, 9] },
  { name: "Pentatonic minor", intervals: [0, 3, 5, 7, 10] },
  { name: "Mixolydian", intervals: [0, 2, 4, 5, 7, 9, 10] },
  { name: "Dorian", intervals: [0, 2, 3, 5, 7, 9, 10] },
  { name: "Minor blues", intervals: [0, 3, 5, 6, 7, 10] },
  { name: "Hirajoshi", intervals: [0, 2, 3, 7, 8] },
  { name: "Whole tone", intervals: [0, 2, 4, 6, 8, 10] },
  { name: "Lydian", intervals: [0, 2, 4, 6, 7, 9, 11] },
  { name: "Phrygian", intervals: [0, 1, 3, 5, 7, 8, 10] },
  { name: "Harmonic minor", intervals: [0, 2, 3, 5, 7, 8, 11] },
];

/** MIDI note for a scale degree (0 = root). Clamped so it never exceeds root+range or 127. */
export function scaleNote(scale: number, root: number, range: number, degree: number): number {
  const iv = SCALES[Math.max(0, Math.min(SCALES.length - 1, Math.floor(scale)))].intervals;
  const limit = Math.min(Math.max(0, range), 127 - root);
  let octave = Math.floor(degree / iv.length), idx = degree % iv.length;
  if (octave > Math.floor(limit / 12)) { octave = Math.floor(limit / 12); idx = iv.length - 1; }
  let note = root + octave * 12 + iv[idx];
  while (note > root + limit && note - 12 >= root) note -= 12;
  return Math.min(127, note);
}

/** Number of distinct degrees that fit in the range (for mapping a 0..1 value to a degree). */
export function degreeCount(scale: number, root: number, range: number): number {
  const iv = SCALES[Math.max(0, Math.min(SCALES.length - 1, Math.floor(scale)))].intervals;
  let n = 0;
  while (scaleNote(scale, root, range, n) <= root + Math.min(range, 127 - root) && n < 1000) { n++; if (scaleNote(scale, root, range, n) === scaleNote(scale, root, range, n - 1)) break; }
  return Math.max(1, Math.min(n, 128 * iv.length));
}
