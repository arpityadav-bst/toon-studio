import type React from "react";
import type { Cue, Music } from "./sound";

/** What every videos/<slug>/Video.tsx exports as `video`. Duration comes from the voice (timeline().total). */
export type VideoSpec = {
  id: string;
  component: React.FC;
  durationInFrames: number;
  fps?: number;
  width?: number;
  height?: number;
  /** Sound effects keyed to frames, and the music bed (tools/sound.mjs synthesizes both). */
  sounds?: Cue[];
  music?: Music;
};
