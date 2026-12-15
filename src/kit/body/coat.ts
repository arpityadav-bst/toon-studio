import * as THREE from "three";
import { col } from "../style";

/**
 * Painted coats for blob() parts: colour masks (panda eye patches, a pale belly, tabby stripes, cheek blush)
 * painted into the texture, never stacked boxes. Marks are defined on the unit sphere in the part's own frame
 * (+Z front, +Y up), so they keep their shape on any egg or ellipsoid. Each hard mark gets a thin darker edge,
 * like the painted wood (LOOK.md: painted textures carry their own lines). Cached by content.
 *
 * Mark kinds:
 * - spot: { at: [lon, lat], size: [w, h] (deg), rot (deg) }: an ellipse; soft: true fades its edge (blush)
 * - band: { axis: [x, y, z], from, to }: everything whose direction . axis lies in [from, to] (a belly is
 *   axis [0, -1, 0] from 0.35 to 1; a shoulder band on a level body is axis [0, 0, 1] from 0.1 to 0.45)
 * - stripes: { axis, count, width (0..1), wobble, limit?: { axis, min } }: stripes across the axis (tabby, tiger)
 */
export type Mark =
  | { kind: "spot"; color: string; at: [number, number]; size: [number, number]; rot?: number; soft?: boolean }
  | { kind: "band"; color: string; axis: [number, number, number]; from: number; to: number }
  | { kind: "stripes"; color: string; axis: [number, number, number]; count: number; width: number; wobble?: number; limit?: { axis: [number, number, number]; min: number } };

const W = 512, H = 256;
const cache = new Map<string, THREE.Texture>();

const rgb = (c: string) => {
  const v = new THREE.Color(col(c)).convertLinearToSRGB();
  return [v.r * 255, v.g * 255, v.b * 255];
};

/** How much of mark m covers direction d (0..1). */
const cover = (m: Mark, d: THREE.Vector3): number => {
  if (m.kind === "band") {
    const k = d.x * m.axis[0] + d.y * m.axis[1] + d.z * m.axis[2];
    return k >= m.from && k <= m.to ? 1 : 0;
  }
  if (m.kind === "stripes") {
    if (m.limit) {
      const l = d.x * m.limit.axis[0] + d.y * m.limit.axis[1] + d.z * m.limit.axis[2];
      if (l < m.limit.min) return 0;
    }
    const a = new THREE.Vector3(...m.axis).normalize();
    const k = d.dot(a);
    const side = Math.atan2(d.x, d.y + 1e-6);
    const t = ((k + 1) / 2) * m.count + (m.wobble ?? 0) * Math.sin(side * 3);
    const f = t - Math.floor(t);
    return f < m.width ? 1 : 0;
  }
  const lo = THREE.MathUtils.degToRad(m.at[0]), la = THREE.MathUtils.degToRad(m.at[1]);
  const c = new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  const cd = d.dot(c);
  if (cd <= 0.05) return 0;
  const e1 = new THREE.Vector3(0, 1, 0).cross(c);
  if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
  e1.normalize();
  const e2 = new THREE.Vector3().crossVectors(c, e1);
  let a = Math.atan2(d.dot(e1), cd), b = Math.atan2(d.dot(e2), cd);
  const r = THREE.MathUtils.degToRad(m.rot ?? 0);
  [a, b] = [a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r)];
  const q = (a / THREE.MathUtils.degToRad(m.size[0] / 2)) ** 2 + (b / THREE.MathUtils.degToRad(m.size[1] / 2)) ** 2;
  if (m.soft) return Math.max(0, Math.min(1, (1 - q) * 1.6)) * 0.85;
  return q < 1 ? 1 : 0;
};

/** The painted coat texture for a base colour and a list of marks (later marks paint over earlier ones). */
export const coat = (base: string, marks: Mark[] = []) => {
  const key = base + JSON.stringify(marks);
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const img = g.createImageData(W, H);
  const owner = new Int16Array(W * H).fill(-1);
  const b = rgb(base);
  const cols = marks.map((m) => rgb(m.color));
  // Marks of one colour merge with no line between them, and a mark in the base colour merges with the base.
  const tone = marks.map((m) => (m.color === base ? -1 : marks.findIndex((n) => n.color === m.color)));
  const d = new THREE.Vector3();
  for (let j = 0; j < H; j++) {
    const th = (Math.PI * (j + 0.5)) / H;
    for (let i = 0; i < W; i++) {
      const ph = -Math.PI / 2 + (2 * Math.PI * (i + 0.5)) / W;
      d.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
      let px = [b[0], b[1], b[2]];
      marks.forEach((m, k) => {
        const a = cover(m, d);
        if (a <= 0) return;
        px = px.map((v, n) => v + (cols[k][n] - v) * a);
        if (a >= 1 && !(m.kind === "spot" && m.soft)) owner[j * W + i] = tone[k];
      });
      const o = (j * W + i) * 4;
      img.data[o] = px[0]; img.data[o + 1] = px[1]; img.data[o + 2] = px[2]; img.data[o + 3] = 255;
    }
  }
  // A thin darker line where a hard mark meets anything else.
  for (let j = 1; j < H - 1; j++) {
    for (let i = 0; i < W; i++) {
      const k = owner[j * W + i];
      if (k < 0) continue;
      const nb = [owner[j * W + ((i + 1) % W)], owner[j * W + ((i + W - 1) % W)], owner[(j + 1) * W + i], owner[(j - 1) * W + i]];
      if (nb.every((x) => x === k)) continue;
      const o = (j * W + i) * 4;
      for (let n = 0; n < 3; n++) img.data[o + n] *= 0.72;
    }
  }
  g.putImageData(img, 0, 0);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

/** Handy mark makers. */
export const M = {
  belly: (color: string, from = 0.3, axis: [number, number, number] = [0, -1, 0]): Mark => ({ kind: "band", color, axis, from, to: 1 }),
  spot: (color: string, lon: number, lat: number, w: number, h: number, rot = 0): Mark => ({ kind: "spot", color, at: [lon, lat], size: [w, h], rot }),
  blush: (color: string, lon: number, lat: number, size = 26): Mark => ({ kind: "spot", color, at: [lon, lat], size: [size, size * 0.7], soft: true }),
  tabby: (color: string, count = 7, axis: [number, number, number] = [0, 0, 1], min = -0.25): Mark =>
    ({ kind: "stripes", color, axis, count, width: 0.28, wobble: 0.35, limit: { axis: [0, 1, 0], min } }),
};
