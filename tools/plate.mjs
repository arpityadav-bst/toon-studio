// Optional painted far backdrop: node tools/plate.mjs <slug> "<what is far away>" [--cheap] [--mode live|mock]
// live (default when FAL_KEY is set) asks fal for one wide painted image; mock makes a free soft gradient so the
// whole flow can be tested at no cost. Either way it is softened and hazed to sit behind the code-built scene, and
// written to videos/<slug>/plates/backdrop.jpg. Use it with <Plate file="v/<slug>/plates/backdrop.jpg" .../>.
// The image's ground line should sit at about 72 % of its height: check one still and set groundLine to match.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { args, videoDir } from "./lib.mjs";
import { STYLE } from "./style.mjs";
import { readKey } from "../providers/contract.mjs";

const { pos, opt } = args();
const [slug, what] = pos;
if (!slug || !what) { console.error('usage: node tools/plate.mjs <slug> "<far scene, e.g. a wooden fence, a house wall, green hills>" [--cheap]'); process.exit(2); }
const dir = videoDir(slug);
const mode = opt.mode ?? process.env.TOON_FAL ?? (readKey("FAL_KEY") ? "live" : "mock");
const out = path.join(dir, "plates");
fs.mkdirSync(out, { recursive: true });
const raw = path.join(out, "raw.png");
const ff = (argv) => { const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...argv], { stdio: "inherit" }); if (r.status) process.exit(r.status); };

const P = STYLE.palette;
const prompt = [
  `Wide illustrated background painting for a 3D cartoon explainer: ${what}.`,
  "Empty scene, no people, no animals, no text, no logos, no objects in the foreground.",
  "The ground line runs straight across at about 72 percent of the image height; flat lawn or floor below it.",
  "Soft hand-painted look like a modern animated film backdrop: simple shapes, gentle painted texture, thin warm",
  `brown outlines, soft daylight, slightly muted warm palette (grass ${P.grass}, wood ${P.wood}, sky ${STYLE.sky}).`,
  "Eye level camera, straight on, no perspective tilt, no vignette, no depth of field blur.",
].join(" ");

if (mode === "mock") {
  ff(["-f", "lavfi", "-i", `gradients=s=2048x1160:c0=${STYLE.sky.replace("#", "0x")}:c1=${P.grass.replace("#", "0x")}:x0=0:y0=0:x1=0:y1=1160:d=1`, "-frames:v", "1", raw]);
  console.log("plate: mock gradient (no cost)");
} else if (mode === "live") {
  const { createProvider } = await import("../providers/fal.mjs");
  const fal = createProvider({ videoDir: dir });
  const r = await fal.image({ prompt, aspect: "16:9", cheap: Boolean(opt.cheap), outDir: out });
  fs.renameSync(r.files.image, raw);
  console.log(`plate: fal image${r.cached ? " (cached)" : ""}, about $${r.usd.toFixed(2)}`);
} else { console.error(`mode "${mode}": use live or mock`); process.exit(2); }

const haze = STYLE.haze.color.replace("#", "0x");
ff(["-i", raw, "-filter_complex",
  `[0]scale=2048:-2,gblur=sigma=1.4[a];color=c=${haze}:s=2048x1160[h];[h][a]scale2ref[h2][a2];[h2][a2]blend=all_mode=normal:all_opacity=0.08`,
  "-frames:v", "1", "-q:v", "3", path.join(out, "backdrop.jpg")]);
fs.rmSync(raw, { force: true });
fs.writeFileSync(path.join(out, "plate.json"), JSON.stringify({ what, mode, prompt, made: new Date().toISOString().slice(0, 10) }, null, 2));
console.log(`wrote videos/${slug}/plates/backdrop.jpg`);
