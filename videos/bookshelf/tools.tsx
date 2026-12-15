import React from "react";
import * as THREE from "three";
import { Part, box, cyl, geo } from "../../src/kit/toon";
import { lathe } from "../../src/kit/parts";

/** Hand tools and small props for the bookshelf build, in metres. Each tool's working tip is at its origin. */

/** A hand saw: blade along +Z from the red handle, teeth down. The handle sits at the origin. */
export const Saw: React.FC = () => (
  <group>
    <Part geom={box(0.03, 0.1, 0.08)} color="red" position={[0, 0.01, -0.02]} />
    <Part geom={geo("sawBlade", () => new THREE.BoxGeometry(0.003, 0.07, 0.34))} color="steel" position={[0, -0.01, 0.19]} />
    {Array.from({ length: 12 }, (_, k) => (
      <Part key={k} geom={geo("sawTooth", () => new THREE.ConeGeometry(0.008, 0.014, 3))} color="steel" position={[0, -0.051, 0.04 + k * 0.026]} rotation={[Math.PI, 0, 0]} cast={false} />
    ))}
  </group>
);

/** A cordless drill pointing down (-Y): the bit tip at the origin, the body upright above it, the handle out to -Z. */
export const Drill: React.FC<{ spin: number }> = ({ spin }) => (
  <group>
    <group rotation={[0, spin, 0]}>
      <Part geom={cyl(0.0022, 0.0022, 0.05, 8)} color="steel" position={[0, 0.025, 0]} />
      {[0, 1, 2].map((k) => <Part key={k} geom={box(0.0005, 0.04, 0.0048)} color="#6d737c" position={[0, 0.025, 0]} rotation={[0, (k * Math.PI) / 3, 0.2]} cast={false} />)}
    </group>
    <Part geom={cyl(0.012, 0.016, 0.03, 16)} color="#3a3d43" position={[0, 0.065, 0]} />
    <Part geom={box(0.06, 0.16, 0.07)} color="yellow" position={[0, 0.16, 0]} />
    <Part geom={box(0.045, 0.05, 0.13)} color="#3a3d43" position={[0, 0.2, -0.095]} />
    <Part geom={box(0.07, 0.09, 0.065)} color="#3a3d43" position={[0, 0.2, -0.185]} />
  </group>
);

/** A paintbrush pointing down (-Y): bristle tips at the origin. */
export const Brush: React.FC = () => (
  <group>
    <Part geom={box(0.06, 0.04, 0.014)} color="#c98a4b" position={[0, 0.02, 0]} />
    <Part geom={box(0.062, 0.02, 0.016)} color="steel" position={[0, 0.05, 0]} />
    <Part geom={box(0.022, 0.13, 0.014)} color="red" position={[0, 0.125, 0]} />
  </group>
);

/** A wood screw along -Y: the tip at the origin, the head at +0.045. */
/** Screw profile: sharp tip, a threaded shank (ridges every 3 mm), then a wide flat head. */
const THREAD: [number, number][] = [[0, 0], [0.0012, 0.004],
  ...Array.from({ length: 11 }, (_, k): [number, number][] => [[0.0034, 0.0055 + k * 0.003], [0.0021, 0.007 + k * 0.003]]).flat(),
  [0.0026, 0.04], [0.0062, 0.043], [0.0062, 0.046], [0, 0.047]];

export const Screw: React.FC<{ spin?: number }> = ({ spin = 0 }) => (
  <group rotation={[0, spin, 0]}>
    <Part geom={lathe("screw2", THREAD, 14)} color="steel" />
    <Part geom={box(0.0085, 0.0012, 0.0012)} color="#4a4f57" position={[0, 0.047, 0]} cast={false} />
    <Part geom={box(0.0012, 0.0012, 0.0085)} color="#4a4f57" position={[0, 0.047, 0]} cast={false} />
  </group>
);

/** A small open box of outdoor screws. */
export const ScrewBox: React.FC = () => (
  <group>
    <Part geom={box(0.14, 0.05, 0.09)} color="#5b83b5" position={[0, 0.025, 0]} tag={{ id: "screwbox", solid: true, restOn: "table" }} />
    <Part geom={box(0.12, 0.006, 0.07)} color="#2e3a52" position={[0, 0.048, 0]} cast={false} />
    {Array.from({ length: 9 }, (_, k) => (
      <group key={k} position={[-0.045 + (k % 5) * 0.022, 0.052, -0.018 + Math.floor(k / 5) * 0.03]} rotation={[Math.PI / 2, 0, k * 0.7]}>
        <Screw />
      </group>
    ))}
  </group>
);

/** A book standing on a shelf: bottom at y = 0. */
export const Book: React.FC<{ w: number; h: number; color: string }> = ({ w, h, color }) => (
  <group>
    <Part geom={box(w, h, 0.16)} color={color} position={[0, h / 2, 0]} />
    <Part geom={box(w + 0.002, h * 0.14, 0.004)} color="#f3e6c8" position={[0, h * 0.72, 0.081]} cast={false} />
  </group>
);

/** A clay pot with a round green plant: bottom at y = 0. */
export const Pot: React.FC<{ r?: number }> = ({ r = 0.06 }) => (
  <group>
    <Part geom={cyl(r, r * 0.75, r * 1.5, 16)} color="#c8643f" position={[0, r * 0.75, 0]} />
    <Part geom={cyl(r * 1.08, r * 1.08, r * 0.3, 16)} color="#b5552f" position={[0, r * 1.45, 0]} />
    <Part geom={geo("potLeaf", () => new THREE.IcosahedronGeometry(1, 1))} color="#5f9444" position={[0, r * 2.2, 0]} scale={r * 1.05} />
  </group>
);

/** An L bracket fixing the shelf top to the fence: one leg on the shelf top (+Z), one up the fence, two screws each. */
export const Bracket: React.FC = () => (
  <group>
    <Part geom={box(0.05, 0.004, 0.07)} color="#8c939c" position={[0, 0, 0.035]} />
    <Part geom={box(0.05, 0.07, 0.004)} color="#8c939c" position={[0, 0.035, 0]} />
    {[0.022, 0.052].map((d) => <Part key={d} geom={cyl(0.005, 0.005, 0.002, 10)} color="#4a4f57" position={[0, 0.003, d]} cast={false} />)}
    {[0.022, 0.052].map((d) => <Part key={-d} geom={cyl(0.005, 0.005, 0.002, 10)} color="#4a4f57" position={[0, d, 0.003]} rotation={[Math.PI / 2, 0, 0]} cast={false} />)}
  </group>
);
