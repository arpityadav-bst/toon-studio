// Placeholder word timings from script.json before any voice exists: node tools/estimate.mjs <slug> [--wps 2.6]
// Lets stills, the probe and the pacing check run before the voice is made. tools/voice.mjs overwrites them.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { args, videoDir } from "./lib.mjs";

export function estimateWords(lines, wps = 2.6, gap = 0.35, lead = 0.4) {
  const out = [];
  let t = lead;
  lines.forEach((line, li) => {
    const ws = line.split(/\s+/).filter(Boolean);
    const weights = ws.map((w) => 0.6 + w.replace(/[^\p{L}\p{N}]/gu, "").length * 0.12);
    const total = ws.length / wps;
    const sum = weights.reduce((a, b) => a + b, 0);
    ws.forEach((w, i) => {
      const d = (weights[i] / sum) * total;
      out.push({ w, s: +t.toFixed(3), e: +(t + d * 0.92).toFixed(3), line: li });
      t += d;
    });
    t += gap + (/[.!?]$/.test(line.trim()) ? 0.15 : 0);
  });
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pos, opt } = args();
  const dir = videoDir(pos[0]);
  const script = JSON.parse(fs.readFileSync(path.join(dir, "script.json"), "utf8"));
  const words = estimateWords(script.lines, Number(opt.wps ?? 2.6));
  fs.mkdirSync(path.join(dir, "audio"), { recursive: true });
  fs.writeFileSync(path.join(dir, "audio", "words.json"), JSON.stringify(words, null, 1));
  fs.writeFileSync(path.join(dir, "audio", "words.meta.json"), JSON.stringify({ source: "estimate", wps: Number(opt.wps ?? 2.6) }, null, 2));
  console.log(`estimated ${words.length} words, ${words[words.length - 1].e.toFixed(1)} s`);
}
