import React from "react";
import { Creature, mirrorLeg, type CreaturePose, type CreatureSpec, type LegSpec } from "../rig";
import { animalPaw } from "../paws";
import { M } from "../coat";
import { walkCycle } from "../motion";

/**
 * Four-legged presets standing on all fours: cat, dog and bear. Each is a spec maker (change colours, reuse
 * the proportions) and a component. Real toy sizes: the cat about 0.45 m long, the dog 0.6 m, the bear 0.85 m.
 * Pose them with CreaturePose: { ...idle(f), legs: walkCycle(t) legs, head: [yaw, pitch], chew, curl }.
 */
type P = { pose?: CreaturePose; position?: [number, number, number]; yaw?: number; scale?: number; id?: string; spec?: CreatureSpec };
const pair = (k: "f" | "h", l: LegSpec) => ({ [`${k}l`]: l, [`${k}r`]: mirrorLeg(l) });

export const catSpec = (o: { color?: string; stripe?: string; cream?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#e8964a", st = o.stripe ?? "#b5612b", cr = o.cream ?? "#f6e7cf", pad = "#e9a3a0";
  const paw = animalPaw(0.056);
  const look = { color: c, pad };
  return {
    id: o.id ?? "cat", color: c,
    torso: { r: [0.085, 0.085, 0.15], at: [0, 0.2, -0.01], marks: [M.tabby(st, 9), M.belly(cr, 0.45)] },
    chest: { r: [0.074, 0.08, 0.07], at: [0, 0.215, 0.1], marks: [M.tabby(st, 4, [0, 1, 0], 0.2), M.spot(cr, 0, 22, 70, 60)] },
    neck: { from: [0, 0.24, 0.1], r: 0.045 },
    headAt: [0, 0.335, 0.16],
    head: {
      r: [0.1, 0.088, 0.088], color: c,
      marks: [M.spot(st, -14, 52, 8, 26, -8), M.spot(st, 0, 57, 9, 30), M.spot(st, 14, 52, 8, 26, 8),
        M.spot(st, -72, 5, 9, 26, 80), M.spot(st, 72, 5, 9, 26, -80), M.spot(cr, 0, -40, 70, 50), M.blush("#f2a49a", -40, -16), M.blush("#f2a49a", 40, -16)],
      snout: { len: 0.014, w: 0.05, h: 0.033, y: -0.032, color: cr }, nose: { color: "#e57f86", size: 0.011 },
      eyes: { size: 0.019, lon: 30, lat: 9, tall: 1.2 }, mouth: "#8a3a36",
      ears: { kind: "pointed", size: 0.052, lon: 40, lat: 50, inner: "#f0aaa4", tilt: -0.12 },
    },
    legs: {
      ...pair("f", { at: [0.052, 0.16, 0.1], lens: [0.07, 0.065], radii: [0.03, 0.026, 0.024], paw, look, plant: true }),
      ...pair("h", { at: [0.052, 0.166, -0.1], lens: [0.075, 0.07], radii: [0.036, 0.028, 0.024], paw, look, plant: true, base: { swing: 0.25, bend: -0.5 } }),
    },
    tail: { at: [0, 0.24, -0.15], len: 0.27, r0: 0.02, r1: 0.016, n: 10, lift: 1.15, curl: 1.5, amp: 0.13, color: c, rings: st },
  };
};

export const dogSpec = (o: { color?: string; saddle?: string; white?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#c98a4b", sd = o.saddle ?? "#6e4a30", w = o.white ?? "#f4efe2";
  const paw = animalPaw(0.066);
  const look = { color: w, pad: "#4a3a34" };
  return {
    id: o.id ?? "dog", color: c,
    torso: { r: [0.1, 0.1, 0.19], at: [0, 0.27, -0.02], marks: [M.belly(w, 0.35), { kind: "band", color: sd, axis: [0, 1, 0], from: 0.5, to: 1 }] },
    chest: { r: [0.088, 0.095, 0.085], at: [0, 0.295, 0.12], marks: [M.spot(w, 0, 22, 80, 70)] },
    neck: { from: [0, 0.33, 0.13], r: 0.055 },
    headAt: [0, 0.44, 0.22],
    head: {
      r: [0.105, 0.098, 0.1], color: c, marks: [M.spot(w, 0, 30, 16, 70)],
      snout: { len: 0.065, w: 0.06, h: 0.048, y: -0.035, color: w }, nose: { color: "#2b2321", size: 0.02 },
      eyes: { size: 0.02, lon: 28, lat: 12, tall: 1.15 }, tongue: "#e9767c", mouth: "#8a3a36",
      ears: { kind: "floppy", size: 0.1, lon: 70, lat: 42, color: sd },
    },
    legs: {
      ...pair("f", { at: [0.058, 0.21, 0.12], lens: [0.095, 0.09], radii: [0.036, 0.031, 0.029], color: [c, w], paw, look, plant: true }),
      ...pair("h", { at: [0.06, 0.214, -0.13], lens: [0.1, 0.095], radii: [0.042, 0.032, 0.029], color: [c, w], paw, look, plant: true, base: { swing: 0.25, bend: -0.5 } }),
    },
    tail: { at: [0, 0.33, -0.19], len: 0.2, r0: 0.022, r1: 0.015, n: 8, lift: 1.0, curl: 0.5, amp: 0.3, color: c, tip: { color: w, from: 0.75 } },
  };
};

export const bearSpec = (o: { color?: string; muzzle?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#8b5a3c", mz = o.muzzle ?? "#d9b88c";
  const paw = animalPaw(0.13, { toes: 5 });
  const look = { color: c, pad: "#3f2d26", tips: "claw" as const, tipColor: "#efe3c8" };
  return {
    id: o.id ?? "bear", color: c,
    torso: { r: [0.17, 0.165, 0.27], at: [0, 0.38, -0.02], marks: [M.belly(mz, 0.6)] },
    chest: { r: [0.155, 0.16, 0.13], at: [0, 0.39, 0.15] },
    neck: { from: [0, 0.44, 0.2], r: 0.1 },
    headAt: [0, 0.52, 0.34],
    head: {
      r: [0.15, 0.135, 0.135], color: c, egg: 0.12, marks: [M.blush("#c98a6a", -45, -20, 30), M.blush("#c98a6a", 45, -20, 30)],
      snout: { len: 0.06, w: 0.08, h: 0.062, y: -0.042, color: mz }, nose: { color: "#2b211d", size: 0.027 },
      eyes: { size: 0.021, lon: 27, lat: 13 }, mouth: "#7a2f2a",
      ears: { kind: "round", size: 0.05, lon: 50, lat: 52, inner: mz },
    },
    legs: {
      ...pair("f", { at: [0.1, 0.27, 0.17], lens: [0.12, 0.11], radii: [0.07, 0.062, 0.058], paw, look, plant: true }),
      ...pair("h", { at: [0.1, 0.285, -0.17], lens: [0.12, 0.11], radii: [0.076, 0.064, 0.058], paw, look, plant: true, base: { swing: 0.15, bend: -0.3 } }),
    },
    tail: { at: [0, 0.43, -0.28], len: 0.035, r0: 0.04, r1: 0.034, n: 1, lift: 0.6, amp: 0.05, color: c },
  };
};

const make = (spec: () => CreatureSpec) => {
  let cached: CreatureSpec | null = null;
  const C: React.FC<P> = ({ pose, position, yaw, scale, id, spec: own }) => {
    const base = own ?? (cached ??= spec());
    const s = id ? { ...base, id } : base;
    return <Creature spec={s} pose={pose} position={position} yaw={yaw} scale={scale} />;
  };
  return C;
};
export const Cat = make(() => catSpec());
export const Bear = make(() => bearSpec());

/** The dog, with the old box dog's props kept: walk (cycles) and wag (tail phase in cycles). */
export const Dog: React.FC<P & { walk?: number; wag?: number; color?: string }> = ({ walk = 0, wag = 0, color, pose = {}, id = "dog", ...rest }) => {
  const g = walkCycle(walk, walk ? 0.42 : 0);
  const s = dogSpec({ color, id });
  return <Creature spec={s} {...rest} pose={{ legs: walk ? { fl: g.fl, fr: g.fr, hl: g.hl, hr: g.hr } : undefined, bob: walk ? g.bob : 0, sway: wag, ...pose }} />;
};
