import * as THREE from "three";
import { geo } from "./toon";

/**
 * Parts library (AST-05): compose any hero from these, all cached and ink-friendly (soft bevels, modest
 * segment counts). Sizes are in metres at table-top scale (SUB-06): a hero is about 0.1 to 1 m.
 */

/** Spur gear lying in the XZ plane (axis +Y): teeth, radius to the pitch circle, thickness. */
export const gear = (teeth: number, r: number, thick: number, hole = r * 0.25) =>
  geo(`gear${teeth},${r},${thick},${hole}`, () => {
    const s = new THREE.Shape();
    const tooth = (Math.PI * 2) / teeth;
    const rOut = r * 1.08, rIn = r * 0.9;
    for (let i = 0; i < teeth; i++) {
      const a = i * tooth;
      const pts: [number, number][] = [[rIn, a], [rOut, a + tooth * 0.18], [rOut, a + tooth * 0.42], [rIn, a + tooth * 0.6]];
      pts.forEach(([rr, aa], k) => {
        const x = rr * Math.cos(aa), y = rr * Math.sin(aa);
        if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y);
      });
    }
    s.closePath();
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, Math.PI * 2, true);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.15, bevelThickness: thick * 0.15, bevelSegments: 1 });
    g.translate(0, 0, -thick / 2).rotateX(-Math.PI / 2);
    return g;
  });

/** Lathe (turned) part around +Y from a profile of [radius, height] points: bottles, bells, pistons, bowls.
 *  arc below 2 pi leaves it open: a cut-away shell (draw it with side DoubleSide) that keeps its ink outline. */
export const lathe = (key: string, profile: [number, number][], seg = 32, arc = Math.PI * 2) =>
  geo(`lathe${key},${seg},${arc}`, () => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg, 0, arc));

/** Tube along fixed points (wires, hoses, rods), smooth Catmull-Rom path. Cached by key: for a line that moves
 *  (fishing line, kite string, a vibrating string) use <Rope> from mech.tsx. */
export const tube = (key: string, pts: [number, number, number][], r: number, seg = 48) =>
  geo(`tube${key}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8, false));

/** Flat blade or fin: an extruded outline in the XY plane (propellers, fan blades, fins, leaves). */
export const blade = (key: string, outline: [number, number][], thick: number) =>
  geo(`blade${key}`, () => {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.4, bevelThickness: thick * 0.4, bevelSegments: 1 });
    return g.translate(0, 0, -thick / 2);
  });

/** Ring or tyre around +Y. */
export const torus = (r: number, tube: number, arc = Math.PI * 2, seg = 48) =>
  geo(`torus${r},${tube},${arc},${seg}`, () => new THREE.TorusGeometry(r, tube, 10, seg, arc).rotateX(Math.PI / 2));

/** Coil spring along +Y. */
export const helix = (r: number, wire: number, turns: number, height: number) =>
  geo(`helix${r},${wire},${turns},${height}`, () => {
    const pts: THREE.Vector3[] = [];
    const n = Math.ceil(turns * 24);
    for (let i = 0; i <= n; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(new THREE.Vector3(r * Math.cos(a), (i / n) * height, r * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire, 6, false);
  });

/** Any extruded outline (brackets, signs, shelves with cut-outs). Depth along +Z, centred. */
export const extrude = (key: string, outline: [number, number][], depth: number, bevel = depth * 0.08) =>
  geo(`extrude${key}`, () => {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
    return g.translate(0, 0, -depth / 2);
  });

/** Gear train helper (ACC-02): the angle of a driven gear from the driver's angle, by tooth ratio, opposite sense. */
export const meshAngle = (driverAngle: number, driverTeeth: number, drivenTeeth: number, phase = 0) =>
  -driverAngle * (driverTeeth / drivenTeeth) + phase;
