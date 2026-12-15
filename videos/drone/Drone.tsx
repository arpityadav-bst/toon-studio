import React from "react";
import { useCurrentFrame } from "remotion";
import { pop, ramp, ease } from "../../src/kit/timeline";
import { SpinArrow, Arrow } from "../../src/kit/explain";
import { Arm, C, FrameBody, Motor, Prop, SPIN_DIR, motorPos } from "./parts";
import { Battery, Legs, Stack, Wires } from "./electronics";
import { DRONE_Y, E, FPS, HOVER } from "./story";

/** Visible prop speed in degrees a frame: slow-motion during the diagram, fast with a blur disc once flying.
 *  Both stay under 60 degrees a frame, half the 120-degree symmetry of a 3-blade prop, so nothing strobes (MOT-04). */
const SLOW = 9, FAST = 41;
const spinDeg = (f: number) => {
  if (f < E.topDown) return 0;
  if (f < E.slowTo) return SLOW * Math.min(1, (f - E.topDown) / 12);
  return SLOW + (FAST - SLOW) * Math.min(1, (f - E.slowTo) / 20);
};
/** Total prop angle at frame f (radians): the sum of the per-frame speeds, so a speed change never jumps. */
const spinAngle = (f: number) => {
  if (f < E.introEnd) return (f * FAST * Math.PI) / 180;
  let a = 0;
  for (let k = E.topDown; k < f; k++) a += spinDeg(k);
  return (a * Math.PI) / 180;
};

/** Pose of the whole drone: lift, roll (tilt toward -x), sideways drift. */
const flight = (f: number) => {
  if (f < E.introEnd) return { y: HOVER + Math.sin(f * 0.11) * 0.005, roll: Math.sin(f * 0.05) * 0.03, x: 0, z: 0 };
  let y = HOVER * ease(ramp(f, E.takeoff, E.takeoff + 48));
  let roll = 0, x = 0, z = 0;
  if (f < E.without) {
    const tip = ease(ramp(f, E.tip, E.tip + 16)) * 0.42;
    const back = ease(ramp(f, E.correct + 8, E.level + 4)); // levels out as "level again" is said
    roll = tip * (1 - back) - Math.sin(Math.min(1, back) * Math.PI) * 0.05 * (back < 1 ? 1 : 0);
    x = -0.03 * ease(ramp(f, E.gust, E.gust + 20)) * (1 - back * 0.6);
  } else if (f < E.end) {
    const lean = ease(ramp(f, E.without + 10, E.flips)) * 0.75;
    const flip = ease(ramp(f, E.flips, E.flips + 22));
    const fall = Math.pow(ramp(f, Math.max(E.flips + 22, E.end - 14), E.end), 2); // then it drops away, off the table's side and out of frame
    roll = lean + flip * 2.6 + fall * 0.9;
    y -= flip * 0.04 + Math.max(0, fall - 0.3) * 0.75; // it clears the table edge before it sinks
    x = -0.06 * flip - fall * 0.2;
    z = Math.pow(fall, 0.25) * 0.95; // off the table's long edge, toward the camera, so it never lands on the table
  }
  const bob = f >= E.takeoff + 48 ? Math.sin((f - E.takeoff) * 0.11) * 0.005 : 0;
  return { y: y + bob, roll, x, z };
};

const glowAt = (f: number) => (k: number) => {
  if (f < E.glowOn || f > E.glowOff) return 0;
  const phase = ((f - E.glowOn) * 0.25) % 3; // three phases, as a 3-phase speed controller drives 12 coils
  return Math.floor(phase) === k % 3 ? 1 : 0;
};

