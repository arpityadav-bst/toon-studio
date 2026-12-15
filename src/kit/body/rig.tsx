import React from "react";
import * as THREE from "three";
import { Part, Assembly } from "../toon";
import { blob, capsule, aim } from "./shapes";
import { coat, type Mark } from "./coat";
import { Limb, limbEnd, levelEnd } from "./limb";
import { Paw, At, type PawLook } from "./paw";
import { Head, type HeadSpec } from "./head";
import { Tail, type TailProps } from "./extras";
import type { PawSpec } from "./digits";
import type { LimbPose } from "./motion";

/**
 * A whole creature from rounded masses: a torso egg (plus an optional chest or belly mass), a neck, a head,
 * up to four jointed limbs ending in paws, hands or feet, and a tail. Everything is placed in the creature's
 * own frame (facing +Z, y up, the origin between its feet); the rig then lifts it so its lowest foot (or its
 * seat, when sitting) rests on y = 0. Presets in presets/*.tsx fill a CreatureSpec; any new animal can too.
 *
 * Tags: <id>.body (torso, the hero), <id>.body.chest, <id>.neck, <id>.head..., <id>.leg.<fl|fr|hl|hr>.s0/.s1,
 * <id>.paw.<fl|fr|hl|hr>.palm/.f1.., <id>.tail.s0... Every part that turns in another lists that part's exact id
 * in touch (a leg root in the body, a digit in its palm, a segment in the one before); nothing else may overlap.
 */
type V3 = [number, number, number];
export type Mass = { r: V3; at: V3; egg?: number; pitch?: number; color?: string; marks?: Mark[] };
export type LegSpec = {
  at: V3; lens: number[]; radii: number[]; color?: string | string[];
  paw: PawSpec; look: PawLook;
  base?: LimbPose; // the rest pose of this leg
  plant?: boolean; // keep the paw level (a foot on the ground); else it follows the limb, turned by hand
  hand?: V3; // the paw's turn at the end of the limb when not planted
};
export type CreatureSpec = {
  id: string;
  color: string;
  torso: Mass;
  chest?: Mass;
  neck?: { from: V3; r: number; color?: string };
  head: HeadSpec;
  headAt: V3;
  legs: Partial<Record<"fl" | "fr" | "hl" | "hr", LegSpec>>;
  tail?: Omit<TailProps, "id" | "sway" | "touch">;
  seat?: boolean; // sitting: the torso may rest on the ground too
};
export type CreaturePose = {
  legs?: Partial<Record<"fl" | "fr" | "hl" | "hr", Partial<LimbPose>>>;
  curl?: Partial<Record<"fl" | "fr" | "hl" | "hr", number | number[]>>;
  hand?: Partial<Record<"fl" | "fr" | "hl" | "hr", V3>>; // turn a free paw or hand for this pose (replaces LegSpec.hand)
  head?: [number, number]; // [yaw, pitch] radians; pitch + looks down
  blink?: number; twitch?: number | [number, number]; chew?: number;
  breathe?: number; // torso scale offset (motion.breathe)
  sway?: number; // tail phase (motion.sway)
  bob?: number; // extra lift, a share of the leg length (walk)
  roll?: number;
};

const KEYS = ["fl", "fr", "hl", "hr"] as const;
const legPose = (l: LegSpec, p?: Partial<LimbPose>): LimbPose => {
  const b = l.base ?? { swing: 0, bend: 0 };
  return { swing: b.swing + (p?.swing ?? 0), spread: (b.spread ?? 0) + (p?.spread ?? 0), bend: b.bend + (p?.bend ?? 0), wrist: (b.wrist ?? 0) + (p?.wrist ?? 0) };
};

/** Lowest point of a pitched ellipsoid mass. */
const massBottom = (m: Mass) => m.at[1] - Math.sqrt((m.r[1] * Math.cos(m.pitch ?? 0)) ** 2 + (m.r[2] * Math.sin(m.pitch ?? 0)) ** 2);

/** How far to lift the creature so its lowest planted foot, or its seat, touches the ground. */
export const groundLift = (s: CreatureSpec, pose: CreaturePose = {}) => {
  let low = Infinity;
  KEYS.forEach((k) => {
    const l = s.legs[k];
    if (!l || !l.plant) return;
    const p = legPose(l, pose.legs?.[k]);
    const e = limbEnd({ at: l.at, lens: l.lens, swing: p.swing, spread: p.spread, bends: [p.bend] });
    low = Math.min(low, e.y - l.paw.drop - l.paw.palm[1] / 2);
  });
  if (s.seat || low === Infinity) low = Math.min(low, massBottom(s.torso), s.chest ? massBottom(s.chest) : Infinity);
  return -low;
};

