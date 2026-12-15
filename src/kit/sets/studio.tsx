import React from "react";
import * as THREE from "three";
import { Part, geo } from "../toon";
import { col, type Swatch } from "../style";

/**
 * Studio: a soft seamless backdrop (floor curving up into a wall) in one calm colour, for abstract ideas, the
 * inside of a machine, or anything with no natural place. The floor is at FLOOR_Y.
 */
export const FLOOR_Y = 0;

const sweep = () => {
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 24; k++) {
    const a = (k / 24) * (Math.PI / 2);
    pts.push(new THREE.Vector2(-6 + 3 * Math.sin(a), 3 - 3 * Math.cos(a)));
  }
  pts.unshift(new THREE.Vector2(6, 0));
  pts.push(new THREE.Vector2(-3, 9));
  const shape = pts.map((p) => new THREE.Vector3(0, p.y, p.x));
  const g = new THREE.BufferGeometry();
  const W = 30, pos: number[] = [], idx: number[] = [];
  shape.forEach((p) => { pos.push(-W / 2, p.y, p.z, W / 2, p.y, p.z); });
  for (let k = 0; k < shape.length - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export const StudioSet: React.FC<{ color?: Swatch }> = ({ color = "#f3dfc1" }) => (
  <group>
    <Part geom={geo("studioSweep", sweep)} color={col(color)} cast={false} side={THREE.DoubleSide} tag={{ id: "ground" }} />
  </group>
);
