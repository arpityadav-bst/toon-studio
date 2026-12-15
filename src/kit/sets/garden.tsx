import React from "react";
import * as THREE from "three";
import { Part, box, geo } from "../toon";
import { grassTex, paverTex, sidingTex, woodTex } from "../paint";
import { Chair, FlowerBush } from "./props";
import { useTex } from "../loader";
import { Plate, type PlateProps } from "../plate";

/** Garden set (backyard): lawn, pavers, an optional picnic table, and a far set that is either a painted plate or
 *  code (fence, house wall, hills, bushes, chairs). Table top at TABLE_Y. */
export const TABLE_Y = 0.77;
const WOOD_DARK = "#9a6232";

const PLANKS = 5;
const PLANK_W = 0.16;
const GAP = 0.012;

/** Wood tones for the table: "cedar" is the reference's warm orange; "weathered" is a grey-brown that lets a
 *  cedar subject stand out against it. */
const TONES = {
  cedar: { plank: ["#cf9356", "#c98a4b"], leg: "#a86b38", bench: "#c48548", rail: WOOD_DARK },
  weathered: { plank: ["#b3a58f", "#aa9c86"], leg: "#8f8270", bench: "#a89a84", rail: "#7a6e5e" },
};
export type TableTone = keyof typeof TONES;

export const PicnicTable: React.FC<{ tone?: TableTone }> = ({ tone = "cedar" }) => {
  const c = TONES[tone];
  const depth = PLANKS * PLANK_W + (PLANKS - 1) * GAP;
  const legWood = woodTex(c.leg, 31, false);
  return (
    <group>
      {Array.from({ length: PLANKS }, (_, k) => (
        <Part key={k} geom={box(1.9, 0.045, PLANK_W)} color="#ffffff" map={woodTex(c.plank[k % 2], 20 + k)} position={[0, TABLE_Y - 0.0225, -depth / 2 + PLANK_W / 2 + k * (PLANK_W + GAP)]} tag={{ id: k === 2 ? "table" : `table.plank${k}`, solid: true }} />
      ))}
      {[-0.7, 0.7].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Part geom={box(0.07, 0.06, depth - 0.04)} color="#ffffff" map={legWood} position={[0, TABLE_Y - 0.075, 0]} />
          {[-1, 1].map((s) => (
            <Part key={s} geom={box(0.075, 0.92, 0.07)} color="#ffffff" map={legWood} position={[0, 0.37, s * 0.28]} rotation={[s * 0.45, 0, 0]} />
          ))}
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          {[0, 1].map((k) => (
            <Part key={k} geom={box(1.9, 0.04, 0.13)} color="#ffffff" map={woodTex(c.bench, 40 + k + s)} position={[0, 0.44, s * (0.62 + k * 0.142)]} tag={{ id: `bench${s}.${k}`, solid: true }} />
          ))}
          <Part geom={box(1.6, 0.05, 0.05)} color={c.rail} position={[0, 0.34, s * 0.5]} />
        </group>
      ))}
    </group>
  );
};

const Fence: React.FC = () => {
  const boards = woodTex("#7a4f33", 50, false);
  return (
    <group position={[0, 0, -3.4]}>
      {Array.from({ length: 40 }, (_, k) => (
        <Part key={k} geom={box(1.8, 0.31, 0.03)} color="#ffffff" map={boards} position={[-6.4 + k * 0.33, 0.9, 0]} rotation={[0, 0, Math.PI / 2]} />
      ))}
      {Array.from({ length: 7 }, (_, k) => (
        <Part key={k} geom={box(0.12, 1.95, 0.12)} color="#6a432b" position={[-6 + k * 2, 0.97, 0.05]} />
      ))}
      {[0.4, 1.45].map((y) => (
        <Part key={y} geom={box(13.2, 0.1, 0.05)} color="#6a432b" position={[0, y, 0.04]} />
      ))}
    </group>
  );
};

const House: React.FC = () => (
  <group position={[1.2, 0, -7.5]}>
    <Part geom={geo("houseWall", () => new THREE.BoxGeometry(10, 5.2, 0.3))} color="#ffffff" map={sidingTex()} position={[0, 2.6, 0]} />
    <Part geom={box(10.6, 0.25, 0.7)} color="#f4efe2" position={[0, 5.3, 0.2]} />
    {[-3.2, -0.6, 2.4].map((x) => (
      <group key={x} position={[x, 3.3, 0.16]}>
        <Part geom={box(1.15, 1.45, 0.06)} color="#f7f4ec" />
        <Part geom={box(0.95, 1.25, 0.04)} color="#5d7896" position={[0, 0, 0.03]} />
        <Part geom={box(0.06, 1.25, 0.05)} color="#f7f4ec" position={[0, 0, 0.05]} />
      </group>
    ))}
  </group>
);

const HILLS: [number, number, number, number][] = [
  [-14, -2.5, -45, 9],
  [2, -3.2, -50, 11],
  [18, -2.6, -44, 9],
];

/** Pure-code far set (fence, house, hills, bushes, chairs): kept for the no-plate path. */
export const CodeFarSet: React.FC = () => (
  <group>
    <Fence />
    <House />
    {HILLS.map(([x, y, z, r], k) => (
      <Part key={k} geom={geo("hill", () => new THREE.SphereGeometry(1, 32, 16))} color={k % 2 ? "#a9bfa0" : "#b4c8aa"} position={[x, y, z]} scale={[r * 1.6, r * 0.5, r]} cast={false} />
    ))}
    <FlowerBush position={[-3.0, 0, -3.05]} r={0.55} seed={1} />
    <FlowerBush position={[-0.2, 0, -3.15]} r={0.4} seed={2} />
    <FlowerBush position={[2.9, 0, -3.05]} r={0.6} seed={3} />
    <Chair position={[-1.45, 0, -2.9]} turn={0.35} />
    <Chair position={[1.35, 0, -2.95]} turn={-0.3} />
  </group>
);

const Pavers: React.FC<{ map: THREE.Texture }> = ({ map }) => (
  <Part geom={geo("pavers", () => new THREE.PlaneGeometry(3.4, 2.8).rotateX(-Math.PI / 2))} color="#ffffff" map={map} position={[0, 0.01, 0]} cast={false} tag={{ id: "pavers" }} />
);
const PaintedPavers: React.FC<{ file: string }> = ({ file }) => {
  const t = useTex(file, PAVER_REPEAT);
  return <Pavers map={t ?? paverTex()} />;
};

const PAVER_REPEAT: [number, number] = [1.7, 1.4]; // about 0.4 m stones on the 3.4 x 2.8 m patio

/**
 * table: the picnic table (the reference's stage); plate: a painted far plate (fal) or null for the code far set;
 * paverTile: an optional painted paver tile in public/; lawn: the lawn base colour (match it to the plate's lawn).
 */
export const GardenSet: React.FC<{ table?: boolean; tone?: TableTone; plate?: PlateProps | null; paverTile?: string; lawn?: string }> = ({ table = true, tone, plate = null, paverTile, lawn }) => {
  return (
    <group>
      <Part geom={geo("ground", () => new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2))} color="#ffffff" map={grassTex(lawn)} cast={false} tag={{ id: "ground" }} />
      {paverTile ? <PaintedPavers file={paverTile} /> : <Pavers map={paverTex()} />}
      {table ? <PicnicTable tone={tone} /> : null}
      {plate ? <Plate {...plate} /> : <CodeFarSet />}
    </group>
  );
};
