import React from "react";
import * as THREE from "three";
import { Part } from "../toon";
import { capsule } from "./shapes";

/**
 * Limbs and chains made of tapered capsules. Each segment starts with a sphere centred on its joint, the same
 * size as the end of the segment before it, so a joint bends around a ball and never shows a seam, a gap or a
 * crease, at any angle. Segments hang along -Y from their joint.
 *
 * Angles (radians): swing turns the whole limb about X at the root (positive sends the end backward, -Z);
 * spread turns it about Z (positive sends the end toward +X; use side * spread to splay a pair outward);
 * bends are the joints below, each about X (positive folds the next segment backward).
 */
export type LimbProps = {
  at: [number, number, number];
  lens: number[]; // segment lengths, root first
  radii: number[]; // joint radii, one more than lens: root, each joint, the end
  swing?: number;
  spread?: number;
  twist?: number; // turn about the limb's own axis at the root
  bends?: number[]; // one per joint below the root
  color: string | string[]; // one colour, or one per segment
  id: string; // tags as <id>.s0, <id>.s1 ...
  end?: React.ReactNode; // a paw, hand or foot at the end, in a frame whose -Y continues the last segment
  endRot?: [number, number, number];
  touch?: string[]; // exact ids the root segment turns in (the body); each later segment lists the one before it
};

export const Limb: React.FC<LimbProps> = ({ at, lens, radii, swing = 0, spread = 0, twist = 0, bends = [], color, id, end, endRot, touch }) => {
  const colorOf = (i: number) => (Array.isArray(color) ? color[Math.min(i, color.length - 1)] : color);
  const seg = (i: number): React.ReactNode => {
    if (i >= lens.length) return end ? <group rotation={endRot}>{end}</group> : null;
    return (
      <>
        <Part geom={capsule(radii[i], radii[i + 1], lens[i])} color={colorOf(i)} tag={{ id: `${id}.s${i}`, touch: i === 0 ? touch : [`${id}.s${i - 1}`] }} />
        <group position={[0, -lens[i], 0]} rotation={[bends[i] ?? 0, 0, 0]}>{seg(i + 1)}</group>
      </>
    );
  };
  return (
    <group position={at} rotation={[swing, twist, spread]}>
      {seg(0)}
    </group>
  );
};

/** Where a limb's end lands, in the parent frame of the limb: for grounding feet. */
export const limbEnd = (p: Pick<LimbProps, "at" | "lens" | "swing" | "spread" | "twist" | "bends">) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.swing ?? 0, p.twist ?? 0, p.spread ?? 0)), new THREE.Vector3(1, 1, 1));
  p.lens.forEach((len, i) => {
    const step = new THREE.Matrix4().compose(new THREE.Vector3(0, -len, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.bends?.[i] ?? 0, 0, 0)), new THREE.Vector3(1, 1, 1));
    m.multiply(step);
  });
  return new THREE.Vector3().setFromMatrixPosition(m);
};

/** The X angle that keeps a limb's end level (a foot flat on the ground) whatever the swing and bends. */
export const levelEnd = (parentPitch: number, swing: number, bends: number[]) => -(parentPitch + swing + bends.reduce((a, b) => a + b, 0));

/**
 * A chain of capsules (tails, necks, tentacles, a monkey's curl). Each joint turns by its own [x, y, z] angles,
 * given per joint by a function, so a wave can travel down it. Segments run along -Y from the root unless the
 * root is turned. radius(t) gives the thickness along the chain (t 0 root .. 1 tip). Segments shorter than
 * their width overlap the one two links back inside the tube, so each lists its two predecessors in touch.
 */
export const Chain: React.FC<{
  n: number; len: number; radius: (t: number) => number; joint: (i: number) => [number, number, number];
  color: string | ((i: number) => string); id: string; touch?: string[];
}> = ({ n, len, radius, joint, color, id, touch }) => {
  const l = len / n;
  const seg = (i: number): React.ReactNode => {
    if (i >= n) return null;
    const c = typeof color === "function" ? color(i) : color;
    return (
      <group rotation={joint(i)}>
        <Part geom={capsule(+radius(i / n).toFixed(4), +radius((i + 1) / n).toFixed(4), +l.toFixed(4), 14)} color={c} tag={{ id: `${id}.s${i}`, touch: i === 0 ? touch : i === 1 ? [`${id}.s0`, ...(touch ?? [])] : [`${id}.s${i - 1}`, `${id}.s${i - 2}`] }} />
        <group position={[0, -l, 0]}>{seg(i + 1)}</group>
      </group>
    );
  };
  return <group>{seg(0)}</group>;
};
