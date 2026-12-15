import React from "react";
import { useCurrentFrame } from "remotion";
import { World } from "../../src/kit/World";
import { CameraRig } from "../../src/kit/camera";
import { GardenSet, TABLE_Y } from "../../src/kit/sets/garden";
import { Remote } from "../../src/kit/sets/props";
import { Captions } from "../../src/kit/Captions";
import { SlowMoTag, EndCard } from "../../src/kit/Overlays";
import { SpinArrow, Halo, Callouts, type Callout } from "../../src/kit/explain";
import { Flow } from "../../src/kit/flow";
import { pop } from "../../src/kit/timeline";
import { envelope, life } from "../../src/kit/motion";
import { hum } from "../../src/kit/cues";
import type { VideoSpec } from "../../src/kit/video";
import { pops, cutWhooshes, type Cue } from "../../src/kit/sound";
import { Drone } from "./Drone";
import { C, motorPos } from "./parts";
import { GYRO_POS } from "./electronics";
import { DRONE_Y, E, FPS, HOVER, SHOTS, T } from "./story";

/** Far set: the code fence, house and hills. For a painted far plate instead, run
 *  `node tools/plate.mjs drone "a wooden fence, a house wall, green hills"` and pass
 *  { file: "v/drone/plates/backdrop.jpg", aspect: 16 / 9, height: 4.2, groundLine: 0.72, distance: 5.5, yaw: 0.4 }. */
const PLATE = null;

/** The big red ring around the whole drone while the voice says the twisting forces cancel. */
const YawRing: React.FC = () => {
  const f = useCurrentFrame();
  const s = life(f, E.yawIn, E.yawOut + 12, FPS, { out: 12, overshoot: 1 });
  if (s <= 0.001) return null;
  return (
    <group position={[0, DRONE_Y + 0.11, 0]} scale={[s * 1.75, 1, s * 1.75]}>
      <SpinArrow r={0.105} dir={1} turn={(f - E.yawIn) * 0.03} color={C.ccw} tubeR={0.0042} arc={Math.PI * 0.8} />
      <SpinArrow r={0.105} dir={-1} turn={(f - E.yawIn) * 0.03 + Math.PI} color={C.cw} tubeR={0.0042} arc={Math.PI * 0.8} />
    </group>
  );
};

/** Labels on the words that name the parts; each cuts out as the next idea starts. */
const m0 = motorPos(0);
const LABELS: Callout[] = [
  { text: "magnets", from: E.magnets, to: E.glowOn, at: [m0[0] * 1.1, DRONE_Y + 0.05, m0[2] * 1.1], fout: 0 },
  { text: "copper coils", from: E.coils, to: E.glowOn, at: [m0[0] * 0.98, DRONE_Y + 0.028, m0[2] * 0.98], fout: 0 },
  { text: "speed controller", from: E.glowOn, to: E.glowOff, at: [m0[0] * 0.5, DRONE_Y + 0.03, m0[2] * 0.5], px: 84, fout: 0 },
  { text: "no gyroscope", from: E.without + 4, to: E.end, at: [0, DRONE_Y + HOVER + 0.14, 0], fout: 0 },
  { text: "flight controller", from: E.fcLabel, to: E.gyro + 8, at: [0, DRONE_Y + 0.11, 0], fout: 0 },
  { text: "gyroscope", from: E.gyroLabel, to: E.axes, at: [GYRO_POS[0], DRONE_Y + GYRO_POS[1] + 0.034, GYRO_POS[2]], fout: 0 },
];

