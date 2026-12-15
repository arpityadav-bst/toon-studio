// Setup check: node tools/doctor.mjs
// Node version, ffmpeg, the Remotion browser, WebGL (tries angle, then swangle), a timed test still, the fal key.
// Writes the working GL option and speed to ~/.toon-studio/config.json, which the other tools read.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { renderStill, selectComposition } from "@remotion/renderer";
import { bundleIt, saveConfig, sync } from "./lib.mjs";
import { readKey } from "../providers/contract.mjs";

const ok = (m) => console.log("ok  ", m), bad = (m, fix) => console.log("FAIL", m, fix ? `\n     fix: ${fix}` : "");
let fails = 0;
const major = Number(process.versions.node.split(".")[0]);
if (major >= 20) ok(`node ${process.versions.node}`); else { fails++; bad(`node ${process.versions.node}`, "install Node 20 or newer"); }
const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
if (ff.status === 0) ok(ff.stdout.split("\n")[0]); else { fails++; bad("ffmpeg not found", "install ffmpeg and put it on the PATH (winget install ffmpeg / brew install ffmpeg / apt install ffmpeg)"); }
ok(`${os.cpus().length} CPU threads, ${(os.totalmem() / 2 ** 30).toFixed(0)} GB RAM`);
if (readKey("FAL_KEY")) ok("FAL_KEY found (only needed for painted backdrops or image-to-3D)");
else console.log("info no FAL_KEY: fine, fal is optional (painted backdrops, image-to-3D). tools/plate.mjs runs in free mock mode");

const slugs = sync();
if (!slugs.includes("drone")) { fails++; bad("videos/drone is missing", "restore it from git: it is the test scene"); }
else {
  const serveUrl = await bundleIt();
  let found = null;
  for (const gl of ["angle", "swangle"]) {
    try {
      const t0 = Date.now();
      const composition = await selectComposition({ serveUrl, id: "drone", chromiumOptions: { gl } });
      const out = path.join(os.tmpdir(), `toon-doctor-${gl}.png`);
      await renderStill({ serveUrl, composition, frame: 30, scale: 0.5, chromiumOptions: { gl }, output: out });
      const sec = (Date.now() - t0) / 1000;
      const bytes = fs.statSync(out).size;
      fs.rmSync(out, { force: true });
      if (bytes < 40000) throw new Error(`the test still came out blank (${bytes} bytes)`); // a real frame is far larger
      found = { gl, sec };
      break;
    } catch (e) {
      console.log(`info gl "${gl}" failed: ${String(e.message).split("\n")[0]}`);
    }
  }
  if (found) { ok(`WebGL works with gl "${found.gl}" (test still in ${found.sec.toFixed(1)} s)`); saveConfig({ gl: found.gl }); }
  else { fails++; bad("no WebGL backend worked", "run `npx remotion browser ensure`, update the graphics driver, and run doctor again"); }
}
console.log(fails ? `\n${fails} problem(s) to fix` : "\nready: try `node tools/stills.mjs drone 120,900`");
process.exit(fails ? 1 : 0);
