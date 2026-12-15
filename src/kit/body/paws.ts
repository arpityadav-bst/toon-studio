import type { DigitSpec, PawSpec } from "./digits";

/**
 * Ready paw, foot and hand specs (pure data for <Paw>), all sized by one number. Every one passes the joint
 * check (digits.ts pawClash) from open to fully curled: no digit passes through the palm or a neighbour.
 */

/** An animal paw or foot: s is the palm width (m). toes 4 (cat, dog, rabbit) or 5 (bear, panda); long toes
 *  can close round a stalk (a panda). At curl 0 the toes lie flat, their bottoms level with the sole. */
export const animalPaw = (s: number, o: { toes?: 4 | 5; long?: boolean; length?: number; thick?: number } = {}): PawSpec => {
  const n = o.toes ?? 4;
  const w = s, h = s * (o.thick ?? 0.48), len = s * (o.length ?? 0.85);
  const back = len * 0.28, front = len - back;
  const gap = (w * 0.94) / n;
  const r = gap * 0.45;
  const digits: DigitSpec[] = Array.from({ length: n }, (_, i) => {
    const x = (i - (n - 1) / 2) * gap;
    const edge = Math.abs(x) / (w / 2); // outer toes sit a little back, like a real paw
    const seg = o.long ? r * 2.1 : r * 1.1;
    return {
      at: [x, -h + r * 1.02, front - r * (0.35 + edge * 0.3)], // toe bottoms flush with the sole
      yaw: (x / w) * (o.long ? 0.9 : 0.45), lens: o.long ? [seg, seg * 0.85] : [seg, seg * 0.6], radii: [r, r * 0.96, r * 0.86],
      fold: o.long ? [1.35, 1.35] : [0.75, 0.9], splay: (x / w) * (o.long ? 0.35 : 0.12), pitch: 0,
    };
  });
  // The palm's centre sits half its thickness below the wrist, so the palm top meets the wrist ball.
  return { palm: [w, h, len], back, drop: h / 2, digits };
};

/** A person's hand, chunky toy proportions: palm width s (about 0.085 m life size). right: the thumb on +X
 *  (a right hand seen with its palm down and fingers pointing away). Fingers f1 index .. f4 little, then thumb. */
export const humanHand = (s = 0.085, right = true): PawSpec => {
  const k = s / 0.085, side = right ? 1 : -1;
  const w = s, h = 0.03 * k, len = 0.088 * k, back = 0.008 * k, front = len - back;
  const r = [0.0104, 0.0106, 0.0101, 0.0092].map((v) => v * k);
  const L = [[0.04, 0.025, 0.019], [0.044, 0.028, 0.02], [0.041, 0.026, 0.019], [0.032, 0.02, 0.016]].map((a) => a.map((v) => v * k));
  const xs = [1.5, 0.5, -0.5, -1.5].map((i) => side * i * 0.0215 * k);
  const zs = [-0.001, 0, -0.002, -0.005].map((v) => front - 0.0105 * k + v * k);
  const digits: DigitSpec[] = xs.map((x, i) => ({
    at: [x, 0, zs[i]], yaw: 0, pitch: 0.04, lens: L[i], radii: [r[i], r[i] * 0.95, r[i] * 0.9, r[i] * 0.84],
    fold: [1.5, 1.55, i === 3 ? 0.7 : 0.88], splay: side * [0.1, 0.03, -0.04, -0.13][i],
  }));
  // The thumb grows from the heel of the palm on its side and, closing, wraps across the front of the curled
  // index and middle fingers (a cartoon fist). Fitted and checked with pawClash: clear at every curl.
  const thumb: DigitSpec = {
    at: [side * 0.05 * k, -0.016 * k, 0.026 * k], yaw: side * 0.65, pitch: 0.4, roll: side * 1.554,
    lens: [0.0504 * k, 0.0341 * k, 0.0254 * k], radii: [0.0135 * k, 0.0122 * k, 0.011 * k, 0.0098 * k],
    fold: [0.474, 0.722, 1.174], close: { yaw: side * 0.234, pitch: 0.047 },
  };

  return { palm: [w, h, len], back, drop: 0, digits, thumb };
};

/** A bird's foot: three thin toes forward, one back, s the foot's length (m). Curl closes them round a perch. */
export const birdFoot = (s: number): PawSpec => {
  const r = s * 0.075;
  const toe = (yaw: number, len: number): DigitSpec => ({ at: [0, -s * 0.12 + r, 0], yaw, lens: [len * 0.55, len * 0.45], radii: [r * 1.15, r, r * 0.8], fold: [0.9, 1.0] });
  return { palm: [s * 0.22, s * 0.24, s * 0.22], back: s * 0.11, drop: s * 0.12, digits: [toe(-0.55, s * 0.75), toe(0, s * 0.85), toe(0.55, s * 0.75)], thumb: toe(Math.PI, s * 0.5) };
};
