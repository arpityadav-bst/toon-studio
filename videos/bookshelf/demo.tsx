import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Part, box, cyl, geo } from "../../src/kit/toon";
import { woodTex } from "../../src/kit/paint";
import { Arrow, Halo, Label } from "../../src/kit/explain";
import { pop, ramp, ease } from "../../src/kit/timeline";
import { fade as fadeAt } from "../../src/kit/motion";
import { Screw } from "./tools";
import { DEMO, E, FPS } from "./story";

/**
 * The why-demo: two chunky board ends side by side on the table, top face to camera, grain along x. Left: a screw
 * with no pilot hole, yellow arrows shove the fibres apart, a crack runs from the screw to the end and the end
 * splits open. Right: the pilot hole goes first and the same screw pulls in clean. Each block is one solid piece
 * until it splits, so no seam shows early.
 */
const L = 0.3, TH = 0.07, WD = 0.12, END_GAP = 0.045, SCREW = 1.4;
const SX = L / 2 - END_GAP;

/** The front half of a block (z from 0 to WD/2), bent open past the screw by `open` radians: one piece, so the
 *  crack shows as a wedge along the grain from the screw to the end, with no seam across the grain. */
const useBentFront = (open: number) => {
  const g = useMemo(() => {
    const b = new THREE.BoxGeometry(L, TH, WD / 2, 30, 1, 1).translate(0, TH / 2, WD / 4);
    const pos = b.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x > SX) pos.setZ(i, pos.getZ(i) + (x - SX) * open);
    }
    b.computeVertexNormals();
    return b;
  }, [open]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

const Block: React.FC<{ clean: boolean; f: number; drive: [number, number]; hole?: number }> = ({ clean, f, drive, hole }) => {
  const d = ease(ramp(f, drive[0], drive[1]));
  const tipY = TH - d * 0.062;
  const crack = clean ? 0 : ease(ramp(f, E.split - 10, E.split));
  const open = clean ? 0 : ease(ramp(f, E.split, E.split + 6)) * 0.45;
  const wood = woodTex("#c98a5e", clean ? 61 : 62, false);
  const id = clean ? "demo.b" : "demo.a";
  const split = open > 0.001;
  const front = useBentFront(Math.round(open * 1000) / 1000);
  return (
    <group>
      {split ? (
        <group>
          <Part geom={box(L, TH, WD / 2)} color="#ffffff" map={wood} position={[0, TH / 2, -WD / 4]} tag={{ id: `${id}.back`, solid: true, restOn: "table" }} />
          <Part geom={front} color="#ffffff" map={wood} tag={{ id: `${id}.front`, solid: true, restOn: "table", touch: [`${id}.back`] }} />
          <Part geom={geo("demoCrack", () => new THREE.BoxGeometry(1, 1, 1))} color="#2a1d16" position={[SX + END_GAP / 2, TH / 2, 0.0008 + (END_GAP / 2) * open]} scale={[END_GAP, TH * 0.96, 0.0015 + END_GAP * open * 0.9]} cast={false} />
        </group>
      ) : (
        <Part geom={box(L, TH, WD)} color="#ffffff" map={wood} position={[0, TH / 2, 0]} tag={{ id: `${id}.block`, solid: true, restOn: "table" }} />
      )}
      {crack > 0 && !split ? <Part geom={box(END_GAP * crack, 0.0014, 0.0026)} color="#2a1d16" position={[SX + (END_GAP * crack) / 2, TH + 0.0007, 0]} cast={false} /> : null}
      {hole !== undefined && f >= hole ? <Part geom={cyl(0.004, 0.004, 0.0014, 14)} color="#2a1d16" position={[SX, TH + 0.0007, 0]} scale={pop(f, hole, FPS)} cast={false} /> : null}
      {f >= drive[0] - 6 ? (
        <group position={[SX, tipY, 0]} scale={SCREW * Math.min(1, pop(f, drive[0] - 6, FPS))}><Screw spin={d * 26} /></group>
      ) : null}
    </group>
  );
};

export const Demo: React.FC = () => {
  const f = useCurrentFrame();
  if (f < E.why - 2 || f > E.fixSides + 10) return null;
  const s = pop(f, E.why - 2, FPS) * (1 - ramp(f, E.fixSides - 2, E.fixSides + 8));
  if (s < 0.002) return null;
  const push = ease(ramp(f, E.shoves, E.shoves + 10)) * (1 - ramp(f, E.split + 10, E.split + 18));
  const fade = (a: number, b: number) => fadeAt(f, a, b);
  const A: [number, number, number] = [DEMO[0] - 0.17, DEMO[1], DEMO[2]];
  const B: [number, number, number] = [DEMO[0] + 0.17, DEMO[1], DEMO[2]];
  return (
    <group>
      <group position={A} scale={[s, s, s]}>
        <Block clean={false} f={f} drive={[E.shoves - 2, E.split - 4]} />
        {push > 0.01 ? [-1, 1].map((k) => (
          <Arrow key={k} from={[SX, TH + 0.008, k * 0.014]} to={[SX, TH + 0.008, k * 0.075]} r={0.004} color="yellow" grow={push} />
        )) : null}
      </group>
      <group position={B} scale={[s, s, s]}>
        <Block clean f={f} drive={[E.clears + 8, E.tight]} hole={E.clears} />
        {f >= E.clears && f < E.tight + 20 ? <group position={[SX, TH + 0.002, 0]} scale={pop(f, E.clears, FPS)}><Halo r={0.018} color="green" t={0.0016} /></group> : null}
      </group>
      {fade(E.why + 4, E.clears - 4) ? <Label text="no pilot hole" position={[A[0] + SX - 0.06, A[1] + 0.14, A[2] - 0.03]} px={84} opacity={fade(E.why + 4, E.clears - 4)} /> : null}
      {fade(E.split + 6, E.clears - 4) ? <Label text="split!" position={[A[0] + SX + 0.05, A[1] + 0.1, A[2] - 0.05]} px={84} opacity={fade(E.split + 6, E.clears - 4)} /> : null}
      {fade(E.clears, E.fixSides) ? <Label text="pilot hole" position={[B[0] + SX - 0.04, B[1] + 0.14, B[2] - 0.03]} px={84} opacity={fade(E.clears, E.fixSides)} /> : null}
      {fade(E.tight + 4, E.fixSides) ? <Label text="no crack" position={[B[0] + SX + 0.04, B[1] + 0.09, B[2] - 0.05]} px={84} opacity={fade(E.tight + 4, E.fixSides)} /> : null}
    </group>
  );
};
