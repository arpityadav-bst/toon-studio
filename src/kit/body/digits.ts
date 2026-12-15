import * as THREE from "three";

/**
 * Paw, foot and hand kinematics, pure math (no React), so the renderer and the joint checker share it.
 *
 * The paw frame: the wrist (or ankle) at the origin, the palm reaching forward along +Z, the palm's working
 * side (pads, the side that grips) facing -Y, the back of the paw +Y. A standing animal's paw is level in this
 * frame; a hand hanging from an arm is the same frame turned by its arm.
 *
 * A digit is a chain of tapered capsules rooted inside the palm. Its base points along +Z, turned by yaw
 * (about Y, + toward +X), pitch (about X, + toward -Y, the palm side) and roll (about its own axis, which tilts
 * the plane it curls in: the thumb's roll makes it close across the palm). Curl folds every joint toward the
 * palm side by fold[i] radians at curl 1; splay (extra yaw) fades as the digit closes, so closing digits come
 * into parallel planes and never meet a neighbour.
 */
export type V3 = [number, number, number];

export type DigitSpec = {
  at: V3; // the root joint, inside the palm
  yaw: number;
  pitch?: number;
  roll?: number;
  lens: number[];
  radii: number[]; // one more than lens
  fold: number[]; // radians per joint at full curl
  splay?: number; // extra yaw when open
  close?: { yaw?: number; pitch?: number }; // how the root itself moves at full curl (a thumb opposing)
  tip?: "claw" | "nail" | "none"; // overrides the paw look's tips for this digit (a panda's false thumb: none)
};

export type PawSpec = {
  palm: V3; // width (x), thickness (y), length (z)
  back: number; // how far the heel of the palm reaches behind the wrist (m)
  drop: number; // the palm's centre below the wrist (m)
  digits: DigitSpec[];
  thumb?: DigitSpec;
};

export type Seg = { pos: V3; quat: [number, number, number, number]; len: number; r0: number; r1: number; a: THREE.Vector3; b: THREE.Vector3 };

/** The palm box: centre and half sizes, in the paw frame. */
export const palmBox = (p: PawSpec) => ({
  c: new THREE.Vector3(0, -p.drop, p.palm[2] / 2 - p.back),
  h: new THREE.Vector3(p.palm[0] / 2, p.palm[1] / 2, p.palm[2] / 2),
});

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

/** Every capsule of one digit at this curl (0 open .. 1 closed), in the paw frame. */
export const digitSegs = (d: DigitSpec, curl: number): Seg[] => {
  const c = Math.min(1, Math.max(0, curl));
  const yaw = d.yaw + (d.splay ?? 0) * (1 - c) + (d.close?.yaw ?? 0) * c;
  const pitch = (d.pitch ?? 0) + (d.close?.pitch ?? 0) * c;
  // Base: -Y (the capsule's axis) turned to +Z, then pitch, then yaw; roll about the digit's own axis.
  const q = new THREE.Quaternion().setFromAxisAngle(Y, yaw)
    .multiply(new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2 + pitch))
    .multiply(new THREE.Quaternion().setFromAxisAngle(Y, d.roll ?? 0));
  const pos = new THREE.Vector3(...d.at);
  const out: Seg[] = [];
  d.lens.forEach((len, i) => {
    q.multiply(new THREE.Quaternion().setFromAxisAngle(X, (d.fold[i] ?? 0) * c));
    const dir = new THREE.Vector3(0, -1, 0).applyQuaternion(q);
    const b = pos.clone().addScaledVector(dir, len);
    out.push({ pos: pos.toArray() as V3, quat: q.toArray() as [number, number, number, number], len, r0: d.radii[i], r1: d.radii[i + 1], a: pos.clone(), b });
    pos.copy(b);
  });
  return out;
};

/** All digits (thumb last) at the given curls: one number for all, or one per digit (thumb last). */
export const pawSegs = (p: PawSpec, curl: number | number[]) => {
  const all = p.thumb ? [...p.digits, p.thumb] : p.digits;
  return all.map((d, i) => digitSegs(d, Array.isArray(curl) ? curl[Math.min(i, curl.length - 1)] : curl));
};

/** Signed distance from a point to the rounded palm (a rounded box with corner radius r). */
export const palmDist = (p: PawSpec, v: THREE.Vector3, round: number) => {
  const { c, h } = palmBox(p);
  const r = Math.min(h.x, h.y, h.z) * 2 * round;
  const q = v.clone().sub(c);
  const d = new THREE.Vector3(Math.abs(q.x) - h.x + r, Math.abs(q.y) - h.y + r, Math.abs(q.z) - h.z + r);
  const outside = new THREE.Vector3(Math.max(d.x, 0), Math.max(d.y, 0), Math.max(d.z, 0)).length();
  return outside + Math.min(Math.max(d.x, d.y, d.z), 0) - r;
};

/**
 * The joint check: the worst overlap (m, positive = parts pass through each other) between digits, and between
 * each digit and the palm, past the first segment's root, which grows out of the palm by design.
 */
export const pawClash = (p: PawSpec, curl: number | number[], round = 0.45) => {
  const segs = pawSegs(p, curl);
  const samples = (s: Seg, from = 0) => Array.from({ length: 9 }, (_, k) => {
    const t = from + (1 - from) * (k / 8);
    return { v: s.a.clone().lerp(s.b, t), r: s.r0 + (s.r1 - s.r0) * t };
  });
  let worst = -Infinity, where = "";
  segs.forEach((di, i) => di.forEach((s, k) => {
    // A digit's first segment grows out of the palm, so only its outer quarter is held to the palm surface.
    const from = k === 0 ? 0.75 : 0;
    for (const { v, r } of samples(s, from)) {
      const o = r - palmDist(p, v, round);
      if (o > worst) { worst = o; where = `digit ${i} seg ${k} vs palm`; }
    }
    segs.forEach((dj, j) => {
      if (j <= i) return;
      dj.forEach((s2, k2) => {
        for (const A of samples(s)) for (const B of samples(s2)) {
          const o = A.r + B.r - A.v.distanceTo(B.v);
          if (o > worst) { worst = o; where = `digit ${i} seg ${k} vs digit ${j} seg ${k2}`; }
        }
      });
    });
  }));
  return { worst, where };
};
