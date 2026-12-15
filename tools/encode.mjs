// Final file: node tools/encode.mjs <slug> [--share]
// Mixes voice + effects + music (the music ducks under the voice) and muxes it onto out/silent.mp4, giving
// out/<slug>.mp4. --share also writes a smaller copy for chat apps (CRF 26). Needs ffmpeg on the PATH.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { args, videoDir } from "./lib.mjs";

const { pos, opt } = args();
const [slug] = pos;
const dir = videoDir(slug);
const a = (f) => path.join(dir, "audio", f);
const silent = path.join(dir, "out", "silent.mp4");
if (!fs.existsSync(silent)) throw new Error("no out/silent.mp4: run node tools/render.mjs " + slug);
const ins = [], parts = [];
const add = (f, label, vol) => { if (fs.existsSync(a(f))) { ins.push("-i", a(f)); parts.push({ label, vol, i: ins.length / 2 }); } };
add("voice.wav", "voice", 1.0);
add("sfx.wav", "sfx", 0.55);
add("music.wav", "music", 0.16);
const has = (l) => parts.find((p) => p.label === l);
const f = [];
for (const p of parts) f.push(`[${p.i}:a]aresample=48000,volume=${p.vol}${p.label === "voice" ? ",asplit=2[voice][vkey]" : `[${p.label}]`}`);
let musicOut = "music";
if (has("music") && has("voice")) { f.push(`[music][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mduck]`); musicOut = "mduck"; }
else if (has("voice")) f.push(`[vkey]anullsink`);
const mixIn = [has("voice") && "[voice]", has("sfx") && "[sfx]", has("music") && `[${musicOut}]`].filter(Boolean);
f.push(`${mixIn.join("")}amix=inputs=${mixIn.length}:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[mix]`);
const out = path.join(dir, "out", `${slug}.mp4`);
const run = (argv) => { const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...argv], { stdio: "inherit" }); if (r.status) process.exit(r.status); };
if (!parts.length) run(["-i", silent, "-c", "copy", out]);
else run(["-i", silent, ...ins, "-filter_complex", f.join(";"), "-map", "0:v", "-map", "[mix]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", out]);
console.log("final:", path.relative(process.cwd(), out));
if (opt.share) {
  const share = path.join(dir, "out", `${slug}-share.mp4`);
  run(["-i", out, "-c:v", "libx264", "-crf", "26", "-preset", "slow", "-c:a", "copy", "-movflags", "+faststart", share]);
  console.log("share:", path.relative(process.cwd(), share));
}
