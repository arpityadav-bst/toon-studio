import * as THREE from "three";
import { STYLE } from "./style";
import { around, topDown, type Key, type V3 } from "./camera";

/**
 * Framing and shot lists. The frame is tall (1080 x 1920), and the camera lifts its aim point to 43 % from the top
 * (STYLE.camera.lift) so the subject clears the captions at 66 %. So the aim point is NOT the middle of the picture:
 * at distance d there is 0.30 d of picture above it and 0.39 d below, and only 0.12 d below it before the caption
 * line. A tall subject aimed at its middle is cut off at the top long before the 0.69 d rule says it fills the
 * frame. fit() does the sum: give it the box to show and the angle; it returns where to put the camera and where
 * to aim, with the lift counted. Two bands: FRAME (the whole picture inside small margins; the caption word may
 * sit over the lower part, as in the golden videos) and CLEAR (above the captions: a detail that must not be
 * covered, such as a close-up of a small part). END: below the end card's big word, for the last shot.
 */
export const BANDS = { frame: { top: 0.05, bottom: 0.95, side: 0.04 }, clear: { top: 0.05, bottom: 0.6, side: 0.04 }, end: { top: 0.3, bottom: 0.95, side: 0.04 } };
export const CLEAR = BANDS.clear;
/** What to frame: centre and size in metres. round: the subject is round seen from above (a drone, a fan, a pot,
 *  an animal's body), so its corners are not counted; leave it off for boxy things (a shelf, a tower, a house). */
export type Box = { center: V3; size: V3; round?: boolean };
/** A box from its lowest point (the base it stands on) and its size: box3([0, TABLE_Y, 0], [0.5, 0.15, 0.5]). */
export const box3 = (base: V3, size: V3, round = false): Box => ({ center: [base[0], base[1] + size[1] / 2, base[2]], size, round });

const W = 1080, H = 1920;
type FitOpts = { fill?: number; fov?: number; band?: keyof typeof BANDS };

/**
 * Camera position and aim so the whole box sits inside a band (default "frame"), centred in it, filling `fill` of
 * it (0.9 default: the subject big with a little air; 1 touches the margins). elev and azim in degrees as for
 * shot(). For a drone 0.6 m across (round), fill 1 gives the golden drone's own 1.6 to 1.7 m.
 */
export const fit = (box: Box, elev: number, azim: number, o: FitOpts = {}) => {
  const fill = o.fill ?? 0.9, band = BANDS[o.band ?? "frame"], fov = o.fov ?? STYLE.camera.fov, lift = STYLE.camera.lift ?? 0;
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.001, 1000);
  if (lift) cam.setViewOffset(W, H, 0, H * lift, W, H);
  cam.updateProjectionMatrix();
  const [cx, cy, cz] = box.center, [sx, sy, sz] = box.size;
  const corners = box.round
    ? [-1, 1].flatMap((b) => Array.from({ length: 24 }, (_, k) => new THREE.Vector3(cx + (Math.cos((k / 12) * Math.PI) * sx) / 2, cy + (b * sy) / 2, cz + (Math.sin((k / 12) * Math.PI) * sz) / 2)))
    : [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => new THREE.Vector3(cx + (a * sx) / 2, cy + (b * sy) / 2, cz + (c * sz) / 2))));
  const look = new THREE.Vector3(cx, cy, cz);
  const half = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  let d = Math.max(sx, sy, sz) / (0.36 * fill) + Math.max(sx, sy, sz) / 2;
  const bandW = 1 - 2 * band.side, bandH = band.bottom - band.top, midY = (band.top + band.bottom) / 2;
  const v = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < 40; i++) {
    cam.position.set(...around(look.toArray() as V3, d, elev, azim));
    cam.lookAt(look);
    cam.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false;
    for (const p of corners) {
      v.copy(p).project(cam);
      if (v.z > 1 || v.z < -1) behind = true;
      x0 = Math.min(x0, (v.x + 1) / 2); x1 = Math.max(x1, (v.x + 1) / 2);
      y0 = Math.min(y0, (1 - v.y) / 2); y1 = Math.max(y1, (1 - v.y) / 2);
    }
    if (behind) { d *= 1.4; continue; }
    const k = Math.max((x1 - x0) / bandW, (y1 - y0) / bandH) / fill;
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    look.addScaledVector(right, ((x0 + x1) / 2 - 0.5) * 2 * d * half * (W / H));
    look.addScaledVector(up, -((y0 + y1) / 2 - midY) * 2 * d * half);
    d *= 1 + (k - 1) * 0.8;
  }
  return { pos: around(look.toArray() as V3, d, elev, azim), look: look.toArray() as V3, dist: d };
};

