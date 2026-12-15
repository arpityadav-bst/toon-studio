// Free 3D models from Sketchfab and Poly Pizza, for a part that is hard to build in code (SKILL.md, "When a part is
// too hard to model in code").
//   node tools/assets.mjs <slug> search "<query>" [--faces 40000]
//     Lists downloadable CC0 and CC-BY models, numbered, and writes their thumbnails as one contact sheet to
//     videos/<slug>/cache/assets/sheet.jpg (left to right, top to bottom = the list order). Look at the sheet.
//     Sketchfab search needs no account. Poly Pizza (low poly, a close fit to the house look) is searched too when
//     POLYPIZZA_KEY is set (free key at https://poly.pizza/settings/api).
//   node tools/assets.mjs <slug> get <number from the last search> <name>
//     Downloads it, shrinks it into videos/<slug>/assets/<name>.glb, and writes its credit to assets/SOURCES.md.
//     Sketchfab downloads need SKETCHFAB_TOKEN (free account, token at https://sketchfab.com/settings/password).
// Keys go in ~/.toon-studio/.env. Only CC0 and CC-BY are taken: no NC, ND or SA licences.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { args, videoDir, sync } from "./lib.mjs";
import { readKey } from "../providers/contract.mjs";

const { pos, opt } = args();
const [slug, cmd, a1, a2] = pos;
const usage = () => {
  console.error('usage: node tools/assets.mjs <slug> search "<query>" [--faces 40000]\n       node tools/assets.mjs <slug> get <number> <name, lowercase-with-dashes>');
  process.exit(2);
};
if (!slug || !["search", "get"].includes(cmd) || !a1) usage();
const dir = videoDir(slug);
const work = path.join(dir, "cache", "assets");
fs.mkdirSync(work, { recursive: true });
const listFile = path.join(work, "search.json");
const win = process.platform === "win32";

async function json(url, headers = {}) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}${res.status === 401 ? " (check the key or token)" : ""}`);
  return res.json();
}
async function save(url, dest, headers = {}) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`download failed (${res.status}) from ${new URL(url).host}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return dest;
}
const ok = (lic) => /^(cc0|cc[- ]?by(?![- ]?(nc|nd|sa))|cc attribution$|cc attribution 4\.0$|public domain)/i.test(lic.trim());

async function sketchfab(q, faces) {
  const out = [];
  for (const license of ["cc0", "by"]) {
    const u = `https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=12&license=${license}&max_face_count=${faces}&q=${encodeURIComponent(q)}`;
    for (const m of (await json(u)).results ?? []) {
      const imgs = (m.thumbnails?.images ?? []).filter((i) => i.width >= 200).sort((x, y) => x.width - y.width);
      out.push({
        source: "sketchfab", id: m.uid, title: m.name, author: m.user?.displayName || m.user?.username || "unknown",
        licence: m.license?.label ?? license, faces: m.faceCount, animated: m.animationCount > 0,
        mb: m.archives?.glb?.size ? +(m.archives.glb.size / 1e6).toFixed(1) : null,
        thumb: imgs[0]?.url ?? null, page: m.viewerUrl,
      });
    }
  }
  return out;
}

async function polypizza(q, faces, key) {
  const r = await json(`https://api.poly.pizza/v1.1/search/${encodeURIComponent(q)}?Limit=16`, { "x-auth-token": key });
  return (r.results ?? []).filter((m) => (m["Tri Count"] ?? 0) <= faces).map((m) => ({
    source: "polypizza", id: m.ID, title: m.Title, author: m.Creator?.Username ?? "unknown", licence: m.Licence ?? "",
    faces: m["Tri Count"], animated: Boolean(m.Animated), mb: null, thumb: m.Thumbnail, page: `https://poly.pizza/m/${m.ID}`,
    download: m.Download, attribution: m.Attribution,
  }));
}

function sheet(list) {
  const thumbs = path.join(work, "thumbs");
  fs.rmSync(thumbs, { recursive: true, force: true });
  fs.mkdirSync(thumbs, { recursive: true });
  return Promise.all(list.map(async (m, i) => {
    if (!m.thumb) return;
    const raw = path.join(thumbs, `raw${i}`);
    try { await save(m.thumb, raw); } catch { return; }
    spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-vf", "scale=320:240:force_original_aspect_ratio=decrease,pad=320:240:(ow-iw)/2:(oh-ih)/2:white", path.join(thumbs, `t${String(i).padStart(2, "0")}.jpg`)]);
    fs.rmSync(raw, { force: true });
  })).then(() => {
    // A missing thumbnail becomes a grey tile, so the sheet order always matches the list.
    list.forEach((_, i) => {
      const t = path.join(thumbs, `t${String(i).padStart(2, "0")}.jpg`);
      if (!fs.existsSync(t)) spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=gray:s=320x240", "-frames:v", "1", t]);
    });
    const cols = 4, rows = Math.ceil(list.length / cols);
    const dest = path.join(work, "sheet.jpg");
    spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "1", "-i", path.join(thumbs, "t%02d.jpg"), "-vf", `tile=${cols}x${rows}:padding=6:color=white`, "-frames:v", "1", dest]);
    return fs.existsSync(dest) ? dest : null;
  });
}

