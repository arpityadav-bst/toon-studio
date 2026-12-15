import React from "react";
import * as THREE from "three";
import { Part, ball } from "../toon";
import { blob, cone, onSurface, aim } from "./shapes";
import { coat, type Mark } from "./coat";
import { At } from "./paw";

/**
 * A creature head, centred at the origin, facing +Z. A painted round skull (patches, stripes and blush are in
 * its texture, coat.ts), big friendly eyes with a highlight, a muzzle or a beak, a nose, a jaw that opens, and
 * ears of five kinds. Tags: <id>.head (the skull) and <id>.head.<part>.
 */
export type EarKind = "round" | "pointed" | "floppy" | "long" | "none";
export type HeadSpec = {
  r: [number, number, number]; // skull radii (m)
  color: string;
  marks?: Mark[];
  egg?: number; // > 0 fuller cheeks and jowls (a bear), < 0 a domed crown
  snout?: { len: number; w: number; h: number; y?: number; color?: string; marks?: Mark[] }; // len: how far it sticks out
  nose?: { color: string; size: number };
  beak?: { len: number; w: number; color: string; y?: number };
  eyes: { size: number; lon: number; lat: number; style?: "bead" | "toon"; iris?: string; tall?: number };
  ears?: { kind: EarKind; size: number; lon: number; lat: number; color?: string; inner?: string; tilt?: number }; // tilt > 0 splays the tips outward
  mouth?: string; // the inside of the mouth, seen when the jaw opens
  tongue?: string; // a tongue that shows a little (a happy dog)
};
export type HeadMotion = { blink?: number; twitch?: number | [number, number]; chew?: number };

const INK = "#231a16";

const Eye: React.FC<{ s: HeadSpec["eyes"]; blink: number; id: string }> = ({ s, blink, id }) => {
  const k = s.size, tall = s.tall ?? 1.12;
  const shut = Math.max(0.08, 1 - 0.92 * blink);
  // nearly shut, a squashed eye reads as a hollow ring: draw a closed lid, a soft dark curve, instead
  if (blink > 0.7) return <Part geom={blob(0, 0.6)} color={INK} position={[0, -k * 0.1, k * 0.32]} scale={[k * 0.95, k * 0.16, k * 0.3]} cast={false} />;
  return (
    <group scale={[1, shut, 1]}>
      {s.style === "toon" ? (
        <>
          <Part geom={blob()} color="#fbf8f0" scale={[k, k * tall, k * 0.5]} cast={false} tag={{ id: `${id}.white`, solid: false }} />
          <Part geom={blob()} color={s.iris ?? "#3a2a20"} position={[0, -k * 0.05, k * 0.28]} scale={[k * 0.66, k * 0.72 * tall, k * 0.3]} cast={false} />
          <Part geom={ball(1, 14)} color={INK} position={[0, -k * 0.05, k * 0.4]} scale={[k * 0.36, k * 0.42 * tall, k * 0.2]} cast={false} />
        </>
      ) : (
        <Part geom={blob()} color={s.iris ?? INK} scale={[k, k * tall, k * 0.62]} cast={false} tag={{ id, solid: false }} />
      )}
      {blink < 0.5 ? <Part geom={ball(1, 10)} color="#ffffff" position={[-k * 0.24, k * 0.34, k * (s.style === "toon" ? 0.5 : 0.55)]} scale={k * 0.27} cast={false} /> : null}
    </group>
  );
};

const Ear: React.FC<{ e: NonNullable<HeadSpec["ears"]>; r: HeadSpec["r"]; side: 1 | -1; twitch: number; color: string; id: string; touch: string[] }> = ({ e, r, side, twitch, color, id, touch }) => {
  const sz = e.size, c = e.color ?? color, inner = e.inner ?? c;
  const { pos, normal } = onSurface(r, side * e.lon, e.lat, sz * 0.18);
  const tag = { id, touch };
  if (e.kind === "floppy") {
    const dir = new THREE.Vector3(side * 0.42, -1, 0.12);
    const q = aim(dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), side * (0.15 + twitch)));
    return (
      <At p={pos} q={q}>
        <Part geom={blob(-0.25)} color={c} position={[side * sz * 0.1, sz * 0.78, 0]} scale={[sz * 0.24, sz * 0.95, sz * 0.52]} tag={tag} />
      </At>
    );
  }
  const up = new THREE.Vector3(0, 1, 0);
  const lean = e.kind === "long" ? 1.4 : e.kind === "pointed" ? 0.9 : 0.35;
  const dir = normal.clone().add(up.multiplyScalar(lean)).normalize();
  const q = aim(dir).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-twitch * 0.5, 0, -side * ((e.tilt ?? 0) + Math.abs(twitch)))));
  if (e.kind === "round") {
    return (
      <At p={pos} q={q}>
        <Part geom={blob()} color={c} position={[0, sz * 0.62, 0]} scale={[sz, sz * 0.92, sz * 0.42]} tag={tag} />
        <Part geom={blob()} color={inner} position={[0, sz * 0.6, sz * 0.2]} scale={[sz * 0.6, sz * 0.55, sz * 0.25]} cast={false} />
      </At>
    );
  }
  if (e.kind === "long") {
    return (
      <At p={pos} q={q}>
        <Part geom={blob(0.25)} color={c} position={[0, sz * 1.15, 0]} scale={[sz * 0.36, sz * 1.25, sz * 0.2]} tag={tag} />
        <Part geom={blob(0.25)} color={inner} position={[0, sz * 1.12, sz * 0.1]} scale={[sz * 0.22, sz * 1.0, sz * 0.13]} cast={false} />
      </At>
    );
  }
  return (
    <At p={pos} q={q}>
      <Part geom={cone(sz * 0.62, sz * 1.35, 0.3)} color={c} scale={[1, 1, 0.5]} tag={tag} />
      <Part geom={cone(sz * 0.4, sz * 1.0, 0.3)} color={inner} position={[0, sz * 0.12, sz * 0.14]} scale={[1, 1, 0.38]} cast={false} />
    </At>
  );
};

