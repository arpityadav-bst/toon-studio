import React from "react";
import { useCurrentFrame } from "remotion";
import { Part, box } from "../../src/kit/toon";
import { woodTex } from "../../src/kit/paint";
import { Arrow, Halo, Label } from "../../src/kit/explain";
import { Person, POSES, blend, walk } from "../../src/kit/character";
import { TABLE_Y } from "../../src/kit/sets/garden";
import { pop, ramp, ease } from "../../src/kit/timeline";
import { fade } from "../../src/kit/motion";
import { Saw, Drill, Brush, ScrewBox } from "./tools";
import { D, H, T as TH, LIE, STAND } from "./shelf";
import { E, FPS, HEAD, STACK_X } from "./story";

/** The tools at work, the labels, the fence panel and the person. Each one shows only around its own words. */
const between = (f: number, a: number, b: number) => f >= a && f < b;
const TOP = TABLE_Y + TH;
const TOP4 = TABLE_Y + 4 * TH; // top of the shelf stack

/** Saw: comes in from +x and strokes across the top shelf at its cut mark (z = 0.30), sinking through it. */
const Sawing: React.FC<{ f: number }> = ({ f }) => {
  if (!between(f, E.cut - 6, E.cutDone + 6)) return null;
  const t = ramp(f, E.cut - 2, E.cutDone);
  const stroke = Math.sin((f - E.cut) * 0.55) * 0.07;
  const s = pop(f, E.cut - 6, FPS) * (1 - ramp(f, E.cutDone, E.cutDone + 6));
  return (
    <>
    <group position={[STACK_X + 0.21 + stroke, TOP4 + 0.058 - t * TH, 0.3]} rotation={[0, -Math.PI / 2, 0]} scale={s}>
      <Saw />
    </group>
    <Part geom={box(D + 0.002, 1, 0.004)} color="#2a1d16" position={[STACK_X, TOP4 - (t * TH) / 2 + 0.0005, 0.3]} scale={[1, Math.max(0.001, t * TH), 1]} cast={false} />
    </>
  );
};

/** Measure: a dimension line along shelf 1 and a pencil mark where it gets cut. */
const Measure: React.FC<{ f: number }> = ({ f }) => {
  const o = fade(f, E.measure, E.cutDone + 4);
  if (!o) return null;
  const g = ease(ramp(f, E.measure, E.measure + 12));
  const y = TOP4 + 0.012;
  return (
    <group>
      <Arrow from={[STACK_X, y, 0]} to={[STACK_X, y, 0.3]} r={0.003} color="blue" grow={g} />
      <Arrow from={[STACK_X, y, 0]} to={[STACK_X, y, -0.3]} r={0.003} color="blue" grow={g} />
      {f >= E.twice ? <Part geom={box(0.22, 0.0015, 0.004)} color="#2a1d16" position={[STACK_X, TOP4 + 0.0008, 0.3]} scale={[pop(f, E.twice, FPS), 1, 1]} cast={false} /> : null}
      <Label text="60 cm" position={[STACK_X, y + 0.04, -0.02]} px={84} opacity={o} />
    </group>
  );
};

/** Drill: down into the left side board at its bottom joint, spinning, then away. */
const Drilling: React.FC<{ f: number }> = ({ f }) => {
  if (!between(f, E.secret + 6, E.why)) return null;
  const down = ease(ramp(f, E.hole - 8, E.hole + 4));
  const up = ease(ramp(f, E.hole + 10, E.hole + 20));
  const y = TOP + 0.05 - down * 0.062 + up * 0.08;
  return (
    <group position={[0.5875, y, -0.05]} scale={pop(f, E.secret + 6, FPS)}>
      <Drill spin={between(f, E.hole - 8, E.hole + 12) ? f * 1.3 : 0} />
    </group>
  );
};

/** Brush: sweeps the cut end of the left side (the shelf's bottom end, at world x = 0.6 while it lies on the table). */
const Brushing: React.FC<{ f: number }> = ({ f }) => {
  if (!between(f, E.ends - 4, E.stand - 4)) return null;
  const z = 0.3125;
  const y = TABLE_Y + 0.03 + 0.19 * (0.5 + 0.5 * Math.sin((f - E.ends) * 0.4));
  const s = pop(f, E.ends - 4, FPS) * (1 - ramp(f, E.stand - 10, E.stand - 4));
  return <group position={[0.6 + 0.003, y, z]} rotation={[0, 0, -Math.PI / 2]} scale={s}><Brush /></group>;
};

/** Both diagonals of the shelf frame, drawn out from the centre, then "same length". */
const Diagonals: React.FC<{ f: number }> = ({ f }) => {
  const o = fade(f, E.diagonals - 2, E.ends - 1);
  if (!o) return null;
  const g = ease(ramp(f, E.diagonals, E.diagonals + 14));
  const W = 0.325, z = D + 0.006, c: [number, number, number] = [0, H / 2, z];
  return (
    <group position={LIE.p} quaternion={LIE.q}>
      <Arrow from={c} to={[-W, 0, z]} r={0.007} color="red" grow={g} /><Arrow from={c} to={[W, H, z]} r={0.007} color="red" grow={g} />
      <Arrow from={c} to={[W, 0, z]} r={0.007} color="yellow" grow={g} /><Arrow from={c} to={[-W, H, z]} r={0.007} color="yellow" grow={g} />
      {f >= E.same2 ? <Label text="same length" position={[0, H + 0.12, z]} px={92} opacity={fade(f, E.same2, E.ends - 1)} /> : null}
    </group>
  );
};