export const Drone: React.FC = () => {
  const f = useCurrentFrame();
  const intro = f < E.introEnd; // the hook: the finished drone hovers while the first line is spoken
  const built = (v: number) => (intro ? 1 : v);
  // The frame falls onto the table and settles with a small bounce that never goes below the table (GL-02).
  const fallT = Math.min(1, Math.max(0, (f - E.frameDrop) / 8));
  const bounce = f >= E.frameDrop + 8 ? Math.abs(Math.sin(((f - E.frameDrop - 8) / 9) * Math.PI)) * 0.025 * Math.exp(-(f - E.frameDrop - 8) / 7) : 0;
  const fallY = intro ? 0 : f < E.frameDrop ? 0.6 : (1 - fallT * fallT) * 0.6 + bounce;
  const drop = intro ? 1 : f < E.frameDrop ? 0 : Math.min(1, pop(f, E.frameDrop, FPS));
  const arms = built(pop(f, E.arms, FPS));
  const fl = flight(f);
  const bell = Math.max(0, f - E.spinSlow) * 0.055 * (f < E.pullBack ? 1 : 0) + (f >= E.pullBack ? Math.max(0, E.pullBack - E.spinSlow) * 0.055 : 0);
  const clear = ramp(f, E.clear, E.clear + 10) * (1 - ramp(f, E.pullBack, E.pullBack + 10));
  const spin = spinAngle(f);
  const fast = intro ? 1 : ramp(f, E.slowTo, E.slowTo + 20);
  const lowBoost = f >= E.catch + 4 && f < E.level + 10 ? 1 : 0; // the arrows come first, then it levels
  return (
    <group position={[fl.x, DRONE_Y + fallY + fl.y, fl.z]} rotation={[0, (1 - fallT) * 0.6 * (intro ? 0 : 1), fl.roll]}>
      {drop > 0 ? (
        <group scale={drop}>
          <FrameBody />
          <Stack gyroGlow={f >= E.gyroLabel && f < E.without ? 1 : 0} dead={f >= E.without && f < E.end} />
          <Battery />
          <Legs landed={!intro && f >= E.frameDrop + 24 && f < E.takeoff} />
        </group>
      ) : null}
      {arms > 0 ? <group scale={arms}>{[0, 1, 2, 3].map((i) => <Arm key={i} i={i} />)}</group> : null}
      {[0, 1, 2, 3].map((i) => (built(pop(f, E.motors[i], FPS)) > 0.9 ? <Wires key={i} i={i} /> : null))}
      {[0, 1, 2, 3].map((i) => {
        const m = built(pop(f, E.motors[i], FPS));
        const p = built(pop(f, E.props[i], FPS));
        const dirCcw = (-SPIN_DIR[i]) as 1 | -1; // SPIN_DIR +1 = clockwise from above; the kit counts +1 as counter-clockwise
        const boosted = lowBoost && (i === 1 || i === 2);
        return (
          <group key={i} position={motorPos(i)}>
            {m > 0 ? <group scale={m}><Motor i={i} bellAngle={bell + dirCcw * spin} clear={i === 0 ? clear : 0} glow={i === 0 ? glowAt(f) : undefined} /></group> : null}
            {p > 0 ? (
              <group position={[0, 0.048, 0]} scale={p}>
                <Prop i={i} angle={dirCcw * spin * (boosted ? 1.5 : 1)} dir={dirCcw} blur={fast} />
              </group>
            ) : null}
            {f >= (dirCcw === -1 ? E.cw : E.ccw) && f < Math.min(E.slowTo + 30, E.fc - 1) ? (
              <group position={[0, 0.056, 0]} scale={pop(f, dirCcw === -1 ? E.cw : E.ccw, FPS)}>
                <SpinArrow r={0.105} dir={dirCcw} turn={spin * 0.3} color={dirCcw === -1 ? C.cw : C.ccw} tubeR={0.0042} />
              </group>
            ) : null}
            {boosted ? <Arrow from={[0, 0.06, 0]} to={[0, 0.16, 0]} r={0.004} color="yellow" grow={ease(ramp(f, E.catch + 4, E.catch + 14))} /> : null}
          </group>
        );
      })}
    </group>
  );
};
