// Glitch probe (GL-01..06): node tools/probe.mjs <slug> [--every 3] [--from s --to s]
// Also: overlays crossing parts (cross, fails); notes for the hero cut off by a sliver at the frame edge and shots
// over 3 s (the builder and the polish gate act on them).
// While building, --every 6 and a --from/--to range around what changed are enough; the final pass is the whole
// video at the default (tools/look.mjs --final does both).
// Renders every Nth frame small and without post effects, reads the PROBE line each frame logs, and fails on:
//   clip     two tagged parts overlap on their real shapes, unless the overlap is a joint that never moves (same
//            relative pose in every overlapping frame, for at least a second), or the pair is in tag.touch by exact id
//   untagged a shadow-casting part inside the hero's box has no tag and no Assembly, so nothing can check it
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
import { args, bundleIt, config, rangeOf, videoDir } from "./lib.mjs";
import { STYLE } from "./style.mjs";

const { pos, opt } = args();
const [slug] = pos;
const dir = videoDir(slug);
const every = Number(opt.every ?? 3);
const cfg = config();
const serveUrl = await bundleIt(slug);
const inputProps = { probe: true };
const comp = await selectComposition({ serveUrl, id: slug, inputProps, chromiumOptions: { gl: cfg.gl } });
const rows = [];
await renderFrames({
  serveUrl, composition: comp, inputProps, chromiumOptions: { gl: cfg.gl }, everyNthFrame: every, scale: 0.25,
  frameRange: rangeOf(opt, comp),
  imageFormat: "jpeg", jpegQuality: 10, outputDir: fs.mkdtempSync(path.join(os.tmpdir(), "toon-probe-")),
  concurrency: Number(opt.concurrency ?? cfg.concurrency),
  onBrowserLog: (l) => { if (l.text.startsWith("PROBE ")) rows.push(JSON.parse(l.text.slice(6))); },
  onStart: () => {}, onFrameUpdate: () => {},
});
rows.sort((a, b) => a.f - b.f);
if (opt.raw) fs.writeFileSync(path.join(dir, "out", "probe-raw.json"), JSON.stringify(rows));

const cap = STYLE.captions.y;
const fails = [];
const say = (f, kind, what) => fails.push({ f, kind, what });
const edges = []; // frames where the hero is cut off by a sliver
// Overlapping pairs: a joint passes only if its relative pose never changes and it lasts a second or more.
const pairs = new Map();
// The pose arrives with scale (pop-ins) and unseen spins of round parts already taken out (src/kit/Probe.tsx).
// A part mid pop (growing out of its mount) is the house look, not a clip: skip frames where the pair's relative
// scale is not the one it has most of the time.
const scales = new Map();
for (const r of rows) for (const [a, b, , , s] of r.pairs ?? []) {
  const k = `${a} x ${b}`, m = scales.get(k) ?? new Map();
  m.set(s, (m.get(s) ?? 0) + 1);
  scales.set(k, m);
}
const usual = new Map([...scales].map(([k, m]) => [k, [...m].sort((x, y) => y[1] - x[1])[0][0]]));
for (const r of rows) for (const [a, b, hit, pose, s] of r.pairs ?? []) {
  if (!hit || Math.abs(s - usual.get(`${a} x ${b}`)) > 0.02) continue;
  const k = `${a} x ${b}`;
  if (!pairs.has(k)) pairs.set(k, []);
  pairs.get(k).push({ f: r.f, pose });
}
for (const [k, list] of pairs) {
  const p0 = list[0].pose;
  const moves = list.some((x) => x.pose.some((v, i) => Math.abs(v - p0[i]) > 0.003));
  if (!moves && list.length * every >= comp.fps) continue;
  const why = moves ? "they overlap while moving" : "a brief overlap";
  for (const x of list) say(x.f, "clip", `${k} (${why}; exact ids in tag.touch only if one turns around the other)`);
}
for (const r of rows) {
  for (const [o, b] of r.clips ?? []) say(r.f, "cross", `${o} crosses ${b} (an arrow, ring or rope goes around parts, never through; list only the part it is fixed to in its touch)`);
  if (r.untagged?.length) say(r.f, "untagged", `${r.untagged.length} shape(s) (${r.untagged.slice(0, 4).join(", ")}) inside the hero's box have no tag and no Assembly around them, so no check sees them: wrap the hero in <Assembly id=...>`);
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
    else {
      // a hero cut off by a sliver reads as a framing mistake: either all in, or clearly cropped (a close-up)
      const w = x1 - x0, h = y1 - y0, over = Math.max(0, -x0, x1 - 1) / w + Math.max(0, -y0, y1 - 1) / h;
      if (over > 0.004 && over < 0.05) edges.push(r.f); // a warning: a close-up may crop on purpose
    }
  }
}
const found = new Set(rows.flatMap((r) => r.hasBase ?? []));
for (const b of new Set(rows.flatMap((r) => r.noBase ?? []))) if (!found.has(b))
  say(rows[0]?.f ?? 0, "base", `restOn "${b}" is never in the scene (surfaces: garden "table", workshop "bench", kitchen "counter", lake "dock", any set "ground")`);
