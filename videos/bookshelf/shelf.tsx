import React from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Part, box, cyl } from "../../src/kit/toon";
import { endGrainTex, woodTex } from "../../src/kit/paint";
import { pop, ramp, ease } from "../../src/kit/timeline";
import { TABLE_Y } from "../../src/kit/sets/garden";
import { Book, Bracket, Pot } from "./tools";
import { E, FPS, STACK_X } from "./story";

/**
 * The bookshelf. Local frame = standing: height up +Y, width along X, depth along +Z (front), origin at the
 * bottom centre of the back. Each board has a loose pose (lying on the table) and an assembled pose (inside
 * the shelf); assembly blends between them, and the whole shelf then stands up and moves to the fence.
 */
export const W_IN = 0.6, T = 0.025, D = 0.25, H = 1.2, UNCUT = 0.68;
export const SHELF_Y = [0, 1, 2, 3].map((k) => T / 2 + (k * (H - T)) / 3);
type P = { p: THREE.Vector3; q: THREE.Quaternion };
const q = (x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where the shelf sits: lying on its back on the table, and standing on the pavers against the fence. */
export const LIE: P = { p: v(0.6, TABLE_Y, 0), q: q(-Math.PI / 2, Math.PI / 2, 0, "YXZ") };
export const STAND: P = { p: v(1.15, 0.012, -1.398), q: q(0, 0, 0) };

const SIDE_X = W_IN / 2 + T / 2;
export const BOARDS = [
  { id: "sideL", local: { p: v(-SIDE_X, H / 2, D / 2), q: q(0, 0, 0) }, loose: { p: v(0, TABLE_Y + T / 2, 0.0), q: q(0, 0, Math.PI / 2) }, dims: [T, H, D], fix: () => E.fixSides },
  { id: "sideR", local: { p: v(SIDE_X, H / 2, D / 2), q: q(0, 0, 0) }, loose: { p: v(0, TABLE_Y + T / 2, -0.29), q: q(0, 0, Math.PI / 2) }, dims: [T, H, D], fix: () => E.fixSides },
  ...SHELF_Y.map((y, k) => ({
    id: `shelf${k}`, local: { p: v(0, y, D / 2), q: q(0, 0, 0) },
    // the four shelves lie in one stack at the table's +x end, length along z, shelf 0 at the bottom: shelf 3 is
    // sawn and fixed first, so the board taken is always the top one
    loose: { p: v(STACK_X, TABLE_Y + T / 2 + k * T, 0), q: q(0, Math.PI / 2, 0) }, // a 90-degree roll from built, never a flip
    dims: [W_IN, T, D], fix: () => E.fixShelf[k],
  })),
];

const REST: Record<string, string> = { sideL: "table", sideR: "table", shelf0: "table", shelf1: "shelf.shelf0", shelf2: "shelf.shelf1", shelf3: "shelf.shelf2" };
/** Arrival order (bottom boards first) and the drop: a fall, then a small bounce that stays above the base. */
const ARRIVE: Record<string, number> = { sideL: 0, sideR: 1, shelf0: 2, shelf1: 3, shelf2: 4, shelf3: 5 };
const dropY = (f: number, start: number) => {
  if (f < start) return null;
  const t = ramp(f, start, start + 8);
  const bounce = f > start + 8 ? Math.abs(Math.sin((f - start - 8) * 0.5)) * 0.018 * Math.max(0, 1 - (f - start - 8) / 12) : 0;
  return 0.4 * (1 - t) * (1 - t) + bounce;
};
/** Assembly: lift straight up, turn and travel, set down. u = travel and turn, lift = height above the path. */
const assemble = (a: number) => ({ u: ease(Math.min(1, Math.max(0, (a - 0.25) / 0.5))), lift: ease(Math.min(1, a / 0.25, (1 - a) / 0.25)) });

const world = (frame: P, local: P): P => ({ p: local.p.clone().applyQuaternion(frame.q).add(frame.p), q: frame.q.clone().multiply(local.q) });

/** The shelf's own pose at frame f: on the table, then standing up along an arc, then at the fence. */
export function shelfFrame(f: number): P {
  if (f < E.introEnd) return STAND;
  const t = ease(ramp(f, E.stand, E.stand + 30));
  const p = LIE.p.clone().lerp(STAND.p, t);
  p.y += Math.sin(Math.PI * t) * 0.55;
  p.z += Math.sin(Math.PI * t) * 0.2; // swing out in front, then back onto the fence
  return { p, q: LIE.q.clone().slerp(STAND.q, ease(Math.min(1, t / 0.8))) };
}

const Board: React.FC<{ b: (typeof BOARDS)[number]; f: number; k: number }> = ({ b, f, k }) => {
  const intro = f < E.introEnd;
  const start = E.boardsIn + ARRIVE[b.id] * 4;
  const drop = intro ? 0 : dropY(f, start);
  if (drop === null) return null;
  const fixAt = b.fix();
  const a = intro ? 1 : ramp(f, fixAt, fixAt + 20);
  const { u, lift } = assemble(a);
  const loose: P = { p: b.loose.p.clone().add(v(0, drop, 0)), q: b.loose.q };
  const built = world(shelfFrame(f), b.local);
  const p = loose.p.clone().lerp(built.p, u);
  p.y += lift * (b.id.startsWith("side") ? 0.2 : 0.12); // lift clear of the table and the other boards
  const qq = loose.q.clone().slerp(built.q, u);
  const isShelf = b.id.startsWith("shelf");
  const cut = isShelf && (intro || f >= (b.id === "shelf3" ? E.cutDone : E.same));
  const len = isShelf && !cut ? UNCUT : b.dims[0];
  const glow = (b.id.startsWith("side") && f >= E.sides && f < E.sides + 30) || (isShelf && f >= E.shelves && f < E.shelves + 30);
  const sealed = b.id.startsWith("side") && (intro || f >= E.ends);
  const sealedT = intro ? 1 : ramp(f, E.ends + 4, E.grain + 6); // darkens as the brush works across it
  const kept = isShelf && !cut ? -(UNCUT - W_IN) / 2 : 0; // the uncut board reaches further out at -X (world +z, toward camera)
  return (
    <group position={p} quaternion={qq}>
      <group position={[kept, 0, 0]}>
        <Part geom={isShelf ? box(len, b.dims[1], b.dims[2]) : box(H, T, D)} rotation={isShelf ? undefined : [0, 0, Math.PI / 2]}
          color={glow ? "#ffe7b8" : "#ffffff"} map={woodTex("#c98a5e", 80 + k, false)}
          tag={{ id: `shelf.${b.id}`, solid: true, touch: ["shelf."], restOn: a === 0 && !intro && f > start + 22 ? REST[b.id] : undefined }} />
      </group>
      {b.id.startsWith("side") ? [-1, 1].map((s) => ( // the board ends show their growth rings; sealing darkens them
        <group key={s}>
          <Part geom={box(T + 0.001, 0.002, D + 0.001)} color="#ffffff" map={endGrainTex("#d8a26e", 5 + k)} position={[0, s * (H / 2 + 0.001), 0]} cast={false} />
          {sealed ? <Part geom={box(T + 0.002, 0.003, D * Math.max(0.02, s === -1 ? sealedT : 1))} color="#ffffff" map={endGrainTex("#7a3f1e", 9 + k)} position={[0, s * (H / 2 + 0.0015), (s === -1 ? (sealedT - 1) * D / 2 : 0)]} cast={false} /> : null}
        </group>
      )) : null}
      {b.id === "sideL" && (intro || f >= E.hole + 4) ? [-1, 1].map((sd) => ( // the pilot hole goes right through
        <Part key={sd} geom={cyl(0.0045, 0.0045, 0.002, 12)} color="#2a1d16" position={[sd * (T / 2 + 0.0005), SHELF_Y[0] - H / 2, -0.2 * D]} rotation={[0, 0, Math.PI / 2]} cast={false} />
      )) : null}
    </group>
  );
};

/** Screw heads on the outside of each side, two per joint, popping in as each shelf is fixed. */
const ScrewHeads: React.FC<{ f: number; frame: P }> = ({ f, frame }) => (
  <group position={frame.p} quaternion={frame.q}>
    {SHELF_Y.map((y, k) => [-1, 1].map((s) => [0.3, 0.7].map((zz) => {
      const at = E.fixShelf[k] + 20;
      const sc = f < E.introEnd ? 1 : pop(f, at, FPS);
      return sc > 0 ? <Part key={`${k}${s}${zz}`} geom={cyl(0.0065, 0.0065, 0.002, 12)} color="steel" position={[s * (W_IN / 2 + T + 0.001), y, D * zz]} rotation={[0, 0, Math.PI / 2]} scale={sc} cast={false} /> : null;
    })))}
  </group>
);

const BOOKS: { k: number; x: number; w: number; h: number; c: string }[] = [
  { k: 0, x: -0.24, w: 0.045, h: 0.27, c: "#3f7fd0" }, { k: 0, x: -0.19, w: 0.035, h: 0.24, c: "#c8432f" }, { k: 0, x: -0.15, w: 0.05, h: 0.29, c: "#e0a63a" },
  { k: 0, x: -0.1, w: 0.04, h: 0.25, c: "#5f9444" }, { k: 0, x: 0.12, w: 0.04, h: 0.26, c: "#7d5aa6" },
  { k: 1, x: 0.07, w: 0.045, h: 0.26, c: "#c8432f" }, { k: 1, x: 0.12, w: 0.04, h: 0.3, c: "#2e6e8e" }, { k: 1, x: 0.17, w: 0.05, h: 0.24, c: "#e0a63a" },
  { k: 1, x: 0.22, w: 0.035, h: 0.27, c: "#5f9444" },
  { k: 2, x: -0.22, w: 0.05, h: 0.25, c: "#2e6e8e" }, { k: 2, x: -0.17, w: 0.04, h: 0.28, c: "#c8643f" },
];

const Contents: React.FC<{ f: number; frame: P }> = ({ f, frame }) => {
  const show = f < E.introEnd || f >= E.fill;
  if (!show) return null;
  const s = (i: number) => (f < E.introEnd ? 1 : pop(f, E.fill + i * 5, FPS));
  return (
    <group position={frame.p} quaternion={frame.q}>
      {BOOKS.map((b, i) => (
        <group key={i} position={[b.x, SHELF_Y[b.k] + T / 2, D / 2]} scale={Math.max(0.0001, s(i))}><Book w={b.w} h={b.h} color={b.c} /></group>
      ))}
      <group position={[-0.05, SHELF_Y[1] + T / 2, D / 2]} scale={Math.max(0.0001, s(12))}><Pot r={0.07} /></group>
      <group position={[0.16, SHELF_Y[2] + T / 2, D / 2]} scale={Math.max(0.0001, s(13))}><Pot r={0.06} /></group>
      <group position={[-0.15, SHELF_Y[3] + T / 2, D / 2]} scale={Math.max(0.0001, s(14))}><Pot r={0.065} /></group>
    </group>
  );
};

/** The 8 cm offcuts: the sawn one drops onto the front bench, the other three tidy away when they match. */
const Offcuts: React.FC<{ f: number }> = ({ f }) => {
  if (f < E.boardsIn + 30) return null;
  const sawn = (() => {
    if (f < E.cutDone) return null;
    const t = ease(ramp(f, E.cutDone, E.cutDone + 12));
    const p = v(STACK_X, TABLE_Y + T / 2 + 3 * T, 0.34).lerp(v(0.8, 0.46 + T / 2, 0.64), t);
    p.y += Math.sin(Math.PI * t) * 0.12;
    return <group position={p} rotation={[0, -Math.PI / 2 + t * 0.5, 0]}><Part geom={box(UNCUT - W_IN, T, D)} color="#ffffff" map={woodTex("#c98a5e", 91, false)} /></group>;
  })();
  const others = f >= E.same && f < E.same + 10 ? [0, 1, 2].map((k) => {
    const b = BOARDS[k + 2];
    const s2 = 1 - ramp(f, E.same, E.same + 8);
    return <group key={k} position={[b.loose.p.x, b.loose.p.y, 0.34]} scale={Math.max(0.001, s2)}><Part geom={box(D, T, UNCUT - W_IN)} color="#ffffff" map={woodTex("#c98a5e", 92 + k, false)} cast={false} /></group>;
  }) : null;
  return <group>{sawn}{others}</group>;
};

export const Bookshelf: React.FC = () => {
  const f = useCurrentFrame();
  const frame = shelfFrame(f);
  const brackets = f < E.introEnd || f >= E.fence;
  return (
    <group>
      {BOARDS.map((b, k) => <Board key={b.id} b={b} f={f} k={k} />)}
      <ScrewHeads f={f} frame={frame} />
      <Offcuts f={f} />
      <Contents f={f} frame={frame} />
      {brackets ? (
        <group position={frame.p} quaternion={frame.q}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.2, H + 0.002, 0.002]} scale={f < E.introEnd ? 1 : pop(f, E.fence + (s + 1) * 3, FPS)}>
              <Bracket />
            </group>
          ))}
        </group>
      ) : null}
    </group>
  );
};
