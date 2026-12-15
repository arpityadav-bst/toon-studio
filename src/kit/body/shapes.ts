import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { geo } from "../toon";

/**
 * Rounded geometry for living things. Everything is soft: no box edges, no razor tips. All cached.
 * Convention for every body part: the creature faces +Z, up is +Y.
 */

/** Unit blob: a sphere whose front (+Z) sits at the middle of its texture (u = 0.5), so painted coat marks
 *  (coat.ts) line up with the face. egg > 0 makes the -Y end fatter (a pear), egg < 0 the +Y end; squash pulls
 *  the +Y end flat. Scale it with Part scale={[rx, ry, rz]} to get any egg or ellipsoid. */
export const blob = (egg = 0, squash = 0, seg = 32) =>
  geo(`bblob${egg},${squash},${seg}`, () => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.65), -Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k = 1 - egg * y;
      const ySq = y > 0 ? y * (1 - squash * y * 0.5) : y;
      p.setXYZ(i, p.getX(i) * k, ySq, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  });

/** Tapered capsule from a root sphere (radius r0, centred at the origin) to a tip sphere (radius r1, centred at
 *  len along -Y). Two capsules that share a joint sphere bend around it with no seam or gap, at any angle. */
/** A toon bone along +Y from 0 to len: a slim waist and rounded knobs at both ends (never a sausage or a
 *  capsule). r is the shaft radius; the knobs are about twice as wide. */
export const bone = (len: number, r: number, seg = 18) =>
  geo(`bone${len},${r},${seg}`, () => {
    const k = r * 2, pts: THREE.Vector2[] = [];
    const prof = (t: number) => r + (k - r) * Math.pow(Math.abs(2 * t - 1), 3.2); // wide at the ends, slim waist
    pts.push(new THREE.Vector2(0, -k * 0.15));
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(prof(t), t * len)); }
    pts.push(new THREE.Vector2(0, len + k * 0.15));
    const g = new THREE.LatheGeometry(pts, seg);
    g.computeVertexNormals();
    return g;
  });

export const capsule = (r0: number, r1: number, len: number, seg = 18) =>
  geo(`bcap${r0},${r1},${len},${seg}`, () => {
    const L = Math.max(len, 1e-4);
    const phi = Math.asin(THREE.MathUtils.clamp((r0 - r1) / L, -0.95, 0.95)); // tangent angle of the side line
    const pts: THREE.Vector2[] = [];
    const n = 7;
    // Profile along +Y from the bottom (tip) up to the top (root) so normals face out, then flip to -Y.
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * (Math.PI / 2 - phi);
      pts.push(new THREE.Vector2(Math.max(1e-5, r1 * Math.cos(a)), r1 * Math.sin(a)));
    }
    for (let i = 0; i <= n; i++) {
      const a = -phi + (i / n) * (Math.PI / 2 + phi);
      pts.push(new THREE.Vector2(Math.max(1e-5, r0 * Math.cos(a)), L + r0 * Math.sin(a)));
    }
    const g = new THREE.LatheGeometry(pts, seg);
    return g.translate(0, -L, 0);
  });

/** Pillowy rounded box (palms, soles, beaks of toys): radius as a share of the smallest side, up to 0.5. */
export const pillow = (w: number, h: number, d: number, round = 0.45) =>
  geo(`bpillow${w},${h},${d},${round}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * Math.min(0.49, round)));

/** Rounded cone along +Y from a base radius to a soft tip (pointed ears, beaks, claws, horns). bend leans the
 *  tip toward +Z by that share of the height. */
export const cone = (r: number, h: number, tip = 0.18, bend = 0) =>
  geo(`bcone${r},${h},${tip},${bend}`, () => {
    const pts: THREE.Vector2[] = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const rr = r * ((1 - t) * (1 - tip) + tip * Math.sqrt(Math.max(0, 1 - t * t)));
      pts.push(new THREE.Vector2(Math.max(1e-5, rr), h * t));
    }
    pts.unshift(new THREE.Vector2(1e-5, -r * 0.2));
    const g = new THREE.LatheGeometry(pts, 16);
    if (bend) {
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const t = Math.max(0, p.getY(i) / h);
        p.setZ(i, p.getZ(i) + bend * h * t * t);
      }
      g.computeVertexNormals();
    }
    return g;
  });

/** A soft leaf or feather outline in the XY plane, from the root (origin) along +Y: length, width, how far up
 *  the widest point sits (0..1), and a rounded or pointed tip. Thickness along Z. */
export const petal = (len: number, w: number, thick: number, widest = 0.45, round = 0.6) =>
  geo(`bpetal${len},${w},${thick},${widest},${round}`, () => {
    const s = new THREE.Shape();
    const n = 14;
    const half = (t: number) => {
      const a = t < widest ? Math.sin((t / widest) * Math.PI / 2) : Math.cos(((t - widest) / (1 - widest)) * Math.PI / 2) ** (1 - round * 0.8);
      return (w / 2) * Math.max(0.12, a);
    };
    s.moveTo(0, 0);
    for (let i = 0; i <= n; i++) s.lineTo(half(i / n), (i / n) * len);
    for (let i = n; i >= 0; i--) s.lineTo(-half(i / n), (i / n) * len);
    const b = thick * 0.45;
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
    return g.translate(0, 0, -thick / 2);
  });

/** A fan (fish fins, a tail fin, a bird's tail): a rounded wedge in the XY plane opening along +Y. spread is the
 *  full opening angle; fork > 0 cuts a notch in the middle of the edge (a forked tail). */
export const fan = (len: number, spread: number, thick: number, fork = 0) =>
  geo(`bfan${len},${spread},${thick},${fork}`, () => {
    const s = new THREE.Shape();
    s.moveTo(0, -len * 0.08);
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = -spread / 2 + t * spread;
      const notch = fork * len * Math.max(0, 1 - Math.abs(t - 0.5) * 4);
      const rr = len * (0.82 + 0.18 * Math.sin(t * Math.PI)) - notch;
      s.lineTo(Math.sin(a) * rr, Math.cos(a) * rr);
    }
    s.closePath();
    const b = thick * 0.45;
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
    return g.translate(0, 0, -thick / 2);
  });

/** A point on the surface of an ellipsoid with radii r, at longitude (deg, 0 = +Z front, +90 = +X) and
 *  latitude (deg, +90 = top), with the outward normal there. sink moves the point inward along the normal. */
export const onSurface = (r: [number, number, number], lon: number, lat: number, sink = 0) => {
  const lo = THREE.MathUtils.degToRad(lon), la = THREE.MathUtils.degToRad(lat);
  const u = new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
  const p = new THREE.Vector3(u.x * r[0], u.y * r[1], u.z * r[2]);
  const n = new THREE.Vector3(p.x / (r[0] * r[0]), p.y / (r[1] * r[1]), p.z / (r[2] * r[2])).normalize();
  p.addScaledVector(n, -sink);
  return { pos: p.toArray() as [number, number, number], normal: n };
};

/** The rotation that turns local +Y to point along dir, keeping local +Z as close to `front` as it can. */
export const aim = (dir: THREE.Vector3, front = new THREE.Vector3(0, 0, 1)) => {
  const y = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(y, front);
  if (x.lengthSq() < 1e-6) x = new THREE.Vector3(1, 0, 0);
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
