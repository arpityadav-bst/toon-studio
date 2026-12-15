// Scaffold a video: node tools/new.mjs <slug> [--set garden|lake|workshop|kitchen|studio]
// Writes videos/<slug>/ with brief.json, facts.json, script.json, story.ts and Video.tsx to fill in.
import fs from "node:fs";
import path from "node:path";
import { VIDEOS, args, sync } from "./lib.mjs";

const { pos, opt } = args();
const slug = pos[0];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) { console.error("usage: node tools/new.mjs <slug, lowercase-with-dashes> [--set garden|lake|workshop|kitchen|studio]"); process.exit(2); }
const dir = path.join(VIDEOS, slug);
if (fs.existsSync(dir)) { console.error(`videos/${slug} already exists`); process.exit(1); }
const set = opt.set ?? "garden";
const SETS = {
  garden: ['import { GardenSet, TABLE_Y } from "../../src/kit/sets/garden";', "<GardenSet />", "TABLE_Y"],
  lake: ['import { LakeSet, DOCK_Y } from "../../src/kit/sets/lake";', "<LakeSet />", "DOCK_Y"],
  workshop: ['import { WorkshopSet, BENCH_Y } from "../../src/kit/sets/workshop";', "<WorkshopSet />", "BENCH_Y"],
  kitchen: ['import { KitchenSet, COUNTER_Y } from "../../src/kit/sets/kitchen";', "<KitchenSet />", "COUNTER_Y"],
  studio: ['import { StudioSet, FLOOR_Y } from "../../src/kit/sets/studio";', "<StudioSet />", "FLOOR_Y"],
};
if (!SETS[set]) { console.error(`unknown set "${set}"`); process.exit(2); }
const [imp, jsx, ground] = SETS[set];
fs.mkdirSync(path.join(dir, "audio"), { recursive: true });
const w = (f, s) => fs.writeFileSync(path.join(dir, f), s);

w("brief.json", JSON.stringify({
  ask: "", subject: "", hero: "the one object the video is about",
  how: "the mechanism in one sentence", reveals: ["first surprising thing", "second", "the payoff"],
  set, characters: [], length: "55 to 70 seconds", angles: [],
}, null, 2) + "\n");
w("facts.json", JSON.stringify({ claims: [{ id: "c1", text: "", source: "", checked: "" }] }, null, 2) + "\n");
w("run.json", JSON.stringify({ stage: "brief", scriptApproved: false, stillsApproved: false }, null, 2) + "\n");
w("script.json", JSON.stringify({ title: "", voice: "am_michael", speed: 1.3, lines: ["hook line", "next line"] }, null, 2) + "\n");
w("story.ts", `import words from "./audio/words.json";
import { timeline, type Word } from "../../src/kit/timeline";
import { shot, type Key, type V3 } from "../../src/kit/camera";
${imp}

/** Every event is keyed to a spoken word: at("word"), at("word", { line: 3 }), T.lineStart(n), T.lineEnd(n). */
export const FPS = 30;
export const T = timeline(words as Word[], FPS);
const at = T.at;

export const E = {
  start: 0,
};

const HERO: V3 = [0, ${ground} + 0.1, 0];

/** Shot list: low and close, slow drift between keys, { cut: true } on big jumps (a whoosh plays on each cut). */
export const SHOTS: Key[] = [
  shot(0, HERO, 1.0, 18, 30),
  shot(T.total, HERO, 0.9, 20, 20),
];
`);
w("Video.tsx", `import React from "react";
import { World } from "../../src/kit/World";
import { CameraRig } from "../../src/kit/camera";
${imp}
import { Captions } from "../../src/kit/Captions";
import { EndCard } from "../../src/kit/Overlays";
import { cutWhooshes, type Cue } from "../../src/kit/sound";
import type { VideoSpec } from "../../src/kit/video";
import { E, FPS, SHOTS, T } from "./story";

const Scene: React.FC = () => (
  <World shadowBox={1.2} overlay={<>
    <EndCard from={T.lineStart(T.lines - 1)} title="TITLE" />
    <Captions words={T.captions} />
  </>}>
    <CameraRig keys={SHOTS} />
    ${jsx}
  </World>
);

const SOUNDS: Cue[] = [...cutWhooshes(SHOTS)];

export const video: VideoSpec = { id: "${slug}", component: Scene, durationInFrames: T.total, fps: FPS, sounds: SOUNDS, music: { mood: "bright" } };
`);
fs.writeFileSync(path.join(dir, "audio", "words.json"), JSON.stringify([{ w: "hook", s: 0.4, e: 0.8, line: 0 }, { w: "line", s: 1.2, e: 1.6, line: 1 }]));
sync();
console.log(`made videos/${slug}/ (set: ${set}). Next: fill brief.json and facts.json, write script.json, then node tools/estimate.mjs ${slug}`);
