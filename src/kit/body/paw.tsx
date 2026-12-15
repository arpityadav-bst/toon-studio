import React from "react";
import * as THREE from "three";
import { Part, ball } from "../toon";
import { capsule, cone, pillow } from "./shapes";
import { palmBox, pawSegs, type PawSpec, type Seg } from "./digits";

/**
 * A paw, foot or hand: a pillowy palm and jointed digits from digits.ts (same frame: wrist at the origin, the
 * palm reaching along +Z, its gripping side facing -Y). Pads sit on the palm side, nails or claws on the tips.
 * Tags: <id>.palm, <id>.f1 .. <id>.fN (in the spec's order), <id>.thumb; later segments <id>.f1.s1 ... touch: the
 * exact id of the limb segment the paw hangs from (the palm and each digit root pivot against it).
 */
export type PawLook = {
  color: string;
  pad?: string; // pad colour; leave out for no pads (a human hand)
  palmColor?: string; // the gripping side of a hand, if it differs
  tips?: "claw" | "nail" | "none";
  tipColor?: string;
};

export const PAW_ROUND = 0.45; // the palm's corner rounding (shared with the joint check)

/** A group placed by position and quaternion (Part itself takes Euler rotations only). */
export const At: React.FC<{ p: THREE.Vector3 | [number, number, number]; q: THREE.Quaternion | [number, number, number, number]; children: React.ReactNode }> = ({ p, q, children }) => (
  <group position={Array.isArray(p) ? p : p.toArray()} quaternion={Array.isArray(q) ? new THREE.Quaternion(...q) : q}>{children}</group>
);

const DOWN = new THREE.Vector3(0, -1, 0), VENTRAL = new THREE.Vector3(0, 0, -1), DORSAL = new THREE.Vector3(0, 0, 1);

const Tip: React.FC<{ s: Seg; look: PawLook; on: string; tip?: PawLook["tips"] }> = ({ s, look, on, tip }) => {
  const tips = tip ?? look.tips;
  // pads, claws and nails are solid: tested against everything but the digit they sit on
  const q = new THREE.Quaternion(...s.quat);
  const dir = DOWN.clone().applyQuaternion(q), ven = VENTRAL.clone().applyQuaternion(q), dor = DORSAL.clone().applyQuaternion(q);
  const r = s.r1;
  const out: React.ReactNode[] = [];
  if (look.pad) {
    const p = s.b.clone().addScaledVector(ven, r * 0.7).addScaledVector(dir, -r * 0.15);
    out.push(<At key="pad" p={p} q={q}><Part geom={ball(1, 14)} color={look.pad} scale={[r * 0.78, r * 0.8, r * 0.4]} cast={false} tag={{ id: `${on}.pad`, touch: [on] }} /></At>);
  }
  if (tips === "claw") {
    const p = s.b.clone().addScaledVector(dir, r * 0.62).addScaledVector(dor, r * 0.12);
    const qc = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI + 0.35));
    out.push(<At key="claw" p={p} q={qc}><Part geom={cone(r * 0.42, r * 0.85, 0.25, -0.35)} color={look.tipColor ?? "#efe3c8"} cast={false} tag={{ id: `${on}.claw`, touch: [on] }} /></At>);
  }
  if (tips === "nail") {
    const p = s.b.clone().addScaledVector(dor, r * 0.72).addScaledVector(dir, r * 0.1);
    out.push(<At key="nail" p={p} q={q}><Part geom={ball(1, 14)} color={look.tipColor ?? "#f6d6c4"} scale={[r * 0.72, r * 0.85, r * 0.36]} cast={false} tag={{ id: `${on}.nail`, touch: [on] }} /></At>);
  }
  return <>{out}</>;
};

/** Mirror a paw spec left to right (a left hand from a right one). */
export const mirrorPaw = (p: PawSpec): PawSpec => {
  const m = (d: PawSpec["digits"][number]) => ({ ...d, at: [-d.at[0], d.at[1], d.at[2]] as [number, number, number], yaw: -d.yaw, roll: -(d.roll ?? 0), splay: -(d.splay ?? 0), close: d.close ? { ...d.close, yaw: -(d.close.yaw ?? 0) } : undefined });
  return { ...p, digits: p.digits.map(m), thumb: p.thumb ? m(p.thumb) : undefined };
};

export const Paw: React.FC<{ spec: PawSpec; look: PawLook; curl?: number | number[]; id: string; touch?: string[] }> = ({ spec, look, curl = 0, id, touch }) => {
  const { c, h } = palmBox(spec);
  const segs = pawSegs(spec, curl);
  const nDig = spec.digits.length;
  return (
    <group>
      <Part geom={pillow(h.x * 2, h.y * 2, h.z * 2, PAW_ROUND)} color={look.color} position={c.toArray()} tag={{ id: `${id}.palm`, touch }} />
      {look.palmColor ? (
        <Part geom={pillow(h.x * 1.8, h.y * 0.6, h.z * 1.7, PAW_ROUND)} color={look.palmColor} position={[c.x, c.y - h.y * 0.45, c.z]} cast={false} />
      ) : null}
      {look.pad ? (
        <Part geom={ball(1, 18)} color={look.pad} position={[c.x, c.y - h.y * 0.72, c.z + h.z * 0.12]} scale={[h.x * 0.62, h.y * 0.42, h.z * 0.55]} cast={false} />
      ) : null}
      {segs.map((digit, i) => {
        const did = i < nDig ? `${id}.f${i + 1}` : `${id}.thumb`;
        return (
          <group key={i}>
            {digit.map((s, k) => (
              <At key={k} p={s.pos} q={s.quat}>
                <Part geom={capsule(s.r0, s.r1, s.len, 14)} color={look.color} tag={{ id: k === 0 ? did : `${did}.s${k}`, touch: k === 0 ? [`${id}.palm`, ...(touch ?? [])] : [k === 1 ? did : `${did}.s${k - 1}`] }} />
              </At>
            ))}
            <Tip s={digit[digit.length - 1]} look={look} tip={(i < nDig ? spec.digits[i] : spec.thumb)?.tip} on={digit.length === 1 ? did : `${did}.s${digit.length - 1}`} />
          </group>
        );
      })}
    </group>
  );
};
