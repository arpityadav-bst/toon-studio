import React from "react";
import * as THREE from "three";
import { Part, box, cyl, ball, geo } from "../toon";
import { lathe } from "../parts";
import { tileTex, woodTex } from "../paint";

/**
 * Kitchen counter: a counter top at COUNTER_Y (id "counter") over sage cabinets, a tiled backsplash, a window and
 * a shelf with jars. For things that live in a kitchen (a toaster, a kettle, a tap, a coffee machine, a blender).
 * top: "stone" (pale, lets a wooden or metal hero stand out) or "wood" (butcher block).
 */
export const COUNTER_Y = 0.92;
const BACK = -0.62;

const Cabinets: React.FC = () => (
  <group>
    <Part geom={box(3.2, COUNTER_Y - 0.12, 0.58)} color="#8fa98a" position={[0, (COUNTER_Y - 0.12) / 2 + 0.08, BACK + 0.3]} />
    <Part geom={box(3.2, 0.08, 0.52)} color="#5f7560" position={[0, 0.04, BACK + 0.28]} cast={false} />
    {[-1.2, -0.4, 0.4, 1.2].map((x) => (
      <group key={x} position={[x, 0, BACK + 0.6]}>
        <Part geom={box(0.74, COUNTER_Y - 0.26, 0.02)} color="#9db897" position={[0, (COUNTER_Y - 0.26) / 2 + 0.12, 0]} cast={false} />
        <Part geom={box(0.16, 0.022, 0.03)} color="#d8c9a6" position={[0, COUNTER_Y - 0.2, 0.02]} cast={false} />
      </group>
    ))}
  </group>
);

const Shelf: React.FC = () => (
  <group position={[-0.6, 1.62, BACK + 0.04]}>
    <Part geom={box(1.1, 0.035, 0.2)} color="#c08a52" position={[0, 0, 0.1]} />
    {[[-0.38, "#e8b04a", 0.07], [-0.18, "#c8432f", 0.055], [0.04, "#efe6d2", 0.08], [0.3, "#7fa8c9", 0.06]].map(([x, c, r]) => (
      <group key={x as number} position={[x as number, 0.018, 0.1]}>
        <Part geom={lathe(`jar${r}`, [[0, 0], [r as number, 0], [r as number, (r as number) * 1.9], [(r as number) * 0.7, (r as number) * 2.1], [0, (r as number) * 2.1]], 18)} color={c as string} />
        <Part geom={cyl((r as number) * 0.72, (r as number) * 0.72, 0.02, 18)} color="#8a6a44" position={[0, (r as number) * 2.15, 0]} cast={false} />
      </group>
    ))}
  </group>
);

const Plant: React.FC = () => (
  <group position={[1.25, COUNTER_Y, BACK + 0.14]}>
    <Part geom={cyl(0.075, 0.06, 0.13, 20)} color="#c8643f" position={[0, 0.065, 0]} tag={{ id: "kitchen.pot", solid: true }} />
    {[[0, 0.2, 0, 0.09], [-0.06, 0.25, 0.03, 0.07], [0.06, 0.24, -0.02, 0.075], [0, 0.31, 0, 0.06]].map(([x, y, z, r], k) => (
      <Part key={k} geom={ball(r, 12)} color={k % 2 ? "#6f9a52" : "#86b062"} position={[x, y, z]} />
    ))}
  </group>
);

export const KitchenSet: React.FC<{ top?: "stone" | "wood"; counter?: boolean }> = ({ top = "stone", counter = true }) => (
  <group>
    <Part geom={geo("kFloor", () => new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2))} color="#ffffff" map={woodTex("#c49a6c", 81, false)} cast={false} tag={{ id: "ground" }} />
    <Part geom={geo("kWall", () => new THREE.PlaneGeometry(14, 5))} color="#f1e4c8" position={[0, 2.5, BACK]} cast={false} />
    <Part geom={geo("kWallL", () => new THREE.PlaneGeometry(10, 5).rotateY(Math.PI / 2))} color="#e8d8b8" position={[-3.0, 2.5, 4.4]} cast={false} />
    <Part geom={geo("kTiles", () => new THREE.PlaneGeometry(3.2, 0.6))} color="#ffffff" map={tileTex()} position={[0, COUNTER_Y + 0.3, BACK + 0.005]} cast={false} />
    <group position={[0.55, 1.7, BACK + 0.01]}>
      <Part geom={box(1.0, 0.85, 0.04)} color="#f7f4ec" />
      <Part geom={box(0.86, 0.71, 0.03)} color="#bcdcf2" position={[0, 0, 0.02]} />
      <Part geom={box(0.04, 0.71, 0.04)} color="#f7f4ec" position={[0, 0, 0.03]} />
    </group>
    <Shelf />
    {counter ? (
      <group>
        <Cabinets />
        <Part geom={box(3.3, 0.05, 0.66)} color={top === "wood" ? "#ffffff" : "#e4dccd"} map={top === "wood" ? woodTex("#c98a4b", 83, false) : undefined} position={[0, COUNTER_Y - 0.025, BACK + 0.33]} tag={{ id: "counter", solid: true }} />
        <Plant />
      </group>
    ) : null}
  </group>
);
