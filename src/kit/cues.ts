import type { Cue } from "./sound";

/**
 * Sound-cue patterns from the golden videos, so a video's SOUNDS list reads as the story: a pop per part
 * (sound.ts pops), a whoosh per cut (cutWhooshes), a ding per label, a thud per landing, a hum under anything that
 * spins for as long as it spins, strokes for a tool at work, a sparkle on the end card, the same frame as it.
 */

/** A ding on each frame (labels appearing), each a touch higher so a run of them climbs. */
export const dings = (frames: number[], gain = 0.35): Cue[] => frames.map((at, k) => ({ at, kind: "ding", gain, pitch: 1 + (k % 3) * 0.1 }));

/** The thud of a drop landing: drop() in motion.tsx touches down `fall` frames after it starts. */
export const landing = (start: number, fall = 8, gain = 0.5): Cue => ({ at: start + fall, kind: "thud", gain });

/** A hum from frame `from` to frame `to` (a motor, a fan, a drill), its pitch gliding from `pitch` to `pitchTo`. */
export const hum = (from: number, to: number, fps: number, o: { pitch?: number; pitchTo?: number; gain?: number } = {}): Cue =>
  ({ at: from, kind: "hum", dur: Math.max(1, to - from) / fps, pitch: o.pitch ?? 1, to: o.pitchTo ?? o.pitch ?? 1, gain: o.gain ?? 0.2 });

/** n strokes of a tool at work (sawing, brushing, hammering): one cue every `every` frames, pitch alternating. */
export const strokes = (start: number, n: number, every: number, o: { kind?: Cue["kind"]; gain?: number; pitch?: number; alt?: number } = {}): Cue[] =>
  Array.from({ length: n }, (_, k) => ({ at: start + k * every, kind: o.kind ?? "swish", gain: o.gain ?? 0.3, pitch: (o.pitch ?? 1) * (k % 2 ? (o.alt ?? 1) : 1) }));
