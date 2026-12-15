import * as THREE from "three";

/**
 * Painted Canvas2D textures (wood grain with nail dots, grass strokes, pavers, clapboard siding).
 * Seeded random, so every render paints exactly the same pixels.
 */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const make = (w: number, h: number, paint: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number, repeat?: [number, number]) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  paint(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};

const cache = new Map<string, THREE.Texture>();
const once = (key: string, f: () => THREE.Texture) => {
  let t = cache.get(key);
  if (!t) {
    t = f();
    cache.set(key, t);
  }
  return t;
};

/** A long plank: warm base, wavy grain streaks, darker edges, nail dots near both ends. The grain runs along the
 *  texture's u, which a box maps to its x axis: build every board with its length along x (box(length, t, w)) and
 *  rotate the Part to stand it up, or the grain runs across the board and reads as a zigzag. */
export const woodTex = (base: string, seed: number, nails = true) =>
  once(`wood${base}${seed}${nails}`, () =>
    make(1536, 160, (g, r) => {
      g.scale(1.5, 160 / 96); // painted at 1024 x 96, stored sharper so close-ups stay crisp
      g.fillStyle = base;
      g.fillRect(0, 0, 1024, 96);
      for (let k = 0; k < 16; k++) {
        const y0 = r() * 96;
        g.strokeStyle = `rgba(90,45,15,${0.07 + r() * 0.11})`;
        g.lineWidth = 1 + r() * 2.2;
        const freq = 1 / (90 + r() * 120), amp = 1.5 + r() * 3, ph = r() * 6.3; // one smooth wave per streak, never a zigzag
        g.beginPath();
        for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.7 + k) * amp * 0.25);
        g.stroke();
      }
      g.fillStyle = "rgba(255,230,190,0.12)";
      g.fillRect(0, 6, 1024, 10);
      g.fillStyle = "rgba(70,35,12,0.35)";
      g.fillRect(0, 0, 1024, 4);
      g.fillRect(0, 92, 1024, 4);
      if (nails) {
        g.fillStyle = "#3a2618";
        for (const x of [40, 984]) for (const y of [30, 66]) {
          g.beginPath();
          g.arc(x, y, 3.2, 0, Math.PI * 2);
          g.fill();
        }
      }
    }, seed),
  );

/** End grain: the cut end of a board, growth-ring arcs around a centre below the board, darker than the face. */
export const endGrainTex = (base: string, seed: number) =>
  once(`end${base}${seed}`, () =>
    make(256, 256, (g, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      const cx = 128 + (r() - 0.5) * 160, cy = 420 + r() * 120;
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = `rgba(80,38,12,${0.18 + r() * 0.2})`;
        g.lineWidth = 2 + r() * 3;
        g.beginPath();
        g.arc(cx, cy, 200 + k * 12 + r() * 4, 0, Math.PI * 2);
        g.stroke();
      }
    }, seed),
  );

/** Lawn: base green with many short darker and lighter blade strokes. */
export const grassTex = (base = "#8fb066") =>
  once("grass" + base, () =>
    make(512, 512, (g, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 1800; k++) {
        const x = r() * 512, y = r() * 512, len = 5 + r() * 9;
        g.strokeStyle = r() < 0.6 ? `rgba(58,110,40,${0.25 + r() * 0.3})` : `rgba(190,225,130,${0.2 + r() * 0.25})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 3, y - len);
        g.stroke();
      }
    }, 7, [24, 24]),
  );

/** Stone pavers: grey-beige slabs with thin dark joints and a little tint per slab. */
export const paverTex = () =>
  once("pavers", () =>
    make(512, 512, (g, r) => {
      g.fillStyle = "#6f6a63";
      g.fillRect(0, 0, 512, 512);
      const s = 128;
      for (let row = 0; row < 4; row++)
        for (let col = -1; col < 4; col++) {
          const x = col * s + (row % 2) * (s / 2), y = row * s;
          const v = 170 + Math.floor(r() * 30);
          g.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
          g.fillRect(x + 4, y + 4, s - 8, s - 8);
        }
    }, 11, [3, 3]),
  );

/** Clapboard siding: horizontal boards with a shadow line under each. */
export const sidingTex = () =>
  once("siding", () =>
    make(256, 256, (g) => {
      g.fillStyle = "#e3d6b8";
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = "rgba(120,100,70,0.45)";
        g.fillRect(0, y + 28, 256, 4);
        g.fillStyle = "rgba(255,255,240,0.35)";
        g.fillRect(0, y, 256, 3);
      }
    }, 3, [6, 3]),
  );

/** Glazed wall tiles with soft grout lines (kitchen backsplash, bathroom). */
export const tileTex = (base = "#f3ead8", grout = "#cdbfa6") =>
  once(`tile${base}${grout}`, () =>
    make(256, 256, (g, r) => {
      g.fillStyle = grout;
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          g.fillStyle = base;
          g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
          g.fillStyle = `rgba(255,255,255,${0.18 + r() * 0.12})`;
          g.fillRect(x * 64 + 8, y * 64 + 7, 22, 6);
        }
    }, 13, [8, 3]),
  );
