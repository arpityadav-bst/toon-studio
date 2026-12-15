// Shared helpers for the tools: paths, per-user config, the video list sync and the Remotion bundle.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const VIDEOS = path.join(ROOT, "videos");
export const HOME = path.join(os.homedir(), ".toon-studio");

/** Remotion's temp files go to TOON_TMP when set (a big drive), else the OS temp folder (SET-01). */
export function useTmp() {
  const t = process.env.TOON_TMP;
  if (t) {
    fs.mkdirSync(t, { recursive: true });
    process.env.TEMP = process.env.TMP = process.env.TMPDIR = t;
  }
}

/** Per-PC settings written by doctor.mjs: GL backend, concurrency, measured speed. */
export function config() {
  const f = path.join(HOME, "config.json");
  const base = { gl: "angle", concurrency: Math.max(1, Math.min(4, Math.floor(os.cpus().length / 2))) };
  return fs.existsSync(f) ? { ...base, ...JSON.parse(fs.readFileSync(f, "utf8")) } : base;
}
export function saveConfig(patch) {
  fs.mkdirSync(HOME, { recursive: true });
  const f = path.join(HOME, "config.json");
  const cur = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  fs.writeFileSync(f, JSON.stringify({ ...cur, ...patch, updated: new Date().toISOString() }, null, 2));
}

export function videoDir(slug) {
  const d = path.join(VIDEOS, slug);
  if (!fs.existsSync(path.join(d, "Video.tsx"))) throw new Error(`no video "${slug}": expected ${path.relative(ROOT, d)}/Video.tsx (make one with: node tools/new.mjs ${slug})`);
  return d;
}

const SERVED = new Set([".jpg", ".jpeg", ".png", ".webp", ".glb", ".gltf", ".bin", ".ktx2"]);

/**
 * Writes src/videos.gen.ts (one composition per videos/<slug>/Video.tsx) and copies each video's images and
 * models to public/v/<slug>/ so staticFile("v/<slug>/...") finds them. Audio is muxed later, not served.
 */
export function sync() {
  const slugs = fs.existsSync(VIDEOS) ? fs.readdirSync(VIDEOS).filter((s) => fs.existsSync(path.join(VIDEOS, s, "Video.tsx"))).sort() : [];
  const lines = slugs.map((s, i) => `import { video as v${i} } from "../videos/${s}/Video";`);
  const body = `// Written by tools/sync.mjs: do not edit.\nimport type { VideoSpec } from "./kit/video";\n${lines.join("\n")}\nexport const VIDEOS: VideoSpec[] = [${slugs.map((_, i) => `v${i}`).join(", ")}];\n`;
  const gen = path.join(ROOT, "src", "videos.gen.ts");
  if (!fs.existsSync(gen) || fs.readFileSync(gen, "utf8") !== body) fs.writeFileSync(gen, body);
  for (const s of slugs) {
    const out = path.join(ROOT, "public", "v", s);
    for (const sub of ["plates", "assets"]) {
      const src = path.join(VIDEOS, s, sub);
      if (!fs.existsSync(src)) continue;
      for (const f of fs.readdirSync(src)) {
        if (!SERVED.has(path.extname(f).toLowerCase())) continue;
        const a = path.join(src, f), b = path.join(out, sub, f);
        if (fs.existsSync(b) && fs.statSync(b).mtimeMs >= fs.statSync(a).mtimeMs) continue;
        fs.mkdirSync(path.dirname(b), { recursive: true });
        fs.copyFileSync(a, b);
      }
    }
  }
  return slugs;
}

/** Bundles the Remotion project once (after sync). */
/**
 * Bundles for the tools. With a slug, only that video goes in (a generated entry in src/.gen/), so the bundle is
 * small, fast, and never broken by another video. tools/look.mjs bundles once and hands the result to the tools
 * it runs through TOON_SERVE_URL, so they skip bundling altogether.
 */
export async function bundleIt(slug) {
  if (slug && process.env.TOON_SERVE_URL && process.env.TOON_SERVE_SLUG === slug) return process.env.TOON_SERVE_URL;
  useTmp();
  sync();
  const { bundle } = await import("@remotion/bundler");
  let entryPoint = path.join(ROOT, "src", "entry.tsx");
  if (slug) {
    const gen = path.join(ROOT, "src", ".gen");
    fs.mkdirSync(gen, { recursive: true });
    entryPoint = path.join(gen, `${slug}.tsx`);
    const body = `// Written by tools/lib.mjs bundleIt: do not edit.\nimport React from "react";\nimport { registerRoot } from "remotion";\nimport { Compositions } from "../Root";\nimport { video } from "../../videos/${slug}/Video";\nregisterRoot(() => <Compositions videos={[video]} />);\n`;
    if (!fs.existsSync(entryPoint) || fs.readFileSync(entryPoint, "utf8") !== body) fs.writeFileSync(entryPoint, body);
  }
  return bundle({ entryPoint, publicDir: path.join(ROOT, "public") });
}

/** Parses "--key value" and "--flag" arguments after the positional ones. */
export function args(argv = process.argv.slice(2)) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) opt[k] = argv[++i]; else opt[k] = true;
    } else pos.push(argv[i]);
  }
  return { pos, opt };
}

/** --from / --to in seconds as a Remotion frameRange (null when neither is given): look at only what changed. */
export function rangeOf(opt, comp, align = 1) {
  if (opt.from === undefined && opt.to === undefined) return null;
  const a = Math.floor(Number(opt.from ?? 0) * comp.fps / align) * align;
  const b = Math.min(comp.durationInFrames - 1, Math.ceil(Number(opt.to ?? 1e9) * comp.fps) - 1);
  return [Math.max(0, a), b];
}
