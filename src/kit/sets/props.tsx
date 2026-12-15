import React from "react";
import * as THREE from "three";
import { Part, box, cyl, geo } from "../toon";

type V3 = [number, number, number];

/** Red Adirondack chair: slatted seat, fanned back slats, wide arms. */
export const Chair: React.FC<{ position: V3; turn: number }> = ({ position, turn }) => {
  const red = "#c8432f";
  const dark = "#a5321f";
  return (
    <group position={position} rotation={[0, turn, 0]}>
      {[-0.22, -0.11, 0, 0.11, 0.22].map((x) => (
        <Part key={x} geom={box(0.09, 0.03, 0.55)} color={red} position={[x, 0.38, 0]} rotation={[-0.12, 0, 0]} />
      ))}
      {[-0.2, -0.1, 0, 0.1, 0.2].map((x, k) => (
        <Part key={k} geom={box(0.085, 0.85 - Math.abs(x) * 0.8, 0.03)} color={red} position={[x * 1.1, 0.78, -0.3]} rotation={[-0.35, 0, -x * 0.5]} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Part geom={box(0.12, 0.03, 0.6)} color={red} position={[s * 0.33, 0.6, 0.02]} />
          <Part geom={box(0.05, 0.6, 0.05)} color={dark} position={[s * 0.33, 0.3, 0.25]} />
          <Part geom={box(0.05, 0.45, 0.05)} color={dark} position={[s * 0.3, 0.22, -0.22]} />
        </group>
      ))}
    </group>
  );
};

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

/** A round green bush with pink and white flower dots. */
export const FlowerBush: React.FC<{ position: V3; r: number; seed: number }> = ({ position, r, seed }) => {
  const rand = rng(seed * 977);
  const flowers = Array.from({ length: 18 }, () => {
    const a = rand() * Math.PI * 2;
    const e = rand() * 1.1;
    return { p: [Math.cos(a) * Math.cos(e) * r, r * 0.85 + Math.sin(e) * r * 0.85, Math.sin(a) * Math.cos(e) * r * 0.7 + r * 0.25] as V3, c: rand() < 0.7 ? "#e9739b" : "#fff4f0" };
  });
  return (
    <group position={position}>
      <Part geom={geo("bush", () => new THREE.IcosahedronGeometry(1, 2))} color={seed % 2 ? "#4f9a3c" : "#5aa846"} position={[0, r * 0.85, 0]} scale={[r, r * 0.85, r * 0.75]} />
      {flowers.map((f, k) => (
        <mesh key={k} position={f.p} geometry={geo("petal", () => new THREE.IcosahedronGeometry(0.032, 0))}>
          <meshToonMaterial color={f.c} />
        </mesh>
      ))}
    </group>
  );
};

/** Grey radio transmitter lying on the table: body, two gimbal sticks, antenna, small screen. */
export const Remote: React.FC<{ position: V3; turn: number }> = ({ position, turn }) => (
  <group position={position} rotation={[0, turn, 0]}>
    <Part geom={box(0.2, 0.035, 0.11)} color="#7d838c" position={[0, 0.0175, 0]} />
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.06, 0.035, 0.005]}>
        <Part geom={cyl(0.022, 0.022, 0.006, 20)} color="#4a4f57" />
        <Part geom={cyl(0.004, 0.004, 0.03, 8)} color="#3a3d43" position={[0, 0.015, 0]} />
        <Part geom={geo("stickTop", () => new THREE.SphereGeometry(0.007, 12, 8))} color="#2e3035" position={[0, 0.031, 0]} />
      </group>
    ))}
    <Part geom={box(0.05, 0.004, 0.032)} color="#2e4b5e" position={[0, 0.037, -0.03]} />
    <Part geom={cyl(0.005, 0.006, 0.1, 8)} color="#3a3d43" position={[0.08, 0.06, -0.05]} rotation={[-0.5, 0, 0]} />
  </group>
);
