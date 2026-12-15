import React from "react";
import { Composition } from "remotion";
import { VIDEOS } from "./videos.gen";

/** Every video in videos/ (the list is written by tools/sync.mjs), each one composition named by its folder. */
export const Root: React.FC = () => (
  <>
    {VIDEOS.map((v) => (
      <Composition key={v.id} id={v.id} component={v.component} durationInFrames={v.durationInFrames}
        fps={v.fps ?? 30} width={v.width ?? 1080} height={v.height ?? 1920}
        defaultProps={{ sounds: v.sounds ?? [], music: v.music ?? {} }} />
    ))}
  </>
);