// Shot lengths from the camera path: a jump much bigger than the usual step between samples is a cut.
const steps = rows.slice(1).map((r, i) => Math.hypot(...r.cam.map((v, k) => v - rows[i].cam[k])));
const usualStep = [...steps].sort((x, y) => x - y)[Math.floor(steps.length / 2)] ?? 0;
const cutsAt = [rows[0]?.f ?? 0, ...rows.slice(1).filter((r, i) => steps[i] > Math.max(0.08, usualStep * 8)).map((r) => r.f), rows.at(-1)?.f ?? 0];
const holds = cutsAt.slice(1).map((c, i) => [cutsAt[i], c]).filter(([a, b]) => b - a > comp.fps * 3);
const holdNote = holds.length ? `shots over 3 s (frames ${holds.map(([a, b]) => `${a}-${b}`).join(", ")}): cut, or move the camera with purpose` : "";
// Group runs of the same problem, so one long overlap is one line, not fifty.
const groups = [];
for (const x of fails) {
  const g = groups.find((g) => g.kind === x.kind && (g.what === x.what || x.kind === "untagged") && x.f - g.to <= every * 2);
  if (g) g.to = x.f; else groups.push({ kind: x.kind, what: x.what, from: x.f, to: x.f });
}
// A hero out of frame for under half a second is an entrance or an exit, not a lost subject.
for (let i = groups.length - 1; i >= 0; i--) if (groups[i].kind === "hero" && groups[i].to - groups[i].from + every < comp.fps / 2) groups.splice(i, 1);
fs.mkdirSync(path.join(dir, "out"), { recursive: true });
fs.writeFileSync(path.join(dir, "out", "probe.json"), JSON.stringify({ frames: rows.length, every, groups, holds, edges }, null, 1));
if (holdNote) console.log("note:", holdNote);
const edgeRuns = edges.reduce((runs, f) => { const r = runs.at(-1); if (r && f - r[1] <= every * 2) r[1] = f; else runs.push([f, f]); return runs; }, []).filter(([a, b]) => b - a >= comp.fps / 2);
if (edgeRuns.length) console.log(`note: the hero is cut off by a sliver at the frame edge (frames ${edgeRuns.map(([a, b]) => `${a}-${b}`).join(", ")}): pull back so all of it shows, or go closer so the crop is clearly meant; a head or ears cut off is always a fix`);
for (const g of groups) console.log(`FAIL ${g.kind.padEnd(6)} frames ${g.from}-${g.to}: ${g.what}`);
console.log(`${groups.length ? "FAIL" : "PASS"} probe: ${rows.length} frames checked, ${groups.length} problems`);
process.exit(groups.length ? 1 : 0);
