// Look-check stills (SPD-02): node tools/stills.mjs <slug> <frames, comma list, may include "beats"> [--scale 0.5] [--sheet]
// "beats" takes the middle of every caption line from words.json. Stills go to videos/<slug>/out/stills/, which is
// cleared first (--keep adds to it instead).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { renderStill, selectComposition } from "@remotion/renderer";
import { args, bundleIt, config, videoDir } from "./lib.mjs";

const { pos, opt } = args();
const [slug, list = "beats"] = pos;
if (!slug) { console.error("usage: node tools/stills.mjs <slug> <frames|beats> [--scale 0.5]"); process.exit(2); }
const dir = videoDir(slug);
const cfg = config();
const scale = Number(opt.scale ?? 0.5);
const serveUrl = await bundleIt(slug);
const opts = { serveUrl, chromiumOptions: { gl: cfg.gl }, onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text); } };
const composition = await selectComposition({ ...opts, id: slug });
const beats = () => {
  const words = JSON.parse(fs.readFileSync(path.join(dir, "audio", "words.json"), "utf8"));
  const lines = [...new Set(words.map((w) => w.line))];
  return lines.map((l) => { const ws = words.filter((w) => w.line === l); return Math.round(((ws[0].s + ws[ws.length - 1].e) / 2) * composition.fps); });
};
const frames = [...new Set(list.split(",").flatMap((x) => (x === "beats" ? beats() : [Number(x)])))].sort((a, b) => a - b);
const out = path.join(dir, "out", "stills");
fs.mkdirSync(out, { recursive: true });
// Old stills from earlier timings would sit beside the new ones under other frame numbers: clear them first.
if (!opt.keep) for (const f of fs.readdirSync(out)) if (/\.(png|jpg)$/.test(f)) fs.rmSync(path.join(out, f));
for (const frame of frames) {
  const f = Math.min(frame, composition.durationInFrames - 1);
  await renderStill({ ...opts, composition, frame: f, scale, output: path.join(out, `${f}.png`) });
  console.log("still", f);
}
if (opt.sheet) {
  // All stills on one image, in frame order: 6 across, each 180 px wide.
  const list = path.join(out, "sheet.txt");
  fs.writeFileSync(list, frames.map((f) => `file '${Math.min(f, composition.durationInFrames - 1)}.png'`).join("\n"));
  const rows = Math.ceil(frames.length / 6);
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=180:-2,tile=6x${rows}`, "-frames:v", "1", path.join(out, "sheet.jpg")], { stdio: "inherit" });
  fs.unlinkSync(list);
  console.log("sheet", path.join(out, "sheet.jpg"));
}
process.exit(0);