/** The three axes the gyroscope senses: roll, pitch and yaw rings around the chip, pulsing on "tilt" and "twist". */
const Axes: React.FC = () => {
  const f = useCurrentFrame();
  if (f < E.gyroLabel || f >= E.takeoff) return null;
  const g: [number, number, number] = [GYRO_POS[0], DRONE_Y + GYRO_POS[1] + 0.004, GYRO_POS[2]];
  const halo = pop(f, E.gyroLabel, FPS);
  const ax = pop(f, E.axes, FPS);
  return (
    <group position={g}>
      <group scale={halo}><Halo r={0.011} color="yellow" t={0.0009} /></group>
      {ax > 0 ? (
        <group>
          <group scale={pop(f, E.axes, FPS)}><SpinArrow r={0.024} dir={1} turn={f * 0.06} color="yellow" tubeR={0.0014} /></group>
          <group rotation={[Math.PI / 2, 0, 0]} scale={pop(f, E.axes + 8, FPS)}><SpinArrow r={0.03} dir={1} turn={f * 0.06} color="blue" tubeR={0.0014} /></group>
          <group rotation={[0, 0, Math.PI / 2]} scale={pop(f, E.axes + 16, FPS)}><SpinArrow r={0.036} dir={1} turn={f * 0.06} color="red" tubeR={0.0014} /></group>
        </group>
      ) : null}
    </group>
  );
};

const Gust: React.FC = () => {
  const f = useCurrentFrame();
  if (f < E.gust - 6 || f > E.level + 20) return null;
  const on = envelope(f, E.gust - 6, E.level + 20, 12, E.level + 10 - E.correct);
  const y = DRONE_Y + HOVER + 0.04;
  return <Flow path={[[0.8, y, 0.05], [0.3, y + 0.02, 0.0], [-0.3, y + 0.03, -0.03], [-0.8, y + 0.02, -0.05]]} count={34} speed={1.4} spread={0.07} on={on} />;
};

const Scene: React.FC = () => (
  <World shadowBox={0.9} overlay={<>
    <SlowMoTag from={E.topDown} to={E.slowTo} />
    <EndCard from={E.end + 6} title="GYROSCOPE" />
    <Captions words={T.captions} />
  </>}>
    <CameraRig keys={SHOTS} />
    <GardenSet plate={PLATE} />
    <Remote position={[-0.62, TABLE_Y, 0.5]} turn={0.5} />
    <Drone />
    <YawRing />
    <Callouts list={LABELS} />
    <Axes />
    <Gust />
  </World>
);

const SOUNDS: Cue[] = [
  hum(0, E.introEnd, FPS, { pitch: 2.2, gain: 0.22 }),
  ...cutWhooshes(SHOTS),
  { at: E.frameDrop + 4, kind: "thud", gain: 0.6 },
  { at: E.arms, kind: "click", gain: 0.6 },
  ...pops(E.motors), ...pops(E.props, 0.6),
  { at: E.clear, kind: "swish", gain: 0.4 },
  { at: E.magnets, kind: "ding", gain: 0.35 }, { at: E.coils, kind: "ding", gain: 0.35, pitch: 1.12 },
  hum(E.spinSlow, E.pullBack, FPS, { pitch: 0.9, pitchTo: 1.2, gain: 0.18 }),
  { at: E.cw, kind: "swish", gain: 0.35 }, { at: E.ccw, kind: "swish", gain: 0.35, pitch: 1.2 },
  hum(E.slowTo, E.fc, FPS, { pitch: 1.2, pitchTo: 2.0, gain: 0.2 }),
  { at: E.fcLabel, kind: "ding", gain: 0.35 }, { at: E.gyroLabel, kind: "ding", gain: 0.45, pitch: 1.25 },
  hum(E.takeoff, E.end, FPS, { pitch: 1.8, pitchTo: 2.3, gain: 0.22 }),
  { at: E.gust - 6, kind: "wind", dur: 2.2, gain: 0.5 },
  { at: E.flips + 18, kind: "thud", gain: 0.5 },
  { at: E.end + 6, kind: "sparkle", gain: 0.5 },
];

export const video: VideoSpec = { id: "drone", component: Scene, durationInFrames: T.total, fps: FPS, sounds: SOUNDS, music: { mood: "bright", bpm: 104 } };
