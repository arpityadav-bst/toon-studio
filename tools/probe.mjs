// Glitch probe (GL-01..06): node tools/probe.mjs <slug> [--every 3]
// Renders every Nth frame small and without post effects, reads the PROBE line each frame logs, and fails on:
//   clip     two solid parts overlap (tag solid; parts that touch by design share an id prefix or tag.touch)
//   float    a part tagged restOn sits more than 4 mm above its base     sink  more than 4 mm into it
//   camera   the camera is inside a solid part
//   hero     the hero (tag hero) is wholly out of frame, or hidden behind the caption, for half a second or more
//   spin     a part turns so fast per frame that it strobes or seems to spin backwards (tag spin, blades, blur)
//   base     a restOn id that never exists in any frame (a typo: the gap check would silently skip it)
// Writes out/probe.json. Exit code 1 when anything fails, so it can gate a render.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderFrames, selectComposition } from "@remotion/renderer";
import { args, bundleIt, config, videoDir } from "./lib.mjs";
import { STYLE } from "./style.mjs";

const { pos, opt } = args();
const [slug] = pos;
const dir = videoDir(slug);
const every = Number(opt.every ?? 3);
const cfg = config();
const serveUrl = await bundleIt();
const inputProps = { probe: true };
const comp = await selectComposition({ serveUrl, id: slug, inputProps, chromiumOptions: { gl: cfg.gl } });
const rows = [];
await renderFrames({
  serveUrl, composition: comp, inputProps, chromiumOptions: { gl: cfg.gl }, everyNthFrame: every, scale: 0.25,
  imageFormat: "jpeg", jpegQuality: 10, outputDir: fs.mkdtempSync(path.join(os.tmpdir(), "toon-probe-")),
  concurrency: Number(opt.concurrency ?? cfg.concurrency),
  onBrowserLog: (l) => { if (l.text.startsWith("PROBE ")) rows.push(JSON.parse(l.text.slice(6))); },
  onStart: () => {}, onFrameUpdate: () => {},
});
rows.sort((a, b) => a.f - b.f);

const cap = STYLE.captions.y;
const fails = [];
const say = (f, kind, what) => fails.push({ f, kind, what });
for (const r of rows) {
  for (const [a, b] of r.hits) say(r.f, "clip", `${a} x ${b}`);
  for (const [id, g] of r.gaps) {
    if (g > 0.004) say(r.f, "float", `${id} ${(g * 1000).toFixed(0)} mm above its base`);
    if (g < -0.004) say(r.f, "sink", `${id} ${(-g * 1000).toFixed(0)} mm into its base`);
  }
  for (const id of r.inside) say(r.f, "camera", `inside ${id}`);
  for (const [id, deg, blades, blur] of r.spins ?? []) {
    const limit = blades ? 162 / blades : 60; // past 0.45 of the blade spacing a frame, blades read as backwards
    if (!blur && Math.abs(deg) > limit) say(r.f, "spin", `${id} turns ${Math.abs(deg).toFixed(0)} degrees a frame (limit ${limit.toFixed(0)} for ${blades || "no"} blades): slow it for the shot or fade it into a SpinBlur and tag blur`);
  }
  if (r.hero) {
    const [x0, y0, x1, y1] = r.hero;
    if (x1 < 0 || x0 > 1 || y1 < 0 || y0 > 1) say(r.f, "hero", `is out of the frame [${r.hero}]`);
    else if (y0 > cap - 0.04 && y1 < cap + 0.08) say(r.f, "hero", `sits behind the caption`);
  }
}
const found = new Set(rows.flatMap((r) => r.hasBase ?? []));
for (const b of new Set(rows.flatMap((r) => r.noBase ?? []))) if (!found.has(b))
  say(rows[0]?.f ?? 0, "base", `restOn "${b}" is never in the scene (surfaces: garden "table", workshop "bench", kitchen "counter", lake "dock", any set "ground")`);
// Group runs of the same problem, so one long overlap is one line, not fifty.
const groups = [];
for (const x of fails) {
  const g = groups.find((g) => g.kind === x.kind && g.what === x.what && x.f - g.to <= every * 2);
  if (g) g.to = x.f; else groups.push({ kind: x.kind, what: x.what, from: x.f, to: x.f });
}
// A hero out of frame for under half a second is an entrance or an exit, not a lost subject.
for (let i = groups.length - 1; i >= 0; i--) if (groups[i].kind === "hero" && groups[i].to - groups[i].from + every < comp.fps / 2) groups.splice(i, 1);
fs.mkdirSync(path.join(dir, "out"), { recursive: true });
fs.writeFileSync(path.join(dir, "out", "probe.json"), JSON.stringify({ frames: rows.length, every, groups }, null, 1));
for (const g of groups) console.log(`FAIL ${g.kind.padEnd(6)} frames ${g.from}-${g.to}: ${g.what}`);
console.log(`${groups.length ? "FAIL" : "PASS"} probe: ${rows.length} frames checked, ${groups.length} problems`);
process.exit(groups.length ? 1 : 0);
