import React from "react";
import * as THREE from "three";
import { Part, box, cyl, geo } from "../toon";
import { grassTex, woodTex } from "../paint";
import { Water } from "../water";
import { Tree } from "../creatures";
import { rng } from "../timeline";

/** Lakeside set: a wooden dock over toon water, a grassy shore, trees and soft hills. The dock deck is at DOCK_Y. */
export const DOCK_Y = 0.45;
export const WATER_Y = 0;
const DOCK_L = 4.2, DOCK_W = 1.3, PLANK = 0.16;

export const Dock: React.FC = () => (
  <group>
    {Array.from({ length: Math.round(DOCK_L / (PLANK + 0.015)) }, (_, k) => (
      <Part key={k} geom={box(DOCK_W, 0.045, PLANK)} color="#ffffff" map={woodTex(k % 2 ? "#b98250" : "#c48c58", 40 + k, false)}
        position={[0, DOCK_Y - 0.0225, 1.0 - k * (PLANK + 0.015)]} tag={{ id: k === 3 ? "dock" : `dock.plank${k}`, solid: true }} />
    ))}
    {[-1, 1].map((s) => [0.8, -0.9, -2.6].map((z) => (
      <Part key={`${s}${z}`} geom={cyl(0.06, 0.07, DOCK_Y + 0.6, 12)} color="#7a5232" position={[s * (DOCK_W / 2 - 0.04), (DOCK_Y - 0.6) / 2, z]} />
    )))}
  </group>
);

const Reeds: React.FC<{ position: [number, number, number]; seed: number }> = ({ position, seed }) => {
  const r = rng(seed);
  return (
    <group position={position}>
      {Array.from({ length: 9 }, (_, k) => {
        const h = 0.5 + r() * 0.5, x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.3;
        return (
          <group key={k} position={[x, 0, z]} rotation={[0, 0, (r() - 0.5) * 0.3]}>
            <Part geom={cyl(0.008, 0.012, h, 6)} color="#6f8f3f" position={[0, h / 2, 0]} cast={false} />
            {k % 3 === 0 ? <Part geom={cyl(0.022, 0.022, 0.12, 8)} color="#7a5232" position={[0, h + 0.04, 0]} cast={false} /> : null}
          </group>
        );
      })}
    </group>
  );
};

/** The lake: water in front, the dock running out from the shore behind, trees and hills far back. */
export const LakeSet: React.FC<{ dock?: boolean }> = ({ dock = true }) => (
  <group>
    <Water w={40} d={30} y={WATER_Y} position={[0, 0, 4]} />
    <Part geom={geo("shore", () => new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2))} color="#ffffff" map={grassTex()} position={[0, 0.06, -17.5]} cast={false} tag={{ id: "ground" }} />
    <Part geom={geo("bank", () => new THREE.CylinderGeometry(0.4, 0.4, 60, 12, 1).rotateZ(Math.PI / 2))} color="#9a7b55" position={[0, -0.25, -2.6]} cast={false} />
    {dock ? <Dock /> : null}
    <Reeds position={[-1.6, 0, -2.3]} seed={3} />
    <Reeds position={[1.9, 0, -2.2]} seed={5} />
    {[[-4, -6, 3.2], [-1.5, -8, 2.6], [2.5, -6.5, 3.6], [5, -9, 2.8], [-6.5, -9.5, 3]].map(([x, z, h], k) => (
      <group key={k} position={[x, 0, z]}><Tree h={h} leaf={k % 2 ? "#6f9f4a" : "#5f9444"} /></group>
    ))}
    {[[-14, -2.5, -40, 9], [4, -3, -46, 11], [20, -2.5, -40, 9]].map(([x, y, z, r], k) => (
      <Part key={k} geom={geo("hill", () => new THREE.SphereGeometry(1, 32, 16))} color={k % 2 ? "#a9bfa0" : "#b4c8aa"} position={[x, y, z]} scale={[r * 1.6, r * 0.5, r]} cast={false} />
    ))}
  </group>
);
