import React from "react";
import { Part } from "../toon";
import { blob, fan, petal } from "./shapes";
import { Chain } from "./limb";

/**
 * Tails, wings and fins. All are seamless chains or fans rooted inside the body that carries them.
 */

/** A tail: a chain of capsules from `at`, pointing back (-Z) and raised by `lift` radians (0 level, about 1.4
 *  straight up). curl bends it further along its length (+ up/over, - down); sway is a phase in cycles (use
 *  motion.sway) that sends a wave from root to tip, amp radians per joint. bush > 0 fattens the middle (a fox,
 *  a squirrel); tip paints the last part another colour, rings every other segment (a tabby). Tags <id>.s0 .. */
export type TailProps = {
  at: [number, number, number]; len: number; r0: number; r1: number; n?: number; lift?: number; curl?: number;
  sway?: number; amp?: number; bush?: number; color: string; tip?: { color: string; from: number }; rings?: string; id: string; touch?: string[];
};

export const Tail: React.FC<TailProps> = ({ at, len, r0, r1, n = 8, lift = 0.4, curl = 0, sway = 0, amp = 0.12, bush = 0, color, tip, rings, id, touch }) => {
  const radius = (t: number) => (r0 + (r1 - r0) * t) * (1 + bush * Math.sin(t * Math.PI) * (1 - t * 0.3));
  const joint = (i: number): [number, number, number] => {
    const t = i / n;
    const wave = Math.sin((sway - t * 0.7) * Math.PI * 2) * amp * (0.35 + t);
    return [i === 0 ? 0 : curl / n, 0, wave];
  };
  const c = (i: number) => (tip && i / n >= tip.from ? tip.color : rings && i % 2 === 1 ? rings : color);
  return (
    <group position={at} rotation={[Math.PI / 2 + lift, 0, 0]}>
      <Chain n={n} len={len} radius={radius} joint={joint} color={c} id={id} touch={touch} />
    </group>
  );
};

/** A bird's wing on one side (side 1 = +X): a fan of soft feathers under a rounded shoulder. open 0 folds it
 *  flat against the body, feathers swept back; open 1 spreads it out sideways. flap is an extra raise
 *  (radians, from motion: Math.sin(...)). Tags <id> (the shoulder) and <id>.f1 .. */
export const Wing: React.FC<{
  at: [number, number, number]; side: 1 | -1; span: number; feathers?: number; open?: number; flap?: number;
  color: string; tipColor?: string; id: string; touch?: string[];
}> = ({ at, side, span, feathers = 6, open = 0, flap = 0, color, tipColor, id, touch }) => {
  const droop = (Math.PI / 2) * (1 - open) - flap;
  const t = span * 0.05;
  return (
    <group position={at} rotation={[0, 0, -side * droop]}>
      <group rotation={[-0.12 * (1 - open), 0, 0]}>
        {Array.from({ length: feathers }, (_, i) => {
          const k = i / Math.max(1, feathers - 1);
          const len = span * (0.62 + 0.38 * Math.sin(k * Math.PI * 0.6 + 0.35));
          const fanA = -side * (0.12 + k * (0.25 + 1.15 * open)); // about Y: - turns the back-pointing feather toward +X
          return (
            <group key={i} rotation={[0, fanA, 0]} position={[0, -i * t * 0.35, 0]}>
              <Part geom={petal(+len.toFixed(4), +(span * 0.2).toFixed(4), +t.toFixed(4), 0.4, 0.75)} color={k > 0.6 && tipColor ? tipColor : color}
                rotation={[-Math.PI / 2, 0, 0]} tag={{ id: `${id}.f${i + 1}`, solid: false }} />
            </group>
          );
        })}
        <Part geom={blob(0.2)} color={color} position={[side * span * 0.06, t * 0.5, -span * 0.12]} scale={[span * 0.2, t * 2.6, span * 0.3]} tag={{ id, touch }} />
      </group>
    </group>
  );
};

/** A fin: a rounded fan opening along +Y from its root, `spread` radians wide; fork notches a tail fin. Turn it
 *  with rot; wave (radians) bends it at the root for swimming. */
export const Fin: React.FC<{
  at: [number, number, number]; rot?: [number, number, number]; len: number; spread?: number; fork?: number; wave?: number;
  thick?: number; color: string; id: string; touch?: string[];
}> = ({ at, rot = [0, 0, 0], len, spread = 1, fork = 0, wave = 0, thick, color, id, touch }) => (
  <group position={at} rotation={rot}>
    <group rotation={[0, 0, wave]}>
      <Part geom={fan(+len.toFixed(4), spread, +(thick ?? len * 0.09).toFixed(4), fork)} color={color} tag={{ id, touch }} />
    </group>
  </group>
);
