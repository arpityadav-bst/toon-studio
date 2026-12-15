import React from "react";
import { World } from "../../src/kit/World";
import { CameraRig } from "../../src/kit/camera";
import { GardenSet } from "../../src/kit/sets/garden";
import { cutWhooshes, type Cue } from "../../src/kit/sound";
import type { VideoSpec } from "../../src/kit/video";
import { Gallery } from "./gallery";
import { FPS, SHOTS, TOTAL } from "./story";

/** The creature kit's gallery: every preset in a row on the patio, then a paw, a hand, a tail and a face. */
const Scene: React.FC = () => (
  <World shadowBox={2.2}>
    <CameraRig keys={SHOTS} />
    <GardenSet table={false} />
    <Gallery />
  </World>
);

const SOUNDS: Cue[] = [...cutWhooshes(SHOTS)];

export const video: VideoSpec = { id: "zoo", component: Scene, durationInFrames: TOTAL, fps: FPS, sounds: SOUNDS, music: { mood: "bright" } };
