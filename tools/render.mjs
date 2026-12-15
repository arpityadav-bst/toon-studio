// Renders a video: node tools/render.mjs <slug> [--preview] [--concurrency N]
// --preview: half size (540x960) for a quick look before the full render (SPD-02).
// Writes videos/<slug>/out/silent.mp4 (or preview.mp4), then run tools/encode.mjs to add sound.
import fs from "node:fs";
import path from "node:path";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { args, bundleIt, config, saveConfig, videoDir } from "./lib.mjs";

const { pos, opt } = args();
const [slug] = pos;
if (!slug) { console.error("usage: node tools/render.mjs <slug> [--preview]"); process.exit(2); }
const dir = videoDir(slug);
const cfg = config();
const serveUrl = await bundleIt(slug);
const opts = { serveUrl, chromiumOptions: { gl: cfg.gl }, onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text); } };
const composition = await selectComposition({ ...opts, id: slug });
const preview = Boolean(opt.preview);
const output = path.join(dir, "out", preview ? "preview.mp4" : "silent.mp4");
fs.mkdirSync(path.dirname(output), { recursive: true });
const t0 = Date.now();
let last = -1;
await renderMedia({
  ...opts, composition, codec: "h264", crf: 16, outputLocation: output, muted: true,
  scale: preview ? 0.5 : 1,
  concurrency: Number(opt.concurrency ?? cfg.concurrency),
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; process.stdout.write(`${p * 10}% `); } },
});
const sec = (Date.now() - t0) / 1000;
const spf = sec / composition.durationInFrames;
console.log(`\n${slug}: ${composition.durationInFrames} frames in ${sec.toFixed(1)} s (${spf.toFixed(3)} s a frame) -> ${path.relative(process.cwd(), output)}`);
if (!preview) saveConfig({ secPerFrame: +spf.toFixed(4) });
process.exit(0);
