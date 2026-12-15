import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Part } from "./toon";
import { col } from "./style";

/**
 * Mechanism helpers (SUB-08, ACC-02, MOT-04): linked angles, a crank, a moving line and a spin blur. Drive every
 * linked part from ONE value computed from the frame, so they can never drift apart.
 */
type V3 = [number, number, number];

/** Chain or belt drive (bicycle, timing belt): both wheels turn the SAME way, scaled by teeth (or radius).
 *  For gears that mesh directly use meshAngle in parts.ts (opposite way). */
export const beltAngle = (driverAngle: number, driverTeeth: number, drivenTeeth: number, phase = 0) =>
  driverAngle * (driverTeeth / drivenTeeth) + phase;

/**
 * Crank and slider (engine piston, pump, sewing machine): crank angle a (radians, 0 = pin at the top), crank
 * radius r, rod length l, the slider moving along +Y above the crank centre. Returns the pin position [x, y],
 * the slider height, and the rod tilt (a rod hanging down -Y from a pivot at the slider: rotate it by +tilt about Z).
 */
export const crank = (a: number, r: number, l: number) => {
  const x = r * Math.sin(a), y = r * Math.cos(a);
  return { pin: [x, y] as [number, number], slide: y + Math.sqrt(l * l - x * x), tilt: Math.asin(x / l) };
};

/** A line whose shape changes every frame (fishing line, kite string, a plucked string, a cable, a tendon): rebuilt
 *  from its points each frame and disposed, never cached. The probe fails it wherever it crosses a part: list the
 *  exact ids its ends are fixed to in touch. */
export const Rope: React.FC<{ points: V3[]; r?: number; color?: string; seg?: number; id?: string; touch?: string[] }> = ({ points, r = 0.0015, color = "#2a1d16", seg = 32, id = "rope", touch }) => {
  const key = JSON.stringify(points);
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 6, false), [key, r, seg]);
  useEffect(() => () => g.dispose(), [g]);
  return <Part geom={g} color={color} cast={false} tag={{ id, touch, overlay: true }} />;
};

/**
 * Motion-blur disc for blades too fast to draw (props, fans, wheels with spokes): a pale ring in the XZ plane.
 * Fade the blades out and this in as speed rises (amount 0..1), and tag the blades { spin, blades, blur: true }.
 * It is drawn without depth writes, so the ink pass never outlines it. opacity is its strength at amount 1.
 */
export const SpinBlur: React.FC<{ r: number; inner?: number; amount: number; color?: string; position?: V3; opacity?: number }> = ({ r, inner = r * 0.14, amount, color = "#ffffff", position, opacity = 0.18 }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: col(color), transparent: true, depthWrite: false, side: THREE.DoubleSide }), [color]);
  const geom = useMemo(() => new THREE.RingGeometry(inner, r, 48).rotateX(-Math.PI / 2), [inner, r]);
  useEffect(() => () => { mat.dispose(); geom.dispose(); }, [mat, geom]);
  if (amount <= 0.001) return null;
  mat.opacity = opacity * Math.min(1, amount);
  return <mesh geometry={geom} material={mat} position={position} />;
};
