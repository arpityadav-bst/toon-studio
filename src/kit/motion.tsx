import React from "react";
import * as THREE from "three";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ease, ramp } from "./timeline";

/**
 * Motion helpers: the timing patterns the golden videos were polished with, so every video gets them. Every value
 * comes from the frame number. Build every part with its base (the point that touches what it stands on) at its
 * origin: then a pop-in, a drop and a set-down all keep that base where it belongs.
 */
type V3 = [number, number, number];
const SPRING = { damping: 11, stiffness: 140, mass: 0.7 }; // the house spring (the raw pop() in timeline.ts)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Pop-in amount, 0 before `start`, then a quick spring to 1. overshoot 0 (default) stops at 1 and stays there, so a
 * part never grows past its own size into a neighbour; 1 is the full spring (about 12 % past), for things with room
 * all round (a ring, an arrow, a part alone on the table). pop() in timeline.ts is the same spring with overshoot 1.
 */
export const popIn = (frame: number, start: number, fps: number, overshoot = 0) => {
  if (frame < start) return 0;
  const at = (k: number) => spring({ frame: k, fps, config: SPRING });
  const s = at(frame - start);
  if (overshoot >= 1) return s;
  for (let k = 0; k <= Math.min(frame - start, 90); k++) if (at(k) >= 1) return 1 + Math.max(0, s - 1) * overshoot; // once full, never dips back
  return s;
};

/** 0..1 for a thing shown from `from` to `to`: fades in over `fin` frames and out over `fout` (0 = a hard cut). */
export const fade = (f: number, from: number, to: number, fin = 5, fout = 5) =>
  f < from || f >= to ? 0 : Math.min(1, fin ? (f - from) / fin : 1, fout ? (to - f) / fout : 1);

/** A smooth on/off envelope (a flow starting and stopping, a glow): ramps up after `from`, down before `to`. */
export const envelope = (f: number, from: number, to: number, fin = 10, fout = 10) =>
  ramp(f, from, from + fin) * (1 - ramp(f, to - fout, to));

/** Pop in at `from`, shrink away over the `out` frames before `to`: a ring, an arrow, a tool that comes and goes. */
export const life = (f: number, from: number, to: number, fps: number, o: { out?: number; overshoot?: number } = {}) =>
  f < from || f >= to ? 0 : popIn(f, from, fps, o.overshoot ?? 0) * (1 - ramp(f, to - (o.out ?? 6), to));

/**
 * The hook shows the finished hero; the build starts after it. hooked(f, introEnd)(v) is 1 during the hook and v
 * after, so one line keeps every part whole in the hook: const built = hooked(f, E.introEnd); built(popIn(...)).
 */
export const hooked = (f: number, introEnd: number) => (v: number) => (f < introEnd ? 1 : v);

/**
 * Pops its children in about `anchor` (default the origin: their base), so a part standing on something never
 * lifts off it or sinks into it while it grows. axes "y" grows it upward only (a wall rising, a plant sprouting),
 * "xz" spreads it out flat. With `until`, it shrinks away over `out` frames before that frame.
 */
