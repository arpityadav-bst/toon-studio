import React from "react";
import { World } from "../../src/kit/World";
import { CameraRig } from "../../src/kit/camera";
import { GardenSet } from "../../src/kit/sets/garden";
import { FlowerBush } from "../../src/kit/sets/props";
import { Captions } from "../../src/kit/Captions";
import { EndCard } from "../../src/kit/Overlays";
import { pops, cutWhooshes, type Cue } from "../../src/kit/sound";
import type { VideoSpec } from "../../src/kit/video";
import { Bookshelf } from "./shelf";
import { Demo } from "./demo";
import { Actions, FencePanel } from "./actions";
import { E, FPS, SHOTS, T } from "./story";

const Scene: React.FC = () => (
  <World shadowBox={1.8} overlay={<>
    <EndCard from={E.endWide + 2} title="PILOT HOLE" />
    <Captions words={T.captions} />
  </>}>
    <CameraRig keys={SHOTS} />
    <GardenSet tone="weathered" />
    <FencePanel />
    <FlowerBush position={[2.7, 0, -1.25]} r={0.34} seed={7} />
    <FlowerBush position={[-0.35, 0, -1.25]} r={0.3} seed={8} />
    <Bookshelf />
    <Actions />
    <Demo />
  </World>
);

const saw: Cue[] = Array.from({ length: 6 }, (_, k) => ({ at: E.cut - 2 + k * 5, kind: "swish", gain: 0.32, pitch: k % 2 ? 1.25 : 1 }));
const brush: Cue[] = Array.from({ length: 4 }, (_, k) => ({ at: E.ends + k * 8, kind: "swish", gain: 0.22, pitch: 0.8 }));
const SOUNDS: Cue[] = [
  ...cutWhooshes(SHOTS),
  ...pops([0, 1, 2, 3, 4, 5].map((k) => E.boardsIn + k * 4)),
  { at: E.tiny, kind: "ding", gain: 0.4 }, { at: E.end, kind: "ding", gain: 0.4 },
  { at: E.cedarLabel - 4, kind: "ding", gain: 0.3 },
  { at: E.measure, kind: "click", gain: 0.4 }, { at: E.twice, kind: "click", gain: 0.4, pitch: 1.2 },
  ...saw, { at: E.cutDone + 10, kind: "thud", gain: 0.45 },
  ...pops([E.same]), { at: E.screws - 2, kind: "pop", gain: 0.5 },
  { at: E.hole - 8, kind: "hum", dur: 0.6, pitch: 2.6, to: 3.0, gain: 0.25 },
  { at: E.shoves - 4, kind: "hum", dur: 1.2, pitch: 1.6, to: 1.9, gain: 0.2 },
  { at: E.split, kind: "thud", gain: 0.55 }, { at: E.split, kind: "click", gain: 0.6, pitch: 0.7 },
  { at: E.clears, kind: "ding", gain: 0.4, pitch: 1.2 },
  { at: E.clears + 8, kind: "hum", dur: 1.0, pitch: 1.6, to: 1.9, gain: 0.2 },
  { at: E.fixSides, kind: "click", gain: 0.5 }, ...pops(E.fixShelf.map((x) => x + 20), 0.6),
  { at: E.diagonals, kind: "swish", gain: 0.35 }, { at: E.same2, kind: "ding", gain: 0.4 },
  ...brush,
  { at: E.stand, kind: "riser", dur: 1.1, gain: 0.3 }, { at: E.stand + 34, kind: "thud", gain: 0.5 },
  { at: E.fence, kind: "click", gain: 0.5 }, { at: E.fence + 3, kind: "click", gain: 0.5, pitch: 1.15 },
  ...pops(Array.from({ length: 15 }, (_, i) => E.fill + i * 2), 0.35),
  { at: E.end + 8, kind: "sparkle", gain: 0.5 },
];

export const video: VideoSpec = { id: "bookshelf", component: Scene, durationInFrames: T.total, fps: FPS, sounds: SOUNDS, music: { mood: "bright", bpm: 100 } };
