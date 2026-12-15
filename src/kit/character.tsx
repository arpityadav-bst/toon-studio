import React from "react";
import { Part, box, cyl, ball } from "./toon";
import { Paw } from "./body/paw";
import { humanHand } from "./body/paws";

/**
 * Blocky person (AST-01): Roblox-style, life size (about 1.75 m), six parts, no elbows or knees, so any pose is
 * a handful of angles and nothing can tear. Poses are plain objects; blend() mixes two; walk(t) is a cycle.
 * Items go in a hand: <Person rightHand={<Rod />} />, held at the end of the arm (hand points down -Y).
 * Angles in radians. Arm x < 0 swings forward and up; leg x < 0 swings forward. The second arm angle > 0 lifts the arm
 * out to the side; < 0 turns the swung arm in across the front (a hanging arm stays put), so no arm sweeps through
 * the torso or head. The shoulders sit flush with the torso sides and each arm lists the torso in its touch.
 * hands: jointed hands (four fingers and a thumb, body/paws.ts) instead of the plain fists; grip 0 open .. 1 closed
 * round whatever is in the hand. Without it the person is drawn exactly as before.
 */
export type Pose = {
  lean: number; // whole body pitch forward
  lift: number; // root height offset (sitting lowers it)
  lLeg: number; rLeg: number; // hip swing
  lArm: [number, number]; rArm: [number, number]; // [swing, out to the side]
  head: [number, number]; // [yaw, pitch]
};

export const STAND: Pose = { lean: 0, lift: 0, lLeg: 0, rLeg: 0, lArm: [0, 0.06], rArm: [0, 0.06], head: [0, 0] };

export const POSES = {
  stand: STAND,
  sit: { ...STAND, lift: -0.33, lLeg: -1.5, rLeg: -1.5, lArm: [-0.5, 0.08], rArm: [-0.5, 0.08] } as Pose,
  point: { ...STAND, rArm: [-1.45, 0.1], head: [-0.15, 0.05] } as Pose,
  hold: { ...STAND, lArm: [-1, -0.15], rArm: [-1, -0.15] } as Pose,
  holdRod: { ...STAND, rArm: [-0.85, 0.05], lArm: [-0.75, -0.1], head: [0, -0.1] } as Pose,
  castBack: { ...STAND, lean: -0.08, rArm: [-2.9, 0.1], lArm: [-0.6, -0.05], head: [0, -0.15] } as Pose,
  castForward: { ...STAND, lean: 0.12, rArm: [-1.05, 0.05], lArm: [-0.75, -0.1], head: [0, 0.1] } as Pose,
  think: { ...STAND, rArm: [-1.9, -0.3], head: [0.1, -0.15] } as Pose,
  cheer: { ...STAND, lArm: [-2.9, 0.35], rArm: [-2.9, 0.35], head: [0, -0.2] } as Pose,
  hammer: { ...STAND, lean: 0.25, rArm: [-1.9, 0.0], lArm: [-0.9, -0.125], head: [0, 0.35] } as Pose,
  hammerHit: { ...STAND, lean: 0.3, rArm: [-0.75, 0.0], lArm: [-0.9, -0.125], head: [0, 0.45] } as Pose,
} satisfies Record<string, Pose>;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  lean: mix(a.lean, b.lean, t), lift: mix(a.lift, b.lift, t), lLeg: mix(a.lLeg, b.lLeg, t), rLeg: mix(a.rLeg, b.rLeg, t),
  lArm: [mix(a.lArm[0], b.lArm[0], t), mix(a.lArm[1], b.lArm[1], t)], rArm: [mix(a.rArm[0], b.rArm[0], t), mix(a.rArm[1], b.rArm[1], t)],
  head: [mix(a.head[0], b.head[0], t), mix(a.head[1], b.head[1], t)],
});
/** Walk cycle; t in cycles (1 = two steps). Pair it with moving the root about 1.3 m per cycle. */
export const walk = (t: number, amp = 0.45): Pose => {
  const s = Math.sin(t * Math.PI * 2);
  return { ...STAND, lift: Math.abs(Math.cos(t * Math.PI * 2)) * 0.025, lLeg: s * amp, rLeg: -s * amp, lArm: [-s * amp * 0.8, 0.06], rArm: [s * amp * 0.8, 0.06] };
};

export type Look = { skin?: string; shirt?: string; pants?: string; hair?: string; shoes?: string };