export const PopIn: React.FC<{
  at: number; until?: number; out?: number; anchor?: V3; overshoot?: number; axes?: "xyz" | "y" | "xz"; children: React.ReactNode;
}> = ({ at, until, out = 6, anchor = [0, 0, 0], overshoot = 0, axes = "xyz", children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = until === undefined ? popIn(f, at, fps, overshoot) : life(f, at, until, fps, { out, overshoot });
  if (s <= 0.001) return null;
  const k = Math.max(0.0001, s);
  const sc: V3 = axes === "y" ? [1, k, 1] : axes === "xz" ? [k, 1, k] : [k, k, k];
  return (
    <group position={anchor} scale={sc}>
      <group position={[-anchor[0], -anchor[1], -anchor[2]]}>{children}</group>
    </group>
  );
};

/**
 * A drop onto a surface: the height above the resting pose at frame f (null before `start`). It falls `height`
 * metres in `fall` frames, speeding up, then bounces a little and never goes below the surface. Tag the part
 * restOn only once it has settled (about fall + 3 * decay frames after start); a thud belongs at start + fall.
 */
export const drop = (f: number, start: number, o: { height?: number; fall?: number; bounce?: number; period?: number; decay?: number } = {}) => {
  if (f < start) return null;
  const { height = 0.4, fall = 8, bounce = 0.025, period = 9, decay = 7 } = o;
  const t = Math.min(1, (f - start) / fall);
  const b = f >= start + fall ? Math.abs(Math.sin(((f - start - fall) / period) * Math.PI)) * bounce * Math.exp(-(f - start - fall) / decay) : 0;
  return (1 - t * t) * height + b;
};

/** A gentle hover or breathing bob (metres), so a finished hero never sits dead still. */
export const bob = (f: number, amp = 0.005, rate = 0.11, from = 0) => Math.sin((f - from) * rate) * amp;

/**
 * Total turn (radians) at frame f for a speed in degrees a frame that may change: the sum of the speeds from frame
 * `from`, so a change of speed never makes the part jump. Keep every speed under maxSpin(blades).
 */
export const spinAngle = (f: number, degPerFrame: (k: number) => number, from = 0) => {
  let a = 0;
  for (let k = from; k < f; k++) a += degPerFrame(k);
  return (a * Math.PI) / 180;
};
/** The fastest a part with n identical blades or spokes may turn, in degrees a frame, before it strobes. */
export const maxSpin = (blades?: number) => (blades ? 162 / blades : 60);

/** A position and a turn: where a part is. */
export type Pose = { p: THREE.Vector3; q: THREE.Quaternion };
export const pose = (p: V3, euler: V3 = [0, 0, 0], order: THREE.EulerOrder = "XYZ"): Pose =>
  ({ p: new THREE.Vector3(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler, order)) });
/** A pose given inside a moving parent (a board inside a shelf that stands up), in the parent's space. */
export const inFrame = (frame: Pose, local: Pose): Pose =>
  ({ p: local.p.clone().applyQuaternion(frame.q).add(frame.p), q: frame.q.clone().multiply(local.q) });

const warned = new Set<string>();
/**
 * Lift, turn, set down: a part moving from one pose to another rises `lift` metres straight up first, turns while
 * it travels, and comes down last, so it never sweeps through what is under or beside it. a is 0..1 (a ramp);
 * `phase` is the share of the time spent rising and again setting down. Warns once if the two poses differ by
 * more than about 100 degrees: such a turn swings the part through its neighbours; use a simpler lying pose.
 */
export const liftMove = (from: Pose, to: Pose, a: number, lift: number, phase = 0.25): Pose => {
  const u = ease(clamp01((a - phase) / (1 - 2 * phase)));
  const up = ease(clamp01(Math.min(1, a / phase, (1 - a) / phase)));
  const turn = 2 * Math.acos(Math.min(1, Math.abs(from.q.dot(to.q))));
  if (turn > 1.75) {
    const key = from.q.toArray().concat(to.q.toArray()).map((x) => x.toFixed(2)).join();
    if (!warned.has(key)) { warned.add(key); console.warn(`liftMove: a ${Math.round((turn * 180) / Math.PI)}-degree turn will swing through its neighbours`); }
  }
  const p = from.p.clone().lerp(to.p, u);
  p.y += up * lift;
  return { p, q: from.q.clone().slerp(to.q, u) };
};

/**
 * A big move along an arc (a whole assembly standing up, an offcut tossed aside): t 0..1 already eased; the path
 * bulges by `bulge` metres at its middle, and the turn is finished at `turnEnd` so it lands already upright.
 */
export const arcMove = (from: Pose, to: Pose, t: number, bulge: V3 = [0, 0.3, 0], turnEnd = 0.8): Pose => {
  const p = from.p.clone().lerp(to.p, t);
  const s = Math.sin(Math.PI * t);
  p.x += s * bulge[0]; p.y += s * bulge[1]; p.z += s * bulge[2];
  return { p, q: from.q.clone().slerp(to.q, ease(Math.min(1, t / turnEnd))) };
};
