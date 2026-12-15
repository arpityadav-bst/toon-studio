// Motion sheets for the polish gate: node tools/motion.mjs <slug> [--per-second 4] [--scale 0.3] [--from s --to s]
// With a range, only the sheets it touches are rendered again (whole 6-second sheets); the others stay.
// Renders the whole video at a few frames a second, in the full look, and tiles them into contact sheets of
// 6 seconds each (6 across, 4 rows at 4 a second): videos/<slug>/out/motion/sheet_01.jpg, sheet_02.jpg, ...
// Stills show single moments; these show the motion between them: parts passing through each other, jumps,
// pops, holds and cuts. A fresh reviewer reads them with docs/REVIEW.md next to the reference in docs/reference/.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { renderFrames, selectComposition } from "@remotion/renderer";
import { args, bundleIt, config, rangeOf, videoDir } from "./lib.mjs";

const { pos, opt } = args();
const [slug] = pos;
if (!slug) { console.error("usage: node tools/motion.mjs <slug> [--per-second 4] [--scale 0.3]"); process.exit(2); }
const dir = videoDir(slug);
const cfg = config();
const perSecond = Number(opt["per-second"] ?? 4);
const scale = Number(opt.scale ?? 0.3);
const serveUrl = await bundleIt(slug);
const comp = await selectComposition({ serveUrl, id: slug, chromiumOptions: { gl: cfg.gl } });
const every = Math.max(1, Math.round(comp.fps / perSecond));
const out = path.join(dir, "out", "motion");
const raw = path.join(out, "frames");
const blk = comp.fps * 6, r0 = rangeOf(opt, comp, blk);
const range = r0 && [r0[0], Math.min(comp.durationInFrames - 1, Math.ceil((r0[1] + 1) / blk) * blk - 1)]; // whole sheets
const first = range ? range[0] / blk : 0; // the first sheet's number - 1
if (!range) fs.rmSync(out, { recursive: true, force: true });
fs.rmSync(raw, { recursive: true, force: true });
fs.mkdirSync(raw, { recursive: true });
await renderFrames({
  serveUrl, composition: comp, chromiumOptions: { gl: cfg.gl }, everyNthFrame: every, scale, imageFormat: "jpeg",
  jpegQuality: 80, outputDir: raw, frameRange: range, concurrency: Number(opt.concurrency ?? cfg.concurrency),
  onStart: () => {}, onFrameUpdate: () => {},
});
const files = fs.readdirSync(raw).filter((f) => /\.jpe?g$/.test(f)).sort();
const per = 6 * perSecond; // frames on one sheet: 6 seconds
const cols = 6, rows = Math.ceil(per / cols);
let n = 0;
for (let i = 0; i < files.length; i += per, n++) {
  const list = path.join(out, "list.txt");
  fs.writeFileSync(list, files.slice(i, i + per).map((f) => `file '${path.join(raw, f).replace(/\\/g, "/")}'`).join("\n"));
  const name = `sheet_${String(first + n + 1).padStart(2, "0")}.jpg`;
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=216:-2,tile=${cols}x${rows}:padding=4:color=white`, "-frames:v", "1", path.join(out, name)], { stdio: "inherit" });
  fs.unlinkSync(list);
  console.log(`${name}: seconds ${(first + n) * 6} to ${(first + n) * 6 + 6}, ${perSecond} frames a second, read left to right, top to bottom`);
}
fs.rmSync(raw, { recursive: true, force: true });
console.log(`${n} motion sheets in videos/${slug}/out/motion/`);
process.exit(0);