async function search(q) {
  const faces = Number(opt.faces ?? 40000);
  const list = [];
  try { list.push(...await sketchfab(q, faces)); } catch (e) { console.log(`sketchfab: ${e.message}`); }
  const pk = readKey("POLYPIZZA_KEY");
  if (pk) { try { list.unshift(...await polypizza(q, faces, pk)); } catch (e) { console.log(`polypizza: ${e.message}`); } }
  else console.log("polypizza: skipped (no POLYPIZZA_KEY; a free key at https://poly.pizza/settings/api adds low-poly results)");
  const keep = list.filter((m) => ok(m.licence)).slice(0, 24);
  fs.writeFileSync(listFile, JSON.stringify({ query: q, results: keep }, null, 2));
  if (!keep.length) { console.log(`no CC0 or CC-BY model for "${q}" under ${faces} faces: try other words, or build it in code`); return; }
  keep.forEach((m, i) => console.log(`${String(i + 1).padStart(2)}. [${m.source}] ${m.title} by ${m.author} | ${m.licence} | ${m.faces ?? "?"} faces${m.mb ? ` | ${m.mb} MB` : ""}${m.animated ? " | animated" : ""}\n    ${m.page}`));
  const s = await sheet(keep);
  console.log(s ? `contact sheet: ${path.relative(process.cwd(), s)} (4 across, in list order)` : "contact sheet: ffmpeg failed, open the page links instead");
}

function shrink(src, dest, faces) {
  const npx = win ? "npx.cmd" : "npx";
  const simplify = faces && faces > 20000 ? ["--simplify-ratio", "0.5"] : ["--simplify", "false"];
  const r = spawnSync(npx, ["--yes", "@gltf-transform/cli@4.5.1", "optimize", src, dest, "--compress", "quantize", "--texture-size", "1024", ...simplify], { stdio: "inherit", shell: win });
  if (r.status) throw new Error("gltf-transform could not convert the model");
}

function unzip(zip, to) {
  fs.mkdirSync(to, { recursive: true });
  const r = spawnSync("tar", ["-xf", zip, "-C", to]);
  if (r.status) { const u = spawnSync("unzip", ["-o", "-q", zip, "-d", to]); if (u.status) throw new Error("could not unzip the model (needs tar or unzip)"); }
  const find = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { const x = find(p); if (x) return x; } else if (/\.(gltf|glb)$/i.test(f.name)) return p; } return null; };
  const g = find(to);
  if (!g) throw new Error("no .gltf or .glb inside the download");
  return g;
}

async function get(n, name) {
  if (!name || !/^[a-z0-9-]+$/.test(name)) usage();
  if (!fs.existsSync(listFile)) throw new Error(`run a search first: node tools/assets.mjs ${slug} search "<query>"`);
  const m = JSON.parse(fs.readFileSync(listFile, "utf8")).results[Number(n) - 1];
  if (!m) throw new Error(`no result ${n} in the last search`);
  if (!ok(m.licence)) throw new Error(`licence "${m.licence}" is not CC0 or CC-BY`);
  const tmp = path.join(work, "get", name);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  let src;
  if (m.source === "polypizza") {
    const key = readKey("POLYPIZZA_KEY");
    if (!key) throw new Error("POLYPIZZA_KEY missing from ~/.toon-studio/.env");
    src = await save(m.download, path.join(tmp, "model.glb"), { "x-auth-token": key });
  } else {
    const tok = readKey("SKETCHFAB_TOKEN");
    if (!tok) throw new Error("SKETCHFAB_TOKEN missing: make a free Sketchfab account, copy the API token from https://sketchfab.com/settings/password into ~/.toon-studio/.env as SKETCHFAB_TOKEN=...");
    const d = await json(`https://api.sketchfab.com/v3/models/${m.id}/download`, { Authorization: `Token ${tok}` });
    if (d.glb?.url) src = await save(d.glb.url, path.join(tmp, "model.glb"));
    else if (d.gltf?.url) src = unzip(await save(d.gltf.url, path.join(tmp, "model.zip")), path.join(tmp, "x"));
    else throw new Error("Sketchfab offered no glTF download for this model");
  }
  const out = path.join(dir, "assets");
  fs.mkdirSync(out, { recursive: true });
  const dest = path.join(out, `${name}.glb`);
  shrink(src, dest, m.faces);
  const mb = fs.statSync(dest).size / 1e6;
  const free = /cc0|public domain/i.test(m.licence);
  const credit = m.attribution ?? `"${m.title}" by ${m.author} (${m.page}), licensed ${m.licence}`;
  const sources = path.join(out, "SOURCES.md");
  if (!fs.existsSync(sources)) fs.writeFileSync(sources, "# Outside models in this video\n\n");
  fs.appendFileSync(sources, `- ${name}.glb: "${m.title}" by ${m.author}, ${m.page}, ${m.licence}, downloaded ${new Date().toISOString().slice(0, 10)}.${free ? "" : ` Credit line: ${credit}`}\n`);
  fs.rmSync(tmp, { recursive: true, force: true });
  sync();
  console.log(`wrote videos/${slug}/assets/${name}.glb (${mb.toFixed(1)} MB)${mb > 5 ? ": over 5 MB, the checker fails it; pick a lighter model" : ""}`);
  console.log(`use: <Model file="v/${slug}/assets/${name}.glb" height={0.4} id="${name}" />`);
  console.log(free ? "licence: CC0, no credit needed (still listed in SOURCES.md)" : `licence: ${m.licence}. Put this credit in the video description: ${credit}`);
}

try {
  if (cmd === "search") await search(a1);
  else await get(a1, a2);
} catch (e) {
  console.error(`assets: ${e.message}`);
  process.exit(1);
}
