import React from "react";
import { Composition } from "remotion";
import type { VideoSpec } from "./kit/video";
import { VIDEOS } from "./videos.gen";

/** One composition per video, named by its folder. */
export const Compositions: React.FC<{ videos: VideoSpec[] }> = ({ videos }) => (
  <>
    {videos.map((v) => (
      <Composition key={v.id} id={v.id} component={v.component} durationInFrames={v.durationInFrames}
        fps={v.fps ?? 30} width={v.width ?? 1080} height={v.height ?? 1920}
        defaultProps={{ sounds: v.sounds ?? [], music: v.music ?? {} }} />
    ))}
  </>
);

/** Every video in videos/ (the list is written by tools/sync.mjs): used by Remotion Studio. The tools bundle only
 *  the one video they work on (tools/lib.mjs bundleIt), which is faster and immune to a broken neighbour. */
export const Root: React.FC = () => <Compositions videos={VIDEOS} />;
