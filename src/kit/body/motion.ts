/**
 * Motion helpers for creatures. Every one is a pure function of the frame number (and a seed), so every render
 * tab draws the same pose (never Math.random, never clocks, never useFrame). Feed them useCurrentFrame().
 */
import { ease } from "../timeline";

const hash = (n: number, seed: number) => {
  let x = (n * 374761393 + seed * 668265263) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Breathing: a small scale offset (about +-1.5 %) to add to the torso, rate in breaths a second. */
export const breathe = (f: number, fps = 30, rate = 0.3, amp = 0.015) => amp * Math.sin((f / fps) * rate * Math.PI * 2);

/** Blink: 0 open .. 1 shut. One quick blink (about 5 frames) at a seeded moment in every `every` seconds. */
export const blink = (f: number, fps = 30, seed = 1, every = 3) => {
  const P = Math.round(every * fps), k = Math.floor(f / P);
  const at = k * P + Math.round(hash(k, seed) * (P - 10)) + 2;
  const d = f - at;
  return d < 0 || d > 5 ? 0 : 1 - Math.abs(d - 2.5) / 2.5;
};

/** Ear twitch: an angle in radians, a quick flick (about 8 frames) at seeded moments, else 0. */
export const twitch = (f: number, fps = 30, seed = 7, every = 2.5, amp = 0.35) => {
  const P = Math.round(every * fps), k = Math.floor(f / P);
  if (hash(k, seed + 3) < 0.35) return 0; // some periods stay still
  const at = k * P + Math.round(hash(k, seed) * (P - 12));
  const d = f - at;
  return d < 0 || d > 8 ? 0 : amp * Math.sin((d / 8) * Math.PI) * (d < 3 ? 1 : 0.7);
};

/** Tail sway phase in cycles (pass it to <Tail sway>): `speed` cycles a second. */
export const sway = (f: number, fps = 30, speed = 0.6) => (f / fps) * speed;

/** A head turn from one [yaw, pitch] to another between frames a and b, eased. */
export const headTurn = (f: number, a: number, b: number, from: [number, number], to: [number, number]): [number, number] => {
  const t = ease(clamp01((f - a) / Math.max(1, b - a)));
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};

/** Grip or curl: 0 open .. 1 closed between frames a and b, eased; release from c to d if given. */
export const grip = (f: number, a: number, b: number, c = Infinity, d = Infinity) =>
  ease(clamp01((f - a) / Math.max(1, b - a))) * (1 - ease(clamp01((f - c) / Math.max(1, d - c))));

/** Per-digit curl with a small ripple (the little finger closes first), for a natural fist. */
export const curlDigits = (curl: number, n: number, ripple = 0.18) =>
  Array.from({ length: n }, (_, i) => clamp01(curl * (1 + ripple) - ripple * (1 - i / Math.max(1, n - 1))));

/** Chewing: 0 shut .. 1 open, `rate` chews a second while on (on: 0..1 fades it). */
export const chew = (f: number, fps = 30, rate = 1.6, on = 1) => on * Math.max(0, Math.sin((f / fps) * rate * Math.PI * 2));

export type LimbPose = { swing: number; spread?: number; bend: number; wrist?: number };
export type Gait = { fl: LimbPose; fr: LimbPose; hl: LimbPose; hr: LimbPose; bob: number; roll: number };

/** Four-legged walk cycle at phase t (cycles): diagonal pairs move together, the lifted leg bends its knee, the
 *  body bobs twice a cycle (bob is a share of hip height). stride in radians of leg swing. Move the root forward about 2.2 leg lengths a cycle. */
export const walkCycle = (t: number, stride = 0.42): Gait => {
  const a = t * Math.PI * 2;
  const leg = (ph: number, front: boolean): LimbPose => {
    const s = Math.sin(a + ph), lift = Math.max(0, Math.cos(a + ph));
    return { swing: -s * stride, bend: (front ? 1 : -1) * lift * stride * 1.4 };
  };
  return {
    fl: leg(0, true), hr: leg(0, false), fr: leg(Math.PI, true), hl: leg(Math.PI, false),
    bob: Math.abs(Math.sin(a)) * 0.03, roll: Math.sin(a) * 0.03,
  };
};

/** Idle life in one call: breathing, blinks, ear twitches (left and right on their own seeds) and a slow tail
 *  sway, for any creature standing about. Spread it into a CreaturePose: { ...idle(f, 3), head: [...] }. */
export const idle = (f: number, seed = 1, fps = 30) => ({
  breathe: breathe(f, fps), blink: blink(f, fps, seed), twitch: [twitch(f, fps, seed + 11), twitch(f, fps, seed + 29)] as [number, number],
  sway: sway(f, fps, 0.45),
});
