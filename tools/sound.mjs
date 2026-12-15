// Sound: node tools/sound.mjs <slug>
// Reads the video's cues and music settings from its composition, synthesizes every effect and the music bed in
// code, and writes videos/<slug>/audio/sfx.wav and music.wav. tools/encode.mjs mixes them under the voice.
import fs from "node:fs";
import path from "node:path";
import { selectComposition } from "@remotion/renderer";
import { args, bundleIt, config, videoDir } from "./lib.mjs";
import { SR, effect, music, wav } from "./synth.mjs";

const { pos } = args();
const [slug] = pos;
const dir = videoDir(slug);
const serveUrl = await bundleIt(slug);
const comp = await selectComposition({ serveUrl, id: slug, chromiumOptions: { gl: config().gl } });
const sec = comp.durationInFrames / comp.fps;
const { sounds = [], music: m = {} } = comp.props;

const sfx = new Float32Array(Math.ceil(sec * SR));
sounds.forEach((c, k) => {
  const buf = effect(c.kind, { dur: c.dur, pitch: c.pitch ?? 1, to: c.to ?? c.pitch ?? 1, seed: 11 + k * 7 });
  const at = Math.round((c.at / comp.fps) * SR), g = c.gain ?? 0.6;
  for (let i = 0; i < buf.length && at + i < sfx.length; i++) sfx[at + i] += buf[i] * g;
});
let peak = 0;
for (const v of sfx) peak = Math.max(peak, Math.abs(v));
if (peak > 0.95) for (let i = 0; i < sfx.length; i++) sfx[i] *= 0.95 / peak;

const bed = music(sec, m);
const out = path.join(dir, "audio");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "sfx.wav"), wav(sfx));
fs.writeFileSync(path.join(out, "music.wav"), wav(bed));
console.log(`sound: ${sounds.length} cues, music "${m.mood ?? "bright"}", ${sec.toFixed(1)} s`);
process.exit(0);
