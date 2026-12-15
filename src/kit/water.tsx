import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Part, geo, toon } from "./toon";
import { col } from "./style";
import { rng } from "./timeline";
import { NOINK } from "./post/ink";

/**
 * Toon water (SUB-03): flat banded colour with a painted ripple texture that drifts with the frame (never a
 * clock), an optional cut view for "what happens under the surface", and foam rings where things meet it.
 */
const rippleTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = col("water"); g.fillRect(0, 0, 512, 512);
    const r = rng(11);
    for (let k = 0; k < 140; k++) {
      const x = r() * 512, y = r() * 512, w = 18 + r() * 46;
      g.strokeStyle = r() < 0.7 ? "rgba(255,255,255,0.32)" : "rgba(30,80,120,0.25)";
      g.lineWidth = 3 + r() * 2; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke();
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
})();

/** A water surface of w x d metres at height y; drift: metres a second the ripples move. */
export const Water: React.FC<{ w: number; d: number; y?: number; tile?: number; drift?: number; position?: [number, number, number] }> = ({ w, d, y = 0, tile = 1.2, drift = 0.05, position = [0, 0, 0] }) => {
  const frame = useCurrentFrame();
  const tex = useMemo(() => rippleTex().clone(), []);
  tex.repeat.set(w / tile, d / tile);
  tex.offset.set((frame / 30) * drift / tile, (frame / 30) * drift * 0.4 / tile);
  tex.needsUpdate = true;
  return (
    <mesh geometry={geo(`water${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2))} material={toon("#ffffff", THREE.FrontSide, tex)}
      position={[position[0], y + position[1], position[2]]} receiveShadow />
  );
};

/** Cut view: a box of water seen from the side (a tank or a slice of lake), deeper colour below the surface. */
export const WaterCut: React.FC<{ w: number; h: number; d: number; position?: [number, number, number] }> = ({ w, h, d, position = [0, 0, 0] }) => (
  <group position={position}>
    <Part geom={geo(`wcut${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d))} color="waterDeep" opacity={0.55} position={[0, -h / 2, 0]} cast={false} />
  </group>
);

/** Foam ring where something meets the surface; t is the frame-driven phase so it breathes gently. */
export const Foam: React.FC<{ r: number; t: number; position?: [number, number, number] }> = ({ r, t, position = [0, 0, 0] }) => {
  const s = 1 + Math.sin(t * Math.PI * 2) * 0.06;
  const m = useMemo(() => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(r * 0.92, r * 1.08, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false }));
    mesh.layers.set(NOINK);
    return mesh;
  }, [r]);
  return <primitive object={m} position={[position[0], position[1] + 0.003, position[2]]} scale={[s, 1, s]} dispose={null} />;
};
