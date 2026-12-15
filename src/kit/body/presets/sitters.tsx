import React from "react";
import { Creature, mirrorLeg, type CreaturePose, type CreatureSpec, type LegSpec } from "../rig";
import { animalPaw, humanHand } from "../paws";
import { mirrorPaw } from "../paw";
import { M } from "../coat";

/**
 * Sitting presets: panda (sits up to eat, its feet showing their pads), monkey (squats, long arms with hands)
 * and rabbit (crouched, long ears, big hind feet). The front limbs end in paws or hands that can curl round
 * something: pose.curl = { fl: 1, fr: 0.8 }. Sizes: panda about 0.9 m tall sitting, monkey 0.5 m, rabbit 0.35 m.
 */
type P = { pose?: CreaturePose; position?: [number, number, number]; yaw?: number; scale?: number; id?: string; spec?: CreatureSpec };
const pair = (k: "f" | "h", l: LegSpec, r?: Partial<LegSpec>) => ({ [`${k}l`]: l, [`${k}r`]: { ...mirrorLeg(l), ...r } });

export const PANDA_WHITE = "#f4efe2", PANDA_BLACK = "#4a4442";
export const pandaSpec = (o: { id?: string } = {}): CreatureSpec => {
  const W = PANDA_WHITE, K = PANDA_BLACK, pad = "#8f7770";
  const foot = animalPaw(0.12, { toes: 5 });
  const hand = animalPaw(0.1, { toes: 5, long: true });
  return {
    id: o.id ?? "panda", color: W, seat: true,
    torso: { r: [0.21, 0.25, 0.19], egg: 0.18, pitch: -0.12, at: [0, 0.3, -0.02], marks: [{ kind: "band", color: K, axis: [0, 1, 0], from: 0.42, to: 0.8 }, M.spot(W, 0, 32, 64, 34)] },
    headAt: [0, 0.675, 0.04],
    head: {
      r: [0.19, 0.165, 0.17], color: W, egg: 0.1,
      marks: [M.spot(K, -27, 3, 30, 44, -38), M.spot(K, 27, 3, 30, 44, 38), M.blush("#f0b8b0", -50, -22, 22), M.blush("#f0b8b0", 50, -22, 22)],
      snout: { len: 0.05, w: 0.085, h: 0.064, y: -0.055, color: W }, nose: { color: "#2b2523", size: 0.026 },
      eyes: { size: 0.024, lon: 27, lat: 6, style: "toon", iris: "#3a2a24", tall: 1.1 }, mouth: "#7a2f2a",
      ears: { kind: "round", size: 0.068, lon: 47, lat: 50, color: K, inner: "#5e5653" },
    },
    legs: {
      ...pair("h", { at: [0.13, 0.15, 0.06], lens: [0.11, 0.07], radii: [0.088, 0.072, 0.066], color: K, paw: foot, look: { color: K, pad }, base: { swing: -1.35, spread: 0.5, bend: -0.3 } }),
      ...pair("f", { at: [0.165, 0.46, 0.07], lens: [0.13, 0.1], radii: [0.07, 0.058, 0.052], color: K, paw: hand, look: { color: K, pad }, base: { swing: -0.45, spread: 0.42, bend: -0.5 }, hand: [Math.PI / 2, 0, 0.5] }, { hand: [Math.PI / 2, 0, -0.5] }),
    },
    tail: { at: [0, 0.12, -0.2], len: 0.035, r0: 0.045, r1: 0.04, n: 1, lift: 0.3, amp: 0.04, color: W },
  };
};