/** A shot-list key that frames a box (see fit). */
export const fitShot = (at: number, box: Box, elev: number, azim: number, o: FitOpts & { fov?: number; cut?: boolean } = {}): Key => {
  const { pos, look } = fit(box, elev, azim, o);
  return { at, pos, look, ...(o.fov ? { fov: o.fov } : {}), ...(o.cut ? { cut: true } : {}) };
};

/**
 * One beat of a shot list: from `at`, frame `box` (or aim at `target` from `dist`) at elev / azim, then drift
 * until the next beat. drift (default): push in 8 % and orbit 8 degrees, slowed to stay under STYLE.camera
 * maxDegPerSec; false holds still. top: a top-down diagram shot (box or target, dist = height). Every beat after
 * the first is a cut unless smooth. A beat longer than maxHold seconds gets a cut to a second angle in its middle
 * (the other side, a little closer) unless long: true (only when the action itself carries the shot).
 */
export type Beat = {
  at: number; box?: Box; target?: V3; dist?: number; elev?: number; azim?: number; fill?: number; band?: keyof typeof BANDS; top?: boolean;
  drift?: { dist?: number; elev?: number; azim?: number } | false; smooth?: boolean; long?: boolean;
};

const keyFor = (b: Beat, at: number, dk = 1, de = 0, da = 0, cut = false): Key => {
  const elev = (b.elev ?? 14) + de, azim = (b.azim ?? 20) + da;
  const o = cut ? { cut: true } : {};
  if (b.top) {
    const t = b.box ? b.box.center : (b.target as V3);
    const h = b.box ? fit(b.box, 86.6, 0, { fill: b.fill, band: b.band }).dist : (b.dist ?? 1);
    return topDown(at, t, h * dk, o);
  }
  if (b.box) {
    const f = fit(b.box, elev, azim, { fill: b.fill, band: b.band });
    return { at, pos: around(f.look, f.dist * dk, elev, azim), look: f.look, ...o };
  }
  return { at, pos: around(b.target as V3, (b.dist ?? 1) * dk, elev, azim), look: b.target as V3, ...o };
};

export const shotList = (beats: Beat[], end: number, o: { fps?: number; maxHold?: number } = {}): Key[] => {
  const fps = o.fps ?? 30, maxHold = (o.maxHold ?? 3) * fps, maxDeg = STYLE.camera.maxDegPerSec ?? 30;
  const keys: Key[] = [];
  beats.forEach((b, i) => {
    const stop = (beats[i + 1]?.at ?? end) - 1;
    const parts = b.long ? 1 : Math.max(1, Math.ceil((stop - b.at) / maxHold));
    for (let p = 0; p < parts; p++) {
      const a = Math.round(b.at + ((stop - b.at + 1) * p) / parts);
      const z = Math.round(b.at + ((stop - b.at + 1) * (p + 1)) / parts) - 1;
      const az = b.azim ?? 20;
      // the second angle of a long beat must read as a new shot, not a jump: a wide turn AND a change of height
      // and size together (a 40-degree turn alone looked like a glitch on round heroes)
      const beat: Beat = p % 2 ? { ...b, azim: az + (az >= 0 ? -60 : 60), elev: (b.elev ?? 14) + ((b.elev ?? 14) > 35 ? -14 : 14), fill: (b.fill ?? 0.9) * 0.72, dist: b.dist === undefined ? undefined : b.dist * 1.35 } : b;
      const dr = b.drift === false ? { dist: 1, elev: 0, azim: 0 } : { dist: 0.92, elev: 1, azim: b.top ? 0 : 8, ...(b.drift || {}) };
      const room = (maxDeg * 0.8 * Math.max(1, z - a)) / fps; // the most it may turn in this span
      const turn = Math.hypot(dr.elev ?? 0, dr.azim ?? 0);
      const s = turn > room ? room / turn : 1;
      keys.push(keyFor(beat, a, 1, 0, 0, keys.length > 0 && (p > 0 || !b.smooth)));
      keys.push(keyFor(beat, Math.max(a + 1, z), dr.dist ?? 1, (dr.elev ?? 0) * s, (dr.azim ?? 0) * s));
    }
  });
  return keys;
};

/** Spans of a shot list with no cut longer than `max` seconds: [from, to] frames. Use it to find holds to break. */
export const longHolds = (keys: Key[], fps = 30, max = 3) => {
  const cuts = [0, ...keys.filter((k) => k.cut).map((k) => k.at), keys[keys.length - 1].at];
  return cuts.slice(1).map((c, i) => [cuts[i], c] as [number, number]).filter(([a, b]) => b - a > max * fps);
};
