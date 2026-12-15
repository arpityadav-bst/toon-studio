import React from "react";
import * as THREE from "three";
import { Part, box, geo } from "../toon";
import { woodTex } from "../paint";

/**
 * Indoor workshop: a plank floor, a warm back wall with a pegboard and a window, and a sturdy workbench whose
 * top is at BENCH_Y. For machines taken apart on a bench (a fan, an engine, a lock). The light stays the house
 * sun, coming in through the window side.
 */
export const BENCH_Y = 0.9;

const Pegboard: React.FC = () => (
  <group position={[0, 1.75, -1.42]}>
    <Part geom={box(2.4, 1.0, 0.03)} color="#d9b98a" />
    {Array.from({ length: 11 * 5 }, (_, k) => (
      <Part key={k} geom={geo("peg", () => new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6).rotateX(Math.PI / 2))} color="#8a6a44" position={[-1.0 + (k % 11) * 0.2, -0.4 + Math.floor(k / 11) * 0.2, 0.02]} cast={false} />
    ))}
    <Part geom={box(0.05, 0.32, 0.03)} color="#c8432f" position={[-0.7, 0.05, 0.04]} />
    <Part geom={box(0.24, 0.05, 0.03)} color="#7d838c" position={[-0.7, 0.2, 0.04]} />
    <Part geom={box(0.05, 0.28, 0.03)} color="#3f7fd0" position={[0.5, 0.0, 0.04]} />
  </group>
);

export const Workbench: React.FC = () => {
  const top = woodTex("#c98a4b", 61, false);
  return (
    <group>
      <Part geom={box(1.9, 0.07, 0.8)} color="#ffffff" map={top} position={[0, BENCH_Y - 0.035, 0]} tag={{ id: "bench", solid: true }} />
      {[[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]].map(([x, z], k) => (
        <Part key={k} geom={box(0.08, BENCH_Y - 0.07, 0.08)} color="#a8713c" position={[x, (BENCH_Y - 0.07) / 2, z]} />
      ))}
      <Part geom={box(1.75, 0.04, 0.66)} color="#a8713c" position={[0, 0.18, 0]} />
    </group>
  );
};

export const WorkshopSet: React.FC<{ bench?: boolean }> = ({ bench = true }) => (
  <group>
    <Part geom={geo("wsFloor", () => new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2))} color="#ffffff" map={woodTex("#b98a5a", 71, false)} cast={false} tag={{ id: "ground" }} />
    <Part geom={geo("wsWall", () => new THREE.PlaneGeometry(14, 5))} color="#efe0c4" position={[0, 2.5, -1.45]} cast={false} />
    <Part geom={geo("wsWallL", () => new THREE.PlaneGeometry(10, 5).rotateY(Math.PI / 2))} color="#e6d3b3" position={[-3.2, 2.5, 3.5]} cast={false} />
    <Part geom={box(14, 0.12, 0.04)} color="#a8713c" position={[0, 0.06, -1.43]} cast={false} />
    <group position={[1.9, 1.9, -1.43]}>
      <Part geom={box(1.0, 1.1, 0.04)} color="#f7f4ec" />
      <Part geom={box(0.86, 0.96, 0.03)} color="#bcdcf2" position={[0, 0, 0.02]} />
      <Part geom={box(0.05, 0.96, 0.04)} color="#f7f4ec" position={[0, 0, 0.03]} />
    </group>
    <Pegboard />
    {bench ? <Workbench /> : null}
  </group>
);
