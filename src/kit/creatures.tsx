import React from "react";
import * as THREE from "three";
import { Part, box, geo } from "./toon";

/**
 * Creature kit (SUB-04). Animals, birds, fish and hands come from the body toolkit in ./body (rounded masses,
 * seamless jointed limbs, paws and hands with curling digits, painted coats); this file re-exports the ready
 * presets so older imports keep working, and keeps the set dressing (Tree). All motion from the frame number.
 */
export { Fish, Dog, Cat, Bear, Panda, Monkey, Rabbit, Bird, HumanHand, Creature } from "./body";

/** A low-poly tree or bush for sets: a trunk and stacked soft blobs. Seeded so every tab draws the same. */
export const Tree: React.FC<{ h?: number; leaf?: string; trunk?: string; bush?: boolean }> = ({ h = 2.4, leaf = "#6f9f4a", trunk = "#7a5232", bush = false }) => (
  <group>
    {bush ? null : <Part geom={box(0.16, h * 0.5, 0.16)} color={trunk} position={[0, h * 0.25, 0]} />}
    {[[0, bush ? 0.3 : h * 0.62, 0, bush ? 0.42 : h * 0.3], [h * 0.12, bush ? 0.42 : h * 0.78, 0.05, bush ? 0.3 : h * 0.22], [-h * 0.1, bush ? 0.38 : h * 0.72, -0.06, bush ? 0.32 : h * 0.24]].map(([x, y, z, r], k) => (
      <Part key={k} geom={geo("ico1", () => new THREE.IcosahedronGeometry(1, 1))} color={leaf} position={[x, y, z]} scale={r} />
    ))}
  </group>
);
