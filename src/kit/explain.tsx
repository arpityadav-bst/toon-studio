import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Part, geo } from "./toon";
import { col } from "./style";
import { NOINK } from "./post/ink";
import { tube } from "./parts";
import { fontsLoaded } from "./fonts";
import { CLEAR } from "./shots";
import { fade } from "./motion";

/**
 * The explain layer in 3D (CAP-04): spin arrows, rings, straight arrows and pinned labels. All flat colour, all
 * scaled by `r` so they work on a fan, a wheel or a whole boat. Directions come from the facts (ACC-02):
 * dir +1 = counter-clockwise seen from above (+Y), -1 = clockwise.
 */

/** Curved arrow around +Y: an arc and a flat head. turn rotates it (radians) so it can travel with the spin. */
export const SpinArrow: React.FC<{ r: number; dir: 1 | -1; turn?: number; color?: string; arc?: number; tubeR?: number }> = ({ r, dir, turn = 0, color, arc = Math.PI * 1.35, tubeR }) => {
  const t = tubeR ?? r * 0.04; // a diagram ring: drawn over the hero on purpose, so the probe leaves it out
  color = color ?? (dir === -1 ? "blue" : "red"); // house code (docs/LOOK.md): blue clockwise, red counter-clockwise
  return (
    <group rotation={[0, turn * dir, 0]} scale={[1, 1, -dir]}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Part geom={geo(`arc${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 56, arc))} color={col(color)} cast={false} />
      </group>
      <group position={[Math.cos(arc) * r, 0, Math.sin(arc) * r]} rotation={[0, Math.PI / 2 - arc, 0]}>
        <Part geom={geo(`head${t}`, () => new THREE.ConeGeometry(t * 3.4, t * 7, 3))} color={col(color)} rotation={[0, 0, Math.PI / 2]} cast={false} />
      </group>
    </group>
  );
};

/** Straight arrow from a to b (forces, flow direction, "this way"). grow 0..1 draws it out from a (nothing at 0).
 *  The probe fails it wherever it crosses a part: route it around, or list the part it starts on in touch. */
export const Arrow: React.FC<{ from: [number, number, number]; to: [number, number, number]; r?: number; color?: string; grow?: number; id?: string; touch?: string[] }> = ({ from, to, r = 0.006, color = "red", grow = 1, id = "arrow", touch }) => {
  if (grow <= 0.02) return null;
  const tag = grow >= 0.6 ? { id, touch, overlay: true } : undefined; // checked once mostly drawn: it grows out of a part
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b) * Math.max(0.001, grow);
  const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const head = Math.min(len * 0.4, r * 7);
  return (
    <group position={from} quaternion={q}>
      <Part geom={geo(`shaft${r}`, () => new THREE.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0))} color={col(color)} scale={[1, Math.max(0.0001, len - head), 1]} cast={false} tag={tag} />
      <Part geom={geo(`ahead${r}`, () => new THREE.ConeGeometry(r * 3, 1, 12).translate(0, 0.5, 0))} color={col(color)} position={[0, len - head, 0]} scale={[1, head, 1]} cast={false} />
    </group>
  );
};

/** Ring on the ground plane around something (the reference's big red yaw ring is SpinArrow; this is a plain halo). */
export const Halo: React.FC<{ r: number; color?: string; t?: number }> = ({ r, color = "yellow", t }) => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    <Part geom={geo(`halo${r},${t}`, () => new THREE.TorusGeometry(r, t ?? r * 0.03, 8, 64))} color={col(color)} cast={false} />
  </group>
);

/**
 * A pill label that stays the same size on screen whatever the camera distance (CAP-05): px is its height in
 * pixels on a 1920-tall frame. Drawn on top of everything, never inked.
 */
/** Safe area for labels, as fractions of the frame: margins, and the line labels stay above (captions sit at 0.66). */
const SAFE = { top: CLEAR.top, side: CLEAR.side, aboveCaptions: CLEAR.bottom };

export const Label: React.FC<{ text: string; position: [number, number, number]; px?: number; opacity?: number }> = ({ text, position, px = 100, opacity = 1 }) => {
  const fov = useThree((st) => (st.camera as THREE.PerspectiveCamera).fov ?? 38);
  // Canvas text must wait for the bundled font, or a label drawn on a render tab's first frame keeps the fallback.
  const [fontOk, setFontOk] = useState(() => document.fonts.check("900 96px Nunito"));
  useEffect(() => {
    if (fontOk) return;
    const h = delayRender("label font");
    fontsLoaded().then(() => { setFontOk(true); continueRender(h); });
  }, [fontOk]);
  const sprite = useMemo(() => {
    const c = document.createElement("canvas");
    const g = c.getContext("2d")!;
    const fs = 96;
    g.font = `900 ${fs}px Nunito, sans-serif`;
    const w = Math.ceil(g.measureText(text).width) + fs;
    c.width = w; c.height = fs * 1.6;
    g.font = `900 ${fs}px Nunito, sans-serif`;
    g.fillStyle = "#ffffff"; g.strokeStyle = "#2a1d16"; g.lineWidth = 10;
    const rr = c.height / 2;
    g.beginPath(); g.roundRect(6, 6, w - 12, c.height - 12, rr - 6); g.fill(); g.stroke();
    g.fillStyle = "#2a1d16"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, c.height / 2 + fs * 0.05);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false, transparent: true, sizeAttenuation: false }));
    s.renderOrder = 10;
    s.layers.set(NOINK);
    s.userData.aspect = w / c.height;
    // Keep the whole pill inside the safe area and above the caption band (CAP-05): shift the sprite's anchor
    // just before it is drawn, from where it actually projects with this frame's camera.
    const v = new THREE.Vector3();
    s.onBeforeRender = (_r, _s, cam) => {
      s.center.set(0.5, 0.5);
      v.setFromMatrixPosition(s.matrixWorld).project(cam);
      if (v.z > 1) return;
      const P = (cam as THREE.PerspectiveCamera).projectionMatrix.elements;
      const wN = s.scale.x * P[0], hN = s.scale.y * P[5]; // the pill's size in NDC (sizeAttenuation off)
      const top = 1 - 2 * SAFE.top - hN / 2, bottom = 1 - 2 * SAFE.aboveCaptions + hN / 2;
      const side = 1 - 2 * SAFE.side - wN / 2;
      const x = Math.min(side, Math.max(-side, v.x)), y = Math.min(top, Math.max(bottom, v.y));
      s.center.set(0.5 - (x - v.x) / wN, 0.5 - (y - v.y) / hN);
    };
    return s;
  }, [text, fontOk]);
  (sprite.material as THREE.SpriteMaterial).opacity = opacity;
  const size = (px / 1920) * 2 * Math.tan((fov * Math.PI) / 360);
  sprite.scale.set(size * sprite.userData.aspect, size, 1);
  return <primitive object={sprite} position={position} dispose={null} />;
};

/** A line from a label to its part (thin ink tube). */
export const Leader: React.FC<{ from: [number, number, number]; to: [number, number, number]; r?: number }> = ({ from, to, r = 0.0015 }) => (
  <Part geom={tube(`lead${from}${to}${r}`, [from, to], r, 2)} color="#2a1d16" cast={false} />
);

/**
 * A label shown while its part is talked about: from the frame of the word that names it (`from`) until the next
 * thing takes over (`to`), pinned at `at`, fading in over fin frames and out over fout (0 = a hard cut). Give each
 * a ding at `from` (cues.ts dings). One label on screen at a time where they would overlap.
 */
export type Callout = { text: string; from: number; to: number; at: [number, number, number]; point?: [number, number, number]; px?: number; fin?: number; fout?: number };
/** Pills sit BESIDE what they name, never on it: give `point` (the part) and put `at` off to the side, in clear air
 *  (about one part-width away); a thin leader runs from the pill toward the part and stops just short of it. */
export const Callouts: React.FC<{ list: Callout[] }> = ({ list }) => {
  const f = useCurrentFrame();
  return (
    <group>
      {list.map((c, i) => {
        const o = fade(f, c.from, c.to, c.fin ?? 5, c.fout ?? 5);
        if (o <= 0) return null;
        const end = c.point && c.point.map((v, k) => c.at[k] + (v - c.at[k]) * 0.85 * Math.min(1, o * 1.4)) as [number, number, number];
        return (
          <group key={i}>
            <Label text={c.text} position={c.at} px={c.px} opacity={o} />
            {end && <Leader from={c.at} to={end} r={0.0012} />}
          </group>
        );
      })}
    </group>
  );
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/**
 * Light the active part (the part the voice is on): its colour mixed half way to a warm light, so it reads as lit
 * in any palette. White, the colour under a painted map, becomes #ffe7b8. k 0..1 (or true / false) fades it.
 */
export const lit = (color: string, k: number | boolean = 1) => {
  const t = 0.5 * Math.min(1, Math.max(0, Number(k)));
  const c = col(color);
  if (!t || !/^#[0-9a-f]{6}$/i.test(c)) return c;
  const a = hex(c), b = hex("#ffcf71");
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

/** Something that gives off light: a flame, a spark, a hot coil, an LED. Unlit (toon shading turns fire a dull
 *  brown), no ink line, no shadow, and never solid to the probe. Scale and flicker it from the frame. */
const glowMats = new Map<string, THREE.MeshBasicMaterial>();
export const Glow: React.FC<{ geom: THREE.BufferGeometry; color: string; opacity?: number; position?: [number, number, number]; scale?: number | [number, number, number] }> = ({ geom, color, opacity = 1, position, scale }) => {
  const key = `${color},${opacity}`;
  let m = glowMats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: col(color), transparent: opacity < 1, opacity, toneMapped: false, depthWrite: opacity >= 1 }); glowMats.set(key, m); }
  const ref = React.useRef<THREE.Mesh>(null);
  useEffect(() => { ref.current?.layers.set(NOINK); }, []);
  return <mesh ref={ref} geometry={geom} material={m} position={position} scale={scale} />;
};
