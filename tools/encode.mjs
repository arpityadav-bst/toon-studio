// Final file: node tools/encode.mjs <slug>
// Mixes voice + effects + music (the music ducks under the voice) onto out/silent.mp4 and encodes the one file to
// hand over, out/<slug>.mp4: portrait 1080x1920, H.264 CRF 20 tuned for flat animation (crisp, no blocking), always
// under 70 MB (over 68 MB it is redone in two passes at the bitrate that lands on 65 MB). No second copy is made.
// Needs ffmpeg on the PATH.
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
const v = ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-pix_fmt", "yuv420p", "-profile:v", "high"];
const audio = parts.length ? ["-filter_complex", f.join(";"), "-map", "0:v", "-map", "[mix]", "-c:a", "aac", "-b:a", "160k", "-shortest"] : ["-map", "0:v"];
const tail = [...audio, "-movflags", "+faststart"];
run(["-i", silent, ...ins, ...v, "-crf", "20", ...tail, out]);
const MB = (x) => fs.statSync(x).size / 1e6;
if (MB(out) > 68) {
  const secs = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", silent], { encoding: "utf8" }).stdout) || 80;
  const kbps = Math.floor((65 * 8000) / secs - 160);
  const log = path.join(dir, "out", "pass");
  run(["-i", silent, ...v, "-b:v", `${kbps}k`, "-pass", "1", "-passlogfile", log, "-an", "-f", "mp4", process.platform === "win32" ? "NUL" : "/dev/null"]);
  run(["-i", silent, ...ins, ...v, "-b:v", `${kbps}k`, "-pass", "2", "-passlogfile", log, ...tail, out]);
  for (const x of fs.readdirSync(path.join(dir, "out"))) if (x.startsWith("pass")) fs.rmSync(path.join(dir, "out", x));
}
const size = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", out], { encoding: "utf8" }).stdout.trim().split(",").filter(Boolean).join("x");
console.log(`final: ${path.relative(process.cwd(), out)} (${MB(out).toFixed(1)} MB, ${size})`);
if (size !== "1080x1920") console.log("WARNING: not 1080x1920 portrait");