const MassPart: React.FC<{ m: Mass; color: string; id: string; breathe: number; touch?: string[]; hero?: boolean }> = ({ m, color, id, breathe, touch, hero }) => (
  <group position={m.at} rotation={[m.pitch ?? 0, 0, 0]} scale={[1 + breathe, 1 + breathe, 1 + breathe * 0.5]}>
    <Part geom={blob(m.egg ?? 0)} color="#ffffff" map={coat(m.color ?? color, m.marks)} scale={m.r} tag={{ id, hero, touch }} />
  </group>
);

export const Creature: React.FC<{ spec: CreatureSpec; pose?: CreaturePose; position?: V3; yaw?: number; scale?: number; children?: React.ReactNode }> = ({ spec: s, pose = {}, position = [0, 0, 0], yaw = 0, scale = 1, children }) => {
  const id = s.id;
  const lift = groundLift(s, pose);
  const legLen = Math.max(0.05, ...KEYS.map((k) => s.legs[k]?.lens.reduce((a, b) => a + b, 0) ?? 0));
  const body = `${id}.body`, chest = `${id}.body.chest`, neck = `${id}.neck`;
  const bodyT = s.chest ? [body, chest] : [body];
  const neckTo = new THREE.Vector3(...s.headAt);
  return (
    <Assembly id={id}>
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <group position={[0, lift + (pose.bob ?? 0) * legLen, 0]} rotation={[0, 0, pose.roll ?? 0]}>
        <MassPart m={s.torso} color={s.color} id={`${id}.body`} breathe={pose.breathe ?? 0} hero />
        {s.chest ? <MassPart m={s.chest} color={s.color} id={chest} breathe={(pose.breathe ?? 0) * 1.2} touch={[body]} /> : null}
        {s.neck ? (() => {
          const from = new THREE.Vector3(...s.neck.from), d = neckTo.clone().sub(from);
          return (
            <At p={from} q={aim(d.clone().negate())}>
              <Part geom={capsule(s.neck.r, s.neck.r * 0.92, +d.length().toFixed(4))} color={s.neck.color ?? s.color} tag={{ id: neck, touch: bodyT }} />
            </At>
          );
        })() : null}
        <group position={s.headAt} rotation={[0, pose.head?.[0] ?? 0, 0]}>
          <group rotation={[pose.head?.[1] ?? 0, 0, 0]}>
            <Head spec={s.head} motion={{ blink: pose.blink, twitch: pose.twitch, chew: pose.chew }} id={id} touch={s.neck ? [...bodyT, neck] : bodyT} />
          </group>
        </group>
        {KEYS.map((k) => {
          const l = s.legs[k];
          if (!l) return null;
          const p = legPose(l, pose.legs?.[k]);
          const hd = pose.hand?.[k] ?? l.hand;
          const endRot: V3 = l.plant ? [levelEnd(0, p.swing, [p.bend]) + (p.wrist ?? 0), 0, -(p.spread ?? 0)] : [(hd?.[0] ?? 0) + (p.wrist ?? 0), hd?.[1] ?? 0, hd?.[2] ?? 0];
          return (
            <Limb key={k} at={l.at} lens={l.lens} radii={l.radii} swing={p.swing} spread={p.spread} bends={[p.bend]} color={l.color ?? s.color}
              id={`${id}.leg.${k}`} touch={bodyT} endRot={endRot}
              end={<Paw spec={l.paw} look={l.look} curl={pose.curl?.[k] ?? 0} id={`${id}.paw.${k}`} touch={[`${id}.leg.${k}.s${l.lens.length - 1}`]} />} />
          );
        })}
        {s.tail ? <Tail {...s.tail} sway={pose.sway ?? 0} id={`${id}.tail`} touch={bodyT} /> : null}
        {children}
      </group>
    </group>
    </Assembly>
  );
};

/** Mirror a left leg spec (on +X) to the right side. */
export const mirrorLeg = (l: LegSpec): LegSpec => ({
  ...l, at: [-l.at[0], l.at[1], l.at[2]],
  base: l.base ? { ...l.base, spread: -(l.base.spread ?? 0) } : undefined,
  hand: l.hand ? [l.hand[0], -l.hand[1], -l.hand[2]] : undefined,
});
