// Static checks, no rendering: node checks/check.mjs <slug>   (or: node checks/check.mjs --kit for the kit only)
//   determinism  no Math.random, Date.now, new Date, useFrame or clocks in scene code (MOT-05, GL-06)
//   em dash      none anywhere in the video's files or the kit
//   size         code files at most 300 lines
//   brief        brief.json names the hero and how it works (the mechanism the video explains)
//   assets       every staticFile("v/<slug>/...") path exists in videos/<slug>/; no asset over 5 MB; every model listed in assets/SOURCES.md
//   script       script.json lines: no symbols the voice reads badly, no line over 200 characters
//   pacing       words.json: speech rate inside the style range, no silent gap longer than the limit
import fs from "node:fs";
import path from "node:path";
import { ROOT, VIDEOS, args } from "../tools/lib.mjs";
import { STYLE } from "../tools/style.mjs";

const { pos, opt } = args();
const slug = pos[0];
const fails = [], notes = [];
const fail = (what) => fails.push(what);
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, "/");
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (["node_modules", "out", "audio", "plates", "assets"].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]) : [];

const kitFiles = walk(path.join(ROOT, "src")).concat(walk(path.join(ROOT, "tools")), walk(path.join(ROOT, "checks")));
const vidFiles = slug ? walk(path.join(VIDEOS, slug)) : [];
const EM = String.fromCharCode(0x2014);
for (const f of [...kitFiles, ...vidFiles]) {
  if (!/\.(tsx?|mjs|json|md)$/.test(f)) continue;
  const s = fs.readFileSync(f, "utf8");
  if (s.includes(EM)) fail(`em dash in ${rel(f)}`);
  if (/\.(tsx?|mjs)$/.test(f) && s.split("\n").length > 300) fail(`${rel(f)} has ${s.split("\n").length} lines (max 300)`);
  const scene = /\.tsx?$/.test(f) && !/loader\.ts$|fonts\.ts$/.test(f);
  if (scene) {
    const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    for (const [re, what] of [[/Math\.random\(/, "Math.random (use rng(seed))"], [/Date\.now\(|new Date\(/, "the clock"], [/\buseFrame\(/, "useFrame (use useCurrentFrame)"], [/performance\.now\(/, "performance.now"]])
      if (re.test(code)) fail(`${rel(f)} uses ${what}: every frame must come from the frame number`);
  }
}

if (slug) {
  const dir = path.join(VIDEOS, slug);
  for (const f of vidFiles.filter((f) => /\.tsx?$/.test(f))) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/["'`]v\/([\w-]+)\/([^"'`]+)["'`]/g)) {
      if (m[1] !== slug) fail(`${rel(f)} points at another video's file: v/${m[1]}/${m[2]}`);
      else if (!fs.existsSync(path.join(dir, m[2]))) fail(`${rel(f)}: missing videos/${slug}/${m[2]}`);
    }
  }
  const vt = path.join(dir, "Video.tsx");
  const spec = fs.existsSync(vt) ? fs.readFileSync(vt, "utf8") : "";
  for (const [k, want] of [["width", 1080], ["height", 1920]]) {
    const m = spec.match(new RegExp(`\\b${k}\\s*:\\s*(\\d{3,4})\\b`)); // a frame size, not a part's height
    if (m && Number(m[1]) !== want) fail(`Video.tsx sets ${k} ${m[1]}: every video is portrait 1080x1920`);
  }
  let gallery = false;
  const bp = path.join(dir, "brief.json");
  if (!fs.existsSync(bp)) fail(`no videos/${slug}/brief.json (node tools/new.mjs writes one)`);
  else {
    const b = JSON.parse(fs.readFileSync(bp, "utf8"));
    gallery = b.gallery === true;
    if (gallery) notes.push("a kit gallery (brief.gallery): script and pacing checks skipped");
    else if (!b.hero || /the one object/.test(b.hero)) fail("brief.json: name the hero");
    if (!gallery && (!b.how || /the mechanism in one sentence/.test(b.how))) fail("brief.json: say how it works in one sentence (how); a story prompt still needs a mechanism");
  }
  for (const sub of ["assets", "plates"]) {
    const d = path.join(dir, sub);
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) {
      const mb = fs.statSync(path.join(d, f)).size / 1e6;
      if (mb > 5) fail(`videos/${slug}/${sub}/${f} is ${mb.toFixed(1)} MB (max 5: simplify it or build it in code)`);
    }
    if (sub === "assets" && fs.existsSync(d)) {
      const src = path.join(d, "SOURCES.md"), listed = fs.existsSync(src) ? fs.readFileSync(src, "utf8") : "";
      for (const f of fs.readdirSync(d).filter((f) => /\.glb$/i.test(f))) if (!listed.includes(f)) fail(`videos/${slug}/assets/${f}: no source and licence in assets/SOURCES.md`);
    }
  }
  const sp = path.join(dir, "script.json");
  if (gallery) { /* a kit gallery has no script or voice */ } else if (fs.existsSync(sp)) {
    const script = JSON.parse(fs.readFileSync(sp, "utf8"));
    script.lines.forEach((l, i) => {
      if (l.length > 200) fail(`script line ${i + 1} is ${l.length} characters (max 200; split it)`);
      const bad = l.match(/[#@*_~^<>{}\[\]|\\=+]|\d+\s*x\s*\d+|\b[A-Z]{2,}s?\b/g);
      if (bad) notes.push(`script line ${i + 1}: check how the voice says ${[...new Set(bad)].join(" ")}`);
    });
  } else fail(`no videos/${slug}/script.json`);
  const wp = path.join(dir, "audio", "words.json");
  if (gallery) { /* no voice */ } else if (fs.existsSync(wp)) {
    const words = JSON.parse(fs.readFileSync(wp, "utf8"));
    const meta = fs.existsSync(path.join(dir, "audio", "words.meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "audio", "words.meta.json"), "utf8")) : {};
    const p = STYLE.pacing;
    const speech = words.reduce((a, w) => a + (w.e - w.s), 0);
    const span = words.at(-1).e - words[0].s;
    const wps = words.length / span;
    if (wps < p.wpsMin || wps > p.wpsMax) fail(`speech rate ${wps.toFixed(2)} words a second, outside ${p.wpsMin} to ${p.wpsMax} (change --speed or the script)`);
    for (let i = 1; i < words.length; i++) {
      const g = words[i].s - words[i - 1].e;
      if (g > p.maxGapSec) fail(`silence of ${g.toFixed(1)} s before "${words[i].w}" (max ${p.maxGapSec})`);
    }
    notes.push(`pacing: ${words.length} words in ${span.toFixed(1)} s, ${wps.toFixed(2)} a second, ${(speech / span * 100).toFixed(0)} % speaking`);
    if (meta.source === "estimate") notes.push("timings are an estimate: run node tools/voice.mjs " + slug + " before the final render");
  } else fail(`no audio/words.json: run node tools/estimate.mjs ${slug} (or tools/voice.mjs)`);
}

for (const n of notes) console.log("note:", n);
for (const f of fails) console.log("FAIL", f);
console.log(`${fails.length ? "FAIL" : "PASS"} checks${slug ? " for " + slug : " (kit)"}: ${fails.length} problems`);
process.exit(fails.length ? 1 : 0);
