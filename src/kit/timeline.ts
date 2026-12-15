import { spring } from "remotion";

/**
 * Timing comes from the voice, never typed frame numbers (CAP-03). words.json is written by tools/voice.mjs (or
 * tools/estimate.mjs before any voice exists): [{ w, s, e, line }] with s and e in seconds.
 * Events are keyed to words: at("magnets") is the frame where "magnets" starts.
 */
export type Word = { w: string; s: number; e: number; line: number };

export const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9ऀ-ॿ']+/g, "");

export function timeline(words: Word[], fps: number, tailSec = 1.2) {
  const f = (sec: number) => Math.round(sec * fps);
  const last = words[words.length - 1];
  /** Frame where the n-th (default first) occurrence of a word starts, optionally only within a line. */
  const at = (word: string, o: { line?: number; nth?: number; end?: boolean } = {}) => {
    const hits = words.filter((x) => norm(x.w) === norm(word) && (o.line === undefined || x.line === o.line));
    const hit = hits[o.nth ?? 0];
    if (!hit) throw new Error(`timeline: the word "${word}" is not in the voice${o.line !== undefined ? ` (line ${o.line})` : ""}`);
    return f(o.end ? hit.e : hit.s);
  };
  const lineStart = (line: number) => f((words.find((x) => x.line === line) ?? last).s);
  const lineEnd = (line: number) => f([...words].reverse().find((x) => x.line === line)?.e ?? last.e);
  return {
    fps,
    words,
    at,
    lineStart,
    lineEnd,
    lines: Math.max(...words.map((x) => x.line)) + 1,
    total: f(last.e + tailSec),
    /** Captions: one word at a time, each shown from its start until the next word starts (or its end + 0.4 s). */
    captions: words.map((x, i) => ({ text: x.w, start: f(x.s), end: f(Math.min(words[i + 1]?.s ?? x.e + 0.4, x.e + 0.4)) })),
  };
}
export type Timeline = ReturnType<typeof timeline>;

/** Pop-in: 0 before start, springs to 1 with the reference's small overshoot, about 12 % (MOT-03). For a part
 *  that stands on or beside something, use popIn() or <PopIn> from motion.tsx: no overshoot, grows from its base. */
export const pop = (frame: number, start: number, fps: number) =>
  frame < start ? 0 : spring({ frame: frame - start, fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });

/** 0..1 ramp from a to b frames, clamped. */
export const ramp = (frame: number, a: number, b: number) => Math.min(1, Math.max(0, (frame - a) / Math.max(1, b - a)));

/** Smootherstep easing. */
export const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Seeded random (GL-06): never Math.random in a scene. Same seed, same numbers, in every render tab. */
export const rng = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};
