import React from "react";
import * as THREE from "three";
import { Part, ball, Assembly } from "../../toon";
import { blob, onSurface, aim } from "../shapes";
import { coat, type Mark } from "../coat";
import { Fin } from "../extras";
import { At } from "../paw";

/**
 * A friendly fish, nose toward +Z, `len` metres long (the old Fish's props kept: len, swim, color, belly, id).
 * swim is a phase in cycles: the body bends, the tail fin sweeps, the side fins paddle. open (0..1) opens the
 * mouth. stripes paints white bands (a clownfish look). Tags: <id>.body, <id>.tail, <id>.fin.*, <id>.eye.*.
 */
export const Fish: React.FC<{ len?: number; swim?: number; color?: string; belly?: string; fin?: string; stripes?: string; open?: number; id?: string }> = ({
  len = 0.3, swim = 0, color = "orange", belly = "#f7d9a8", fin, stripes, open = 0, id = "fish",
}) => {
  const a = swim * Math.PI * 2, wag = Math.sin(a);
  const fc = fin ?? color;
  // Radii in the fish's frame: width (x), height (y), length (z); the body blob is turned so its long axis is z.
  const R: [number, number, number] = [0.13, 0.21, 0.5];
  const marks: Mark[] = [{ kind: "band", color: belly, axis: [0, 0, 1], from: 0.3, to: 1 }];
  if (stripes) marks.push({ kind: "stripes", color: stripes, axis: [0, 1, 0], count: 3.2, width: 0.16, wobble: 0.04 });
  const B = [`${id}.body`];
  return (
    <Assembly id={id}>
    <group scale={len} rotation={[0, wag * 0.1, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Part geom={blob(-0.28)} color="#ffffff" map={coat(color, marks)} scale={[R[0], R[2], R[1]]} tag={{ id: `${id}.body`, solid: true, hero: true }} />
      </group>
      {([-1, 1] as const).map((s) => {
        const { pos, normal } = onSurface(R, s * 58, 14, 0.02);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        return (
          <At key={s} p={pos} q={q}>
            <Part geom={blob()} color="#fbf8f0" scale={[0.06, 0.066, 0.03]} cast={false} tag={{ id: `${id}.eye.${s > 0 ? "l" : "r"}`, solid: false }} />
            <Part geom={blob()} color="#2a1d16" position={[0, -0.004, 0.018]} scale={[0.036, 0.042, 0.018]} cast={false} />
            <Part geom={ball(1, 10)} color="#ffffff" position={[-0.012, 0.014, 0.03]} scale={0.011} cast={false} />
          </At>
        );
      })}
      <group position={[0, -0.04, 0.47]} rotation={[open * 0.5, 0, 0]}>
        <Part geom={blob()} color={fc} scale={[0.045, 0.02, 0.03]} position={[0, -0.01, 0]} cast={false} />
      </group>
      <Part geom={blob()} color="#7a2f2a" position={[0, -0.035, 0.475]} scale={[0.035, 0.012 + open * 0.02, 0.02]} cast={false} />
      <group position={[0, 0, -0.44]} rotation={[0, -wag * 0.45, 0]}>
        <Fin at={[0, 0, 0]} rot={[-Math.PI / 2, Math.PI / 2, 0]} len={0.3} spread={1.1} fork={0.13} thick={0.022} color={fc} id={`${id}.tail`} touch={B} />
      </group>
      <Fin at={[0, 0.17, 0.02]} rot={[-0.75, Math.PI / 2, 0]} len={0.18} spread={0.9} thick={0.018} color={fc} id={`${id}.fin.top`} wave={wag * 0.08} touch={B} />
      <Fin at={[0, -0.16, -0.12]} rot={[-2.4, Math.PI / 2, 0]} len={0.1} spread={0.8} thick={0.016} color={fc} id={`${id}.fin.bottom`} touch={B} />
      {([-1, 1] as const).map((s) => (
        <At key={s} p={[s * 0.1, -0.06, 0.12]} q={aim(new THREE.Vector3(s * 0.75, -0.25, -0.6), new THREE.Vector3(0, 1, 0))}>
          <group rotation={[0, s * (0.35 + Math.sin(a + s) * 0.3), 0]}>
            <Fin at={[0, 0, 0]} len={0.12} spread={0.9} thick={0.014} color={fc} id={`${id}.fin.${s > 0 ? "l" : "r"}`} touch={B} />
          </group>
        </At>
      ))}
    </group>
    </Assembly>
  );
};