export const monkeySpec = (o: { color?: string; face?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#8a5a3a", f = o.face ?? "#f0cfa8";
  const hand = humanHand(0.05, true);
  const look = { color: c, palmColor: f };
  return {
    id: o.id ?? "monkey", color: c, seat: true,
    torso: { r: [0.11, 0.15, 0.1], egg: 0.15, pitch: -0.08, at: [0, 0.17, 0], marks: [M.spot(f, 0, -5, 70, 110)] },
    neck: { from: [0, 0.27, 0.01], r: 0.05 },
    headAt: [0, 0.4, 0.03],
    head: {
      r: [0.1, 0.095, 0.092], color: c, marks: [M.spot(f, -20, 8, 42, 50), M.spot(f, 20, 8, 42, 50), M.spot(f, 0, -18, 70, 40)],
      snout: { len: 0.032, w: 0.066, h: 0.042, y: -0.04, color: f }, nose: { color: "#5a3a2a", size: 0.009 },
      eyes: { size: 0.016, lon: 21, lat: 12, tall: 1.15 }, mouth: "#7a2f2a",
      ears: { kind: "round", size: 0.04, lon: 86, lat: 4, color: f, inner: "#d99a76" },
    },
    legs: {
      ...pair("f", { at: [0.1, 0.27, 0.02], lens: [0.11, 0.1], radii: [0.033, 0.028, 0.025], paw: hand, look, base: { swing: -0.45, spread: 0.3, bend: -0.7 }, hand: [Math.PI / 2, 0, 0.9] }, { paw: mirrorPaw(hand), hand: [Math.PI / 2, 0, -0.9] }),
      ...pair("h", { at: [0.07, 0.1, 0.03], lens: [0.09, 0.085], radii: [0.042, 0.032, 0.028], paw: animalPaw(0.05, { toes: 4, long: true, length: 1.1 }), look: { color: c, pad: f }, plant: true, base: { swing: -1.6, spread: 0.4, bend: 1.55 } }),
    },
    tail: { at: [0, 0.08, -0.09], len: 0.4, r0: 0.022, r1: 0.014, n: 12, lift: 0, curl: 2.6, amp: 0.06, color: c },
  };
};

export const rabbitSpec = (o: { color?: string; cream?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#cdb9a0", cr = o.cream ?? "#f6eee2", pink = "#f0a9a6";
  return {
    id: o.id ?? "rabbit", color: c, seat: true,
    torso: { r: [0.1, 0.115, 0.13], egg: 0.22, pitch: -0.4, at: [0, 0.12, -0.03], marks: [M.belly(cr, 0.4, [0, -0.6, 0.8])] },
    headAt: [0, 0.255, 0.1],
    head: {
      r: [0.085, 0.078, 0.08], color: c, marks: [M.spot(cr, 0, -30, 60, 40), M.blush("#f3b2ae", -42, -16, 22), M.blush("#f3b2ae", 42, -16, 22)],
      snout: { len: 0.012, w: 0.04, h: 0.03, y: -0.027, color: cr }, nose: { color: "#e57f86", size: 0.009 },
      eyes: { size: 0.017, lon: 38, lat: 10, tall: 1.15 }, mouth: "#8a3a36",
      ears: { kind: "long", size: 0.088, lon: 30, lat: 58, inner: pink, tilt: 0.16 },
    },
    legs: {
      ...pair("f", { at: [0.042, 0.1, 0.08], lens: [0.045, 0.045], radii: [0.024, 0.02, 0.019], paw: animalPaw(0.04), look: { color: cr, pad: pink }, plant: true }),
      ...pair("h", { at: [0.075, 0.075, -0.05], lens: [0.05, 0.035], radii: [0.062, 0.034, 0.024], paw: animalPaw(0.05, { length: 2.1 }), look: { color: c, pad: pink }, plant: true, base: { swing: -0.5, spread: 0.35, bend: 1.2 } }),
    },
    tail: { at: [0, 0.08, -0.15], len: 0.004, r0: 0.036, r1: 0.036, n: 1, lift: 0, amp: 0.03, color: cr },
  };
};

const make = (spec: () => CreatureSpec) => {
  const s = spec();
  const C: React.FC<P> = ({ id, spec: own, ...p }) => {
    const base = own ?? s;
    return <Creature spec={id ? { ...base, id } : base} {...p} />;
  };
  return C;
};
export const Panda = make(() => pandaSpec());
export const Monkey = make(() => monkeySpec());
export const Rabbit = make(() => rabbitSpec());
