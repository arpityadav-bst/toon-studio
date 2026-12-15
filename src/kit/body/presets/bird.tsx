import React from "react";
import { Creature, mirrorLeg, type CreaturePose, type CreatureSpec } from "../rig";
import { birdFoot } from "../paws";
import { Wing, Fin } from "../extras";
import { M } from "../coat";

/**
 * A round songbird (a robin by default), about 0.22 m tall: an egg body, a beak that opens with pose.chew,
 * folded wings that spread and flap, a fanned tail and thin legs with gripping toes (pose.curl on a perch).
 * Tags: <id>.body, <id>.head..., <id>.wing.l / .wing.r, <id>.tailfan, <id>.leg.*, <id>.paw.*.
 */
export const birdSpec = (o: { color?: string; breast?: string; beak?: string; legs?: string; id?: string } = {}): CreatureSpec => {
  const c = o.color ?? "#8b6a4e", br = o.breast ?? "#e8743b", bk = o.beak ?? "#f2b134", lg = o.legs ?? "#d9944a";
  const leg = { at: [0.026, 0.072, 0.012] as [number, number, number], lens: [0.03, 0.03], radii: [0.009, 0.0068, 0.0058], color: lg, paw: birdFoot(0.045), look: { color: lg }, plant: true, base: { swing: 0.3, bend: -0.6 } };
  return {
    id: o.id ?? "bird", color: c,
    torso: { r: [0.064, 0.075, 0.086], egg: 0.12, pitch: -0.45, at: [0, 0.12, 0], marks: [M.spot(br, 0, -22, 110, 120), M.belly("#f3e6d2", 0.8, [0, -0.2, -0.98])] },
    headAt: [0, 0.2, 0.045],
    head: {
      r: [0.05, 0.048, 0.048], color: c, marks: [M.spot(br, 0, -42, 80, 50), M.blush("#f0a090", -55, -10, 22), M.blush("#f0a090", 55, -10, 22)],
      beak: { len: 0.03, w: 0.011, color: bk }, eyes: { size: 0.011, lon: 42, lat: 14, tall: 1.15 },
    },
    legs: { hl: leg, hr: mirrorLeg(leg) },
  };
};

export const Bird: React.FC<{ pose?: CreaturePose; open?: number; flap?: number; position?: [number, number, number]; yaw?: number; scale?: number; id?: string; spec?: CreatureSpec }> = ({ pose = {}, open = 0, flap = 0, position, yaw, scale, id, spec }) => {
  const s = spec ?? birdSpec({ id });
  const c = s.color;
  return (
    <Creature spec={s} pose={pose} position={position} yaw={yaw} scale={scale}>
      {([-1, 1] as const).map((side) => (
        <Wing key={side} at={[side * 0.052, 0.14, 0.005]} side={side} span={0.1} feathers={6} open={open} flap={flap} color={c} tipColor="#5e4634"
          id={`${s.id}.wing.${side > 0 ? "l" : "r"}`} touch={[`${s.id}.body`]} />
      ))}
      <group rotation={[0, Math.sin((pose.sway ?? 0) * Math.PI * 2) * 0.12, 0]}>
        <Fin at={[0, 0.095, -0.07]} rot={[-2.05, 0, 0]} len={0.075} spread={0.65} fork={0.12} thick={0.006} color={c} id={`${s.id}.tailfan`} touch={[`${s.id}.body`]} />
      </group>
    </Creature>
  );
};