const LEG_H = 0.8, TORSO_H = 0.62, ARM_L = 0.6, HEAD = 0.34, SHOULDER = 0.345; // arm inner face flush with the torso side
const RIGHT = humanHand(0.15, true), LEFT = humanHand(0.15, false);
/** Hip height of a standing person: put a seat top at about 0.47 m for the sit pose. */
export const HIP_Y = LEG_H;

export const Person: React.FC<{ pose: Pose; position?: [number, number, number]; yaw?: number; look?: Look; id?: string; rightHand?: React.ReactNode; leftHand?: React.ReactNode; hands?: { grip?: number; gripL?: number } }> = ({ pose, position = [0, 0, 0], yaw = 0, look = {}, id = "person", rightHand, leftHand, hands }) => {
  const c = { skin: "skin", shirt: "shirt", pants: "pants", hair: "#4a3020", shoes: "#3a3a3a", ...look };
  const leg = (side: 1 | -1, ang: number) => (
    <group position={[side * 0.12, LEG_H, 0]} rotation={[ang, 0, 0]}>
      <Part geom={box(0.21, LEG_H - 0.06, 0.24)} color={c.pants} position={[0, -(LEG_H - 0.06) / 2, 0]} tag={{ id: `${id}.body.leg${side}`, touch: [`${id}.body.torso`] }} />
      <Part geom={box(0.22, 0.08, 0.3)} color={c.shoes} position={[0, -LEG_H + 0.04, 0.03]} />
    </group>
  );
  const arm = (side: 1 | -1, [sw, out]: [number, number], item?: React.ReactNode) => (
    <group position={[side * SHOULDER, LEG_H + TORSO_H - 0.08, 0]} rotation={[0, side * Math.min(out, 0), 0]}>
    <group rotation={[sw, 0, side * Math.max(out, 0)]}>
      <Part geom={box(0.19, ARM_L, 0.21)} color={c.shirt} position={[0, -ARM_L / 2 + 0.06, 0]} tag={{ id: `${id}.body.arm${side}`, touch: [`${id}.body.torso`] }} />
      {hands ? (
        // The hand's frame turned so its fingers hang down and its palm faces the body, the thumb forward.
        <group position={[0, -ARM_L + 0.09, 0]} rotation={[0, side * Math.PI / 2, 0]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <Paw spec={side < 0 ? RIGHT : LEFT} look={{ color: c.skin, palmColor: c.skin, tips: "nail" }} curl={(side < 0 ? hands.grip : hands.gripL ?? hands.grip) ?? 0}
              id={`${id}.hand${side}`} touch={[`${id}.body.arm${side}`]} />
          </group>
        </group>
      ) : <Part geom={box(0.17, 0.14, 0.19)} color={c.skin} position={[0, -ARM_L + 0.03, 0]} />}
      <group position={[0, -ARM_L - 0.02, 0]}>{item}</group>
    </group>
    </group>
  );
  return (
    <group position={[position[0], position[1] + pose.lift, position[2]]} rotation={[0, yaw, 0]}>
      <group position={[0, LEG_H, 0]} rotation={[pose.lean, 0, 0]}>
        <group position={[0, -LEG_H, 0]}>
          <Part geom={box(0.5, TORSO_H, 0.26)} color={c.shirt} position={[0, LEG_H + TORSO_H / 2, 0]} tag={{ id: `${id}.body.torso` }} />
          <group position={[0, LEG_H + TORSO_H + 0.02, 0]} rotation={[pose.head[1], pose.head[0], 0]}>
            <Part geom={cyl(0.07, 0.07, 0.06, 12)} color={c.skin} position={[0, 0.02, 0]} />
            <Part geom={box(HEAD, HEAD, HEAD)} color={c.skin} position={[0, HEAD / 2 + 0.04, 0]} tag={{ id: `${id}.body.head` }} />
            <Part geom={box(HEAD + 0.02, 0.09, HEAD + 0.02)} color={c.hair} position={[0, HEAD + 0.02, -0.005]} />
            {[-1, 1].map((s) => <Part key={s} geom={ball(0.022, 10)} color="#2a1d16" position={[s * 0.07, HEAD / 2 + 0.07, HEAD / 2 + 0.003]} scale={[1, 1.3, 0.4]} cast={false} />)}
            <Part geom={box(0.09, 0.016, 0.01)} color="#8a3b2a" position={[0, HEAD / 2 - 0.02, HEAD / 2 + 0.004]} cast={false} />
          </group>
          {arm(-1, pose.rArm, rightHand)}
          {arm(1, pose.lArm, leftHand)}
        </group>
      </group>
      {leg(-1, pose.rLeg)}
      {leg(1, pose.lLeg)}
    </group>
  );
};
