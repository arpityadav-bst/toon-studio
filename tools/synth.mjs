// Code-synthesized sound: effects and a music bed as Float32 mono at 48 kHz. Seeded, so every run is identical.
export const SR = 48000;

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

/** One-pole low-pass over a buffer, cutoff in Hz (can be a function of time). */
function lowpass(x, cut) {
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    const c = typeof cut === "function" ? cut(i / SR) : cut;
    const a = 1 - Math.exp((-2 * Math.PI * c) / SR);
    y += a * (x[i] - y);
    x[i] = y;
  }
  return x;
}
const noise = (n, seed) => { const r = rng(seed); return Float32Array.from({ length: n }, () => r() * 2 - 1); };

export function effect(kind, { dur = 0, pitch = 1, to = pitch, seed = 7 } = {}) {
  const make = (sec, f) => { const n = Math.round(sec * SR); const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = f(i / SR, i / n); return b; };
  switch (kind) {
    case "pop": { // a rounded blip with a quick pitch drop
      let ph = 0;
      return make(0.13, (t) => { const f = 620 * pitch * (1 + 1.2 * Math.exp(-t / 0.012)); ph += (2 * Math.PI * f) / SR; return Math.sin(ph) * env(t, 0.002, 0.035) * 0.9; });
    }
    case "click": {
      const n = noise(Math.round(0.03 * SR), seed);
      return lowpass(n.map((v, i) => v * env(i / SR, 0.0005, 0.004)), 3800 * pitch);
    }
    case "ding": {
      return make(0.9, (t) => (Math.sin(2 * Math.PI * 1320 * pitch * t) + 0.4 * Math.sin(2 * Math.PI * 2640 * pitch * t) + 0.2 * Math.sin(2 * Math.PI * 3960 * pitch * t)) * env(t, 0.003, 0.22) * 0.35);
    }
    case "thud": {
      let ph = 0;
      const b = make(0.25, (t) => { ph += (2 * Math.PI * (90 + 60 * Math.exp(-t / 0.03))) / SR; return Math.sin(ph) * env(t, 0.002, 0.06); });
      const n = lowpass(noise(b.length, seed).map((v, i) => v * env(i / SR, 0.001, 0.015) * 0.4), 900);
      return b.map((v, i) => v + n[i]);
    }
    case "whoosh":
    case "swish": {
      // a soft air movement under the voice, never a hiss on top of it (Appy 2026-12-15: cuts were far too loud)
      const sec = dur || (kind === "whoosh" ? 0.45 : 0.3);
      const n = noise(Math.round(sec * SR), seed);
      const shape = (u) => Math.sin(Math.PI * Math.min(1, u)) ** 2;
      lowpass(n, (t) => 250 + 1100 * shape(t / sec) * pitch);
      return n.map((v, i) => v * shape(i / n.length) * (kind === "whoosh" ? 0.6 : 0.5));
    }
    case "wind": {
      const sec = dur || 2;
      const n = lowpass(noise(Math.round(sec * SR), seed), (t) => 500 + 400 * Math.sin(t * 3.1) + 250 * Math.sin(t * 7.3));
      return n.map((v, i) => v * Math.min(1, (i / SR) / 0.3, (sec - i / SR) / 0.5) * 1.8);
    }
    case "hum": { // a motor: a buzzing fundamental with harmonics, gliding from pitch to `to`
      const sec = dur || 1.5;
      let ph = 0;
      return make(sec, (t, u) => {
        const f = 110 * (pitch + (to - pitch) * Math.min(1, u * 1.6));
        ph += (2 * Math.PI * f) / SR;
        const s = Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.25 + Math.sin(ph * 3) * 0.12 + Math.sign(Math.sin(ph * 6)) * 0.04;
        return s * Math.min(1, t / 0.15, (sec - t) / 0.25) * 0.5;
      });
    }
    case "riser": {
      const sec = dur || 1.2;
      let ph = 0;
      const tone = make(sec, (t, u) => { ph += (2 * Math.PI * (220 + 440 * u * u)) / SR; return Math.sin(ph) * u * u * 0.25; });
      const n = lowpass(noise(tone.length, seed), (t) => 400 + 3000 * (t / sec));
      return tone.map((v, i) => v + n[i] * (i / tone.length) ** 2 * 0.5);
    }
    case "sparkle": {
      const r = rng(seed);
      const b = new Float32Array(Math.round(1.2 * SR));
      for (let k = 0; k < 9; k++) {
        const at = Math.round(k * 0.07 * SR), f = 1800 + r() * 2400;
        for (let i = 0; i < 0.4 * SR && at + i < b.length; i++) b[at + i] += Math.sin((2 * Math.PI * f * i) / SR) * env(i / SR, 0.002, 0.08) * 0.18;
      }
      return b;
    }
  }
  throw new Error(`unknown sound "${kind}"`);
}

const NOTE = (m) => 440 * 2 ** ((m - 69) / 12);
const LOOPS = {
  bright: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], // C G Am F
  curious: [[62, 65, 69], [60, 64, 67], [58, 62, 65], [60, 64, 67]], // Dm C Bb C
  calm: [[60, 64, 67], [65, 69, 72], [57, 60, 64], [67, 71, 74]], // C F Am G
};

/** A plucked string (Karplus-Strong), soft and warm. */
function pluck(f, sec, seed, bright = 0.5) {
  const n = Math.round(sec * SR), p = Math.max(2, Math.round(SR / f));
  const buf = lowpass(noise(p, seed), 1200 + bright * 3000);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = buf[i % p], b = buf[(i + 1) % p];
    out[i] = a;
    buf[i % p] = (a + b) * 0.5 * 0.996;
  }
  return out;
}

/** The music bed for `sec` seconds: arpeggiated plucks, a soft bass and a light shaker. */
export function music(sec, { mood = "bright", bpm = 104, gain = 1 } = {}) {
  const out = new Float32Array(Math.round(sec * SR));
  if (mood === "off") return out;
  const loop = LOOPS[mood] ?? LOOPS.bright;
  const beat = 60 / bpm, eighth = beat / 2;
  const add = (buf, at, g) => { const s = Math.round(at * SR); for (let i = 0; i < buf.length && s + i < out.length; i++) out[s + i] += buf[i] * g; };
  const pattern = [0, 1, 2, 1, 0, 2, 1, 2];
  let k = 0;
  for (let t = 0; t < sec; t += eighth, k++) {
    const bar = Math.floor(k / 8) % loop.length, chord = loop[bar];
    add(pluck(NOTE(chord[pattern[k % 8]] + 12), 0.9, 100 + k, 0.55), t, 0.32);
    if (k % 8 === 0) add(pluck(NOTE(chord[0] - 12), 1.8, 900 + k, 0.2), t, 0.5);
    if (k % 2 === 1) add(lowpass(noise(Math.round(0.05 * SR), 500 + k).map((v, i) => v * env(i / SR, 0.002, 0.012)), 7000), t, 0.05);
  }
  const fade = (t) => Math.min(1, t / 1.2, (sec - t) / 1.8);
  for (let i = 0; i < out.length; i++) out[i] *= fade(i / SR) * gain;
  return out;
}

export function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.max(-1, Math.min(1, samples[i])) * 32767 | 0, i * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
