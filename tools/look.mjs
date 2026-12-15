// One look at a video while building it: node tools/look.mjs <slug> [--from s --to s] [--final]
// Bundles once and runs, on that one bundle: the probe, the stills sheet (beats) and the motion sheets.
//   default   probe every 6th frame; with --from/--to only that stretch is probed and its motion sheets redone
//   --final   the whole video, probe at every 3rd frame, every motion sheet: run before the polish gate and after
//             the voice, never skip it
// Run it through the machine lock as one heavy job. Exits 1 when the probe fails.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { args, bundleIt } from "./lib.mjs";

const { pos, opt } = args();
const [slug] = pos;
if (!slug) { console.error("usage: node tools/look.mjs <slug> [--from s --to s] [--final]"); process.exit(2); }
const final = Boolean(opt.final);
const range = !final && (opt.from !== undefined || opt.to !== undefined) ? ["--from", String(opt.from ?? 0), "--to", String(opt.to ?? 1e9)] : [];
const t0 = Date.now();
const serveUrl = await bundleIt(slug);
const env = { ...process.env, TOON_SERVE_URL: serveUrl, TOON_SERVE_SLUG: slug };
const run = (tool, extra) => spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), `${tool}.mjs`), slug, ...extra], { stdio: "inherit", env }).status;
const probe = run("probe", ["--every", final ? "3" : "6", ...range]);
run("stills", ["beats", "--sheet"]);
run("motion", range);
console.log(`look ${final ? "(final) " : ""}done in ${Math.round((Date.now() - t0) / 1000)} s: probe ${probe === 0 ? "PASS" : "FAIL"}, stills sheet out/stills/sheet.jpg, motion sheets out/motion/`);
process.exit(probe === 0 ? 0 : 1);
