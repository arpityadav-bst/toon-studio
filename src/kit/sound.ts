/**
 * Sound cues (SND): every effect is synthesized in code by tools/sound.mjs (no sample files, no licences), so a
 * video lists what happens when, keyed to the same frames as the picture. The music bed is synthesized too.
 *
 * kinds: pop (a part pops in), click (snaps on), whoosh (a camera cut or a big move), swish (a small move),
 * ding (a label appears), thud (a landing), wind (a gust, use dur), hum (a motor or fan, use dur, pitch, to),
 * riser (builds tension, use dur), sparkle (the end card).
 */
export type CueKind = "pop" | "click" | "whoosh" | "swish" | "ding" | "thud" | "wind" | "hum" | "riser" | "sparkle";
export type Cue = { at: number; kind: CueKind; gain?: number; dur?: number; pitch?: number; to?: number };

/** Music bed: a light plucked loop, ducked under the voice. mood picks the chord loop; set off for silence. */
export type Music = { mood?: "bright" | "curious" | "calm" | "off"; bpm?: number; gain?: number };

/** Cues for parts popping in, one per frame in the list. */
export const pops = (frames: number[], gain = 0.7): Cue[] => frames.map((at, k) => ({ at, kind: "pop", gain, pitch: 1 + (k % 4) * 0.08 }));

/** A whoosh on every camera cut in a shot list (keys marked cut: true). */
export const cutWhooshes = (keys: { at: number; cut?: boolean }[], gain = 0.5): Cue[] =>
  keys.filter((k) => k.cut).map((k) => ({ at: Math.max(0, k.at - 4), kind: "whoosh", gain }));