/** The fence panel the shelf is fixed to: vertical boards on two rails, at the back of the patio. */
export const FencePanel: React.FC = () => {
  const wood = woodTex("#b98a63", 71, false);
  return (
    <group position={[1.0, 0, -1.42]}>
      {Array.from({ length: 16 }, (_, k) => (
        <Part key={k} geom={box(1.6, 0.158, 0.025)} rotation={[0, 0, Math.PI / 2]} color="#ffffff" map={wood} position={[-1.2 + k * 0.16, 0.8, 0.008]} tag={{ id: `fence.board${k}`, solid: true }} />
      ))}
      <Part geom={box(2.56, 1.58, 0.01)} color="#6e4e36" position={[0, 0.8, -0.012]} />
      {[0.35, 1.3].map((y) => <Part key={y} geom={box(2.6, 0.08, 0.03)} color="#8a6446" position={[0, y, -0.02]} />)}
      {[-1.3, 1.3].map((x) => <Part key={x} geom={box(0.09, 1.7, 0.09)} color="#7a5a40" position={[x, 0.85, -0.02]} />)}
    </group>
  );
};

/** The person: walks in on "fill" to beside the finished shelf, then cheers at the payoff. */
const Maker: React.FC<{ f: number }> = ({ f }) => {
  if (f < E.fill - 24) return null;
  const t = ramp(f, E.fill - 24, E.fill + 6);
  const x = 3.1 - t * 0.95; // stops 0.65 m from the shelf, so the cheer's open arms stay clear of it
  const pose = t < 1 ? walk((f - E.fill + 24) / 32) : blend(POSES.stand, POSES.cheer, ease(ramp(f, E.fill + 18, E.fill + 28)));
  const yaw = t < 1 ? -Math.PI / 2 : -Math.PI / 2 + ease(ramp(f, E.fill + 6, E.fill + 16)) * 1.25;
  // z: shoulders and swinging arms reach 0.45 m to the side, so it walks 0.55 m off the fence (at z -1.40).
  return <Person pose={pose} position={[x, 0.012, -0.85]} yaw={yaw} id="maker" look={{ shirt: "#3f7fc7" }} />;
};

/** The finished shelf's pilot-hole screw, ringed and named: in the hook and again in the payoff. */
const HoleCallout: React.FC<{ f: number }> = ({ f }) => {
  const on = (a: number, b: number) => fade(f, a, b);
  const o = on(E.tiny, E.wideHook) || on(E.end, E.endWide);
  if (!o) return null;
  const from = f < E.introEnd ? E.tiny : E.end;
  return (
    <group>
      <group position={[HEAD[0] - 0.004, HEAD[1], HEAD[2]]} rotation={[0, 0, Math.PI / 2]} scale={pop(f, from, FPS)}><Halo r={0.028} color="yellow" t={0.003} /></group>
      <Label text="pilot hole" position={[HEAD[0] - 0.03, HEAD[1] + 0.05, HEAD[2] + 0.02]} px={88} opacity={o} />
    </group>
  );
};

export const Actions: React.FC = () => {
  const f = useCurrentFrame();
  const box1 = f >= E.screws - 2 && f < E.fixSides + 4;
  const bs = box1 ? pop(f, E.screws - 2, FPS) * (1 - ramp(f, E.fixSides - 4, E.fixSides + 4)) : 0;
  return (
    <group>
      <Sawing f={f} />
      <Measure f={f} />
      <Drilling f={f} />
      <Brushing f={f} />
      <Diagonals f={f} />
      <Maker f={f} />
      <HoleCallout f={f} />
      {bs > 0.002 ? <group position={[0.42, TABLE_Y, 0.33]} scale={bs}><ScrewBox /></group> : null}
      {fade(f, E.boardsIn + 8, E.sides) ? <Label text="cedar" position={[0, TOP + 0.08, 0]} opacity={fade(f, E.boardsIn + 8, E.sides)} /> : null}
      {fade(f, E.sides, E.shelves) ? <Label text="2 sides" position={[0, TOP + 0.1, -0.15]} opacity={fade(f, E.sides, E.shelves)} /> : null}
      {fade(f, E.shelves, E.measure - 2) ? <Label text="4 shelves" position={[STACK_X, TOP4 + 0.1, 0]} opacity={fade(f, E.shelves, E.measure - 2)} /> : null}
      {fade(f, E.screws + 4, E.secret) ? <Label text="outdoor screws" position={[0.42, TOP + 0.1, 0.33]} px={84} opacity={fade(f, E.screws + 4, E.secret)} /> : null}
      {fade(f, E.hole + 6, E.why) ? <Label text="pilot hole" position={[0.5875, TOP + 0.05, -0.05]} px={84} opacity={fade(f, E.hole + 6, E.why)} /> : null}
      {fade(f, E.grain, E.stand - 2) ? <Label text="end grain" position={[0.66, TABLE_Y + 0.32, 0.36]} px={84} opacity={fade(f, E.grain, E.stand - 2)} /> : null}
      {fade(f, E.fence + 6, E.fill - 4) ? <Label text="fixed to the fence" position={[STAND.p.x, H + 0.15, STAND.p.z]} px={84} opacity={fade(f, E.fence + 6, E.fill - 4)} /> : null}
    </group>
  );
};
