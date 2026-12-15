// A model too hard to build in code: node tools/model3d.mjs <slug> <name> "<the object>" [--cheap] [--mode live|mock]
// live: one fal image of the object alone in the house palette, then fal image-to-3D, then gltf-transform shrinks
// it (quantize, simplify, textures at most 1024) into videos/<slug>/assets/<name>.glb. Use it with
// <Model file="v/<slug>/assets/<name>.glb" height={...} id="<name>" /> (src/kit/asset.tsx). mock: costs nothing and
// writes nothing, so a dry run passes; build the part from primitives instead. Every call is cached in cost.csv.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { args, videoDir, sync } from "./lib.mjs";
import { STYLE } from "./style.mjs";
import { readKey } from "../providers/contract.mjs";

const { pos, opt } = args();
const [slug, name, what] = pos;
if (!slug || !name || !what || !/^[a-z0-9-]+$/.test(name)) {
  console.error('usage: node tools/model3d.mjs <slug> <name, lowercase-with-dashes> "<the object, e.g. a vintage toaster>" [--cheap]');
  process.exit(2);
}
const dir = videoDir(slug);
const mode = opt.mode ?? process.env.TOON_FAL ?? (readKey("FAL_KEY") ? "live" : "mock");
if (mode === "mock") { console.log(`model3d: mock mode, no model made for "${what}": build it from primitives (src/kit/parts.ts)`); process.exit(0); }
if (mode !== "live") { console.error(`mode "${mode}": use live or mock`); process.exit(2); }

const out = path.join(dir, "assets");
const work = path.join(dir, "cache", "model3d", name);
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(work, { recursive: true });
const P = STYLE.palette;
const prompt = [
  `One ${what}, alone, whole and centred, seen from a three-quarter view slightly above, on a plain white background.`,
  "Simple chunky toy-like shapes, flat matte colours, no text, no logos, no brand marks, no people, no shadow on the ground.",
  `Warm slightly muted colours (for example ${P.red}, ${P.wood}, ${P.blue}).`,
].join(" ");

const { createProvider } = await import("../providers/fal.mjs");
const fal = createProvider({ videoDir: dir });
const img = await fal.image({ prompt, aspect: "1:1", cheap: Boolean(opt.cheap), outDir: work });
console.log(`model3d: reference image${img.cached ? " (cached)" : ""}, about $${img.usd.toFixed(2)}: ${img.files.image}`);
const m = await fal.imageTo3d({ imagePath: img.files.image, cheap: Boolean(opt.cheap), outDir: work });
console.log(`model3d: image to 3D${m.cached ? " (cached)" : ""}, about $${m.usd.toFixed(2)}`);

const dest = path.join(out, `${name}.glb`);
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const r = spawnSync(npx, ["--yes", "@gltf-transform/cli@4.5.1", "optimize", m.files.model, dest, "--compress", "quantize", "--texture-size", "1024", "--simplify-ratio", "0.5"], { stdio: "inherit", shell: process.platform === "win32" });
if (r.status) { fs.copyFileSync(m.files.model, dest); console.log("model3d: gltf-transform failed, kept the raw model (it may be heavy)"); }
const mb = fs.statSync(dest).size / 1e6;
console.log(`wrote videos/${slug}/assets/${name}.glb (${mb.toFixed(1)} MB)${mb > 5 ? ": over 5 MB, renders will be slow; simplify more or build it in code" : ""}`);
sync();
