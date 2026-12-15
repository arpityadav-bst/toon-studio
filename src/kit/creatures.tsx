import React from "react";
import * as THREE from "three";
import { Part, ball, box, geo } from "./toon";
import { lathe, blade } from "./parts";

/**
 * Creature kit (SUB-04): soft shapes from lathes and blades in the same material and ink as everything else.
 * Minimal on purpose: low poly, friendly, readable. All motion from the frame number.
 */

/** Fish, nose toward +Z, about `len` metres long. swim: phase in cycles (tail wag); open: mouth 0..1. */
export const Fish: React.FC<{ len?: number; swim?: number; color?: string; belly?: string; id?: string }> = ({ len = 0.3, swim = 0, color = "orange", belly = "#f7d9a8", id = "fish" }) => {
  const wag = Math.sin(swim * Math.PI * 2);
  const body = lathe("fishBody", [[0, -0.5], [0.12, -0.42], [0.2, -0.2], [0.22, 0.05], [0.17, 0.28], [0.08, 0.45], [0, 0.5]], 20);
  return (
    <group scale={len} rotation={[0, wag * 0.12, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]} scale={[0.75, 1, 1]}>
        <Part geom={body} color={color} tag={{ id: `${id}.body`, solid: true }} />
      </group>
      <Part geom={ball(0.12, 12)} color={belly} position={[0, -0.06, 0.08]} scale={[1.1, 0.7, 2.6]} cast={false} />
      <group position={[0, 0, -0.48]} rotation={[0, wag * 0.6, 0]}>
        <Part geom={blade("fishTail", [[0, 0], [-0.04, -0.2], [0.04, -0.2]], 0.02)} color={color} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1.6, 1.4, 1]} />
      </group>
      <Part geom={blade("fishDorsal", [[0, 0], [-0.18, 0.02], [-0.06, 0.12]], 0.016)} color={color} position={[0, 0.17, 0.04]} rotation={[0, Math.PI / 2, 0]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Part geom={ball(0.035, 12)} color="#ffffff" position={[s * 0.12, 0.05, 0.3]} cast={false} />
          <Part geom={ball(0.02, 10)} color="#2a1d16" position={[s * 0.145, 0.055, 0.31]} cast={false} />
          <group position={[s * 0.15, -0.05, 0.12]} rotation={[0, s * (0.5 + wag * 0.2), 0]}>
            <Part geom={blade("fishFin", [[0, 0], [0.1, -0.04], [0.08, 0.04]], 0.012)} color={color} rotation={[0, 0, -0.4 * s]} />
          </group>
        </group>
      ))}
    </group>
  );
};

/** Blocky dog (Roblox-style), nose toward +Z, about 0.6 m long. walk: phase in cycles; wag: tail phase. */
export const Dog: React.FC<{ walk?: number; wag?: number; color?: string; id?: string }> = ({ walk = 0, wag = 0, color = "#c98a4b", id = "dog" }) => {
  const s = Math.sin(walk * Math.PI * 2) * 0.4;
  const leg = (x: number, z: number, a: number) => (
    <group position={[x, 0.3, z]} rotation={[a, 0, 0]}>
      <Part geom={box(0.08, 0.28, 0.08)} color={color} position={[0, -0.14, 0]} />
    </group>
  );
  return (
    <group>
      <Part geom={box(0.26, 0.22, 0.52)} color={color} position={[0, 0.38, 0]} tag={{ id: `${id}.body`, solid: true }} />
      <group position={[0, 0.5, 0.3]}>
        <Part geom={box(0.22, 0.2, 0.22)} color={color} />
        <Part geom={box(0.12, 0.1, 0.12)} color="#e8c39a" position={[0, -0.04, 0.14]} />
        <Part geom={ball(0.022, 10)} color="#2a1d16" position={[0, -0.01, 0.205]} />
        {[-1, 1].map((k) => <Part key={k} geom={ball(0.018, 10)} color="#2a1d16" position={[k * 0.06, 0.04, 0.112]} />)}
        {[-1, 1].map((k) => <Part key={k} geom={box(0.06, 0.12, 0.03)} color="#8a5a32" position={[k * 0.12, 0.02, -0.02]} rotation={[0, 0, k * 0.3]} />)}
      </group>
      {leg(-0.08, 0.18, s)}{leg(0.08, 0.18, -s)}{leg(-0.08, -0.18, -s)}{leg(0.08, -0.18, s)}
      <group position={[0, 0.45, -0.26]} rotation={[-0.7, Math.sin(wag * Math.PI * 2) * 0.6, 0]}>
        <Part geom={box(0.04, 0.04, 0.18)} color={color} position={[0, 0, -0.09]} />
      </group>
    </group>
  );
};

/** A low-poly tree or bush for sets: a trunk and stacked soft blobs. Seeded so every tab draws the same. */
export const Tree: React.FC<{ h?: number; leaf?: string; trunk?: string; bush?: boolean }> = ({ h = 2.4, leaf = "#6f9f4a", trunk = "#7a5232", bush = false }) => (
  <group>
    {bush ? null : <Part geom={box(0.16, h * 0.5, 0.16)} color={trunk} position={[0, h * 0.25, 0]} />}
    {[[0, bush ? 0.3 : h * 0.62, 0, bush ? 0.42 : h * 0.3], [h * 0.12, bush ? 0.42 : h * 0.78, 0.05, bush ? 0.3 : h * 0.22], [-h * 0.1, bush ? 0.38 : h * 0.72, -0.06, bush ? 0.32 : h * 0.24]].map(([x, y, z, r], k) => (
      <Part key={k} geom={geo("ico1", () => new THREE.IcosahedronGeometry(1, 1))} color={leaf} position={[x, y, z]} scale={r} />
    ))}
  </group>
);
