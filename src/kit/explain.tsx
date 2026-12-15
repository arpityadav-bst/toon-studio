import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Part, geo } from "./toon";
import { col } from "./style";
import { NOINK } from "./post/ink";
import { tube } from "./parts";
import { fontsLoaded } from "./fonts";

/**
 * The explain layer in 3D (CAP-04): spin arrows, rings, straight arrows and pinned labels. All flat colour, all
 * scaled by `r` so they work on a fan, a wheel or a whole boat. Directions come from the facts (ACC-02):
 * dir +1 = counter-clockwise seen from above (+Y), -1 = clockwise.
 */

/** Curved arrow around +Y: an arc and a flat head. turn rotates it (radians) so it can travel with the spin. */
export const SpinArrow: React.FC<{ r: number; dir: 1 | -1; turn?: number; color?: string; arc?: number; tubeR?: number }> = ({ r, dir, turn = 0, color, arc = Math.PI * 1.35, tubeR }) => {
  const t = tubeR ?? r * 0.04;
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

/** Straight arrow from a to b (forces, flow direction, "this way"). grow 0..1 draws it out from a. */
export const Arrow: React.FC<{ from: [number, number, number]; to: [number, number, number]; r?: number; color?: string; grow?: number }> = ({ from, to, r = 0.006, color = "red", grow = 1 }) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b) * Math.max(0.001, grow);
  const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const head = Math.min(len * 0.4, r * 7);
  return (
    <group position={from} quaternion={q}>
      <Part geom={geo(`shaft${r}`, () => new THREE.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0))} color={col(color)} scale={[1, Math.max(0.0001, len - head), 1]} cast={false} />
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

/** Pinned label: a white rounded tag with ink text, always facing the camera, never outlined, drawn on top. */
/**
 * A pill label that stays the same size on screen whatever the camera distance (CAP-05): px is its height in
 * pixels on a 1920-tall frame. Drawn on top of everything, never inked.
 */
/** Safe area for labels, as fractions of the frame: margins, and the line labels stay above (captions sit at 0.66). */
const SAFE = { top: 0.05, side: 0.04, aboveCaptions: 0.6 };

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