export const Head: React.FC<{ spec: HeadSpec; motion?: HeadMotion; id: string; touch?: string[] }> = ({ spec, motion = {}, id, touch = [] }) => {
  const { r } = spec;
  const hid = `${id}.head`;
  const tw = motion.twitch ?? 0;
  const [twL, twR] = Array.isArray(tw) ? tw : [0, tw];
  const jaw = motion.chew ?? 0;
  const sn = spec.snout;
  const sy = sn?.y ?? -r[1] * 0.3;
  const zFace = (y: number) => r[2] * Math.sqrt(Math.max(0, 1 - (y / r[1]) ** 2));
  const depth = sn ? sn.len + r[2] * 0.4 : 0;
  const front = sn ? zFace(sy) + sn.len : zFace(sy);
  const sz = front - depth; // snout centre z
  const eye = spec.eyes;
  return (
    <group>
      <Part geom={blob(spec.egg ?? 0)} color="#ffffff" map={coat(spec.color, spec.marks)} scale={r} tag={{ id: hid, hero: true, touch }} />
      {([-1, 1] as const).map((s) => {
        const { pos, normal } = onSurface(r, s * eye.lon, eye.lat, eye.size * 0.3);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        return <At key={s} p={pos} q={q}><Eye s={eye} blink={motion.blink ?? 0} id={`${hid}.eye.${s < 0 ? "r" : "l"}`} /></At>;
      })}
      {spec.ears && spec.ears.kind !== "none"
        ? ([-1, 1] as const).map((s) => <Ear key={s} e={spec.ears!} r={r} side={s} twitch={s < 0 ? twR : twL} color={spec.color} id={`${hid}.ear.${s < 0 ? "r" : "l"}`} touch={[hid]} />)
        : null}
      {sn ? (
        <>
          <Part geom={blob(0.15)} color="#ffffff" map={coat(sn.color ?? spec.color, sn.marks)} position={[0, sy, sz]} scale={[sn.w, sn.h, depth]} tag={{ id: `${hid}.snout`, touch }} />
          <group position={[0, sy - sn.h * 0.25, sz - depth * 0.3]} rotation={[jaw * 0.32, 0, 0]}>
            <Part geom={blob()} color={sn.color ?? spec.color} position={[0, -sn.h * 0.5, depth * 0.3 + depth * 0.05]} scale={[sn.w * 0.62, sn.h * 0.48, depth * 0.72]} tag={{ id: `${hid}.jaw`, touch: [hid, `${hid}.snout`, ...touch] }} />
          </group>
          <Part geom={blob()} color={spec.mouth ?? "#7a2f2a"} position={[0, sy - sn.h * 0.5, sz + depth * 0.1]} scale={[sn.w * 0.55, sn.h * 0.42, depth * 0.78]} cast={false} />
          {spec.tongue ? <Part geom={blob()} color={spec.tongue} position={[sn.w * 0.12, sy - sn.h * 0.78, sz + depth * 0.62]} rotation={[0.5, 0, 0]} scale={[sn.w * 0.3, sn.h * 0.14, depth * 0.36]} cast={false} /> : null}
          {spec.nose ? <Part geom={blob(-0.35)} color={spec.nose.color} position={[0, sy + sn.h * 0.42, front - spec.nose.size * 0.35]} scale={[spec.nose.size * 1.3, spec.nose.size * 0.85, spec.nose.size * 0.8]} tag={{ id: `${hid}.nose` }} /> : null}
        </>
      ) : null}
      {!sn && spec.nose ? <Part geom={blob(-0.35)} color={spec.nose.color} position={[0, sy + r[1] * 0.12, zFace(sy + r[1] * 0.12) - spec.nose.size * 0.2]} scale={[spec.nose.size * 1.3, spec.nose.size * 0.85, spec.nose.size * 0.8]} tag={{ id: `${hid}.nose` }} /> : null}
      {spec.beak ? (() => {
        const b = spec.beak, by = b.y ?? -r[1] * 0.12, bz = zFace(by) - b.len * 0.25;
        return (
          <group position={[0, by, bz]}>
            <Part geom={cone(b.w, b.len, 0.3, -0.18)} color={b.color} rotation={[Math.PI / 2, 0, 0]} position={[0, b.w * 0.18, 0]} scale={[1, 1, 0.62]} tag={{ id: `${hid}.beak` }} />
            <group rotation={[jaw * 0.45, 0, 0]}>
              <Part geom={cone(b.w * 0.78, b.len * 0.72, 0.3)} color={b.color} rotation={[Math.PI / 2, 0, 0]} position={[0, -b.w * 0.3, 0]} scale={[1, 1, 0.45]} tag={{ id: `${hid}.beak.lower`, touch: [hid, `${hid}.beak`] }} />
            </group>
          </group>
        );
      })() : null}
    </group>
  );
};
