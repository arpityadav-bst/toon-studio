// The voice: node tools/voice.mjs <slug> [--voice am_michael] [--speed 1.05] [--dtype fp32|q8] [--gap 0.32]
// Free and local: Kokoro (Apache-2.0) through HeadTTS (MIT), which returns word timings, so no Whisper pass is
// needed. Writes videos/<slug>/audio/voice.wav and words.json [{w, s, e, line}] in seconds. English only.
// First run downloads the model (about 326 MB fp32, 92 MB q8) into the Hugging Face cache, once.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { args, HOME, ROOT, videoDir } from "./lib.mjs";

const { pos, opt } = args();
const dir = videoDir(pos[0]);
const script = JSON.parse(fs.readFileSync(path.join(dir, "script.json"), "utf8"));
const voice = opt.voice ?? script.voice ?? "am_michael";
const speed = Number(opt.speed ?? script.speed ?? 1.05);
const gap = Number(opt.gap ?? 0.32);
const RATE = 24000;
const PKG = path.join(ROOT, "node_modules", "@met4citizen", "headtts");
const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX-timestamped";
const PORT = 8800 + Math.floor(Math.random() * 80);

async function ensureVoice(name) {
  const vdir = path.join(HOME, "voices");
  const f = path.join(vdir, `${name}.bin`);
  if (fs.existsSync(f)) return vdir;
  fs.mkdirSync(vdir, { recursive: true });
  const r = await fetch(`https://huggingface.co/${MODEL}/resolve/main/voices/${name}.bin`);
  if (!r.ok) throw new Error(`voice "${name}" not found (${r.status}). Voices: af_heart, af_bella, am_michael, am_fenrir, bf_emma, bm_george ...`);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  return vdir;
}

const voicePath = await ensureVoice(voice);
const cfgFile = path.join(HOME, "headtts.json");
fs.writeFileSync(cfgFile, JSON.stringify({
  server: { port: PORT, websocket: false, rest: true, connectionTimeout: 600000, corsOrigin: null },
  tts: {
    threads: 1, transformersModule: "@huggingface/transformers", model: MODEL, dtype: opt.dtype ?? "fp32", device: "cpu",
    styleDim: 256, frameRate: 40, audioSampleRate: RATE, languages: ["en-us"], dictionaryPath: "./dictionaries",
    voicePath: voicePath.replace(/\\/g, "/"), voices: [voice], deltaStart: -10, deltaEnd: 10,
    defaults: { voice, language: "en-us", speed, audioEncoding: "pcm" },
  },
  trace: 0,
}, null, 2));

const server = spawn(process.execPath, ["modules/headtts-node.mjs", "--config", cfgFile], { cwd: PKG, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
const stop = () => { try { server.kill(); } catch {} };
process.on("exit", stop);

async function post(input) {
  for (let k = 0; k < 600; k++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/v1/synthesize`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, voice, language: "en-us", speed, audioEncoding: "pcm" }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      return j;
    } catch (e) {
      if (server.exitCode !== null) throw new Error(`voice server stopped:\n${log}`);
      if (e.cause?.code !== "ECONNREFUSED" && !String(e).includes("fetch failed")) throw e;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error("voice server did not start");
}

const pcm = [];
const words = [];
let t = 0.35; // a short breath before the first word
const silence = (sec) => pcm.push(Buffer.alloc(Math.round(sec * RATE) * 2));
silence(t);
const t0 = Date.now();
for (const [li, line] of script.lines.entries()) {
  const j = await post(line);
  const buf = Buffer.from(j.audio, "base64");
  pcm.push(buf);
  j.words.forEach((w, i) => {
    const s = t + j.wtimes[i] / 1000;
    words.push({ w: w.trim(), s: +s.toFixed(3), e: +(s + j.wdurations[i] / 1000).toFixed(3), line: li });
  });
  t += buf.length / 2 / RATE;
  const pause = gap + (/[.!?]$/.test(line.trim()) ? 0.12 : 0);
  silence(pause);
  t += pause;
  process.stdout.write(`line ${li + 1}/${script.lines.length} `);
}
stop();

const data = Buffer.concat(pcm);
const head = Buffer.alloc(44);
head.write("RIFF", 0); head.writeUInt32LE(36 + data.length, 4); head.write("WAVEfmt ", 8);
head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24);
head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write("data", 36); head.writeUInt32LE(data.length, 40);
const out = path.join(dir, "audio");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "voice.wav"), Buffer.concat([head, data]));
fs.writeFileSync(path.join(out, "words.json"), JSON.stringify(words, null, 1));
fs.writeFileSync(path.join(out, "words.meta.json"), JSON.stringify({ source: "headtts", voice, speed, model: MODEL, dtype: opt.dtype ?? "fp32" }, null, 2));
console.log(`\nvoice: ${words.length} words, ${t.toFixed(1)} s of audio, made in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(0);
