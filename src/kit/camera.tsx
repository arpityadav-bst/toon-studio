import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import { STYLE } from "./style";
import { ease } from "./timeline";

/**
 * Camera grammar (MOT-01), the reference's language: low and close, the subject big, slow continuous drift,
 * a cut on a big jump, a top-down shot for diagrams. A shot list is a list of keys; between keys the camera
 * glides (smootherstep), and a key with cut: true jumps there on its frame.
 */
export type V3 = [number, number, number];
export type Key = { at: number; pos: V3; look: V3; fov?: number; cut?: boolean };

/** A position on a sphere around a target: distance, elevation (deg above horizontal), azimuth (deg, 0 = +Z). */
export const around = (target: V3, dist: number, elevDeg: number, azimDeg: number): V3 => {
  const e = THREE.MathUtils.degToRad(elevDeg), a = THREE.MathUtils.degToRad(azimDeg);
  return [target[0] + dist * Math.cos(e) * Math.sin(a), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(e) * Math.cos(a)];
};
/** Shorthand key: look at a target from distance, elevation and azimuth. */
export const shot = (at: number, target: V3, dist: number, elev: number, azim: number, o: { fov?: number; cut?: boolean } = {}): Key =>
  ({ at, pos: around(target, dist, elev, azim), look: target, ...o });
/** Top-down diagram key (the spin diagram shot): straight above with a tiny tilt so "up" on screen stays stable. */
export const topDown = (at: number, target: V3, height: number, o: { fov?: number; cut?: boolean } = {}): Key =>
  ({ at, pos: [target[0], target[1] + height, target[2] + height * 0.06], look: target, ...o });

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function camAt(keys: Key[], frame: number) {
  const fov0 = STYLE.camera.fov;
  let i = 0;
  while (i < keys.length - 1 && frame >= keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1];
  if (!b || b.cut) return { pos: a.pos, look: a.look, fov: a.fov ?? fov0 };
  const t = ease(Math.min(1, Math.max(0, (frame - a.at) / Math.max(1, b.at - a.at))));
  return { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: (a.fov ?? fov0) + ((b.fov ?? fov0) - (a.fov ?? fov0)) * t };
}

/** Puts the R3F camera where the shot list says, every frame. Near plane fits the shot (MOT-05). */
export const CameraRig: React.FC<{ keys: Key[]; near?: number; far?: number }> = ({ keys, near = 0.01, far = 150 }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const c = camAt(keys, frame);
  camera.position.set(...c.pos);
  camera.fov = c.fov;
  camera.near = near;
  camera.far = far;
  camera.lookAt(...c.look);
  // Frame the aim point a little above centre, so the subject sits clear of the captions at 66 % (LOOK-02).
  // setViewOffset also sets the aspect to fullWidth / fullHeight, so it must get the real canvas size (a square
  // 1000 x 1000 here once squeezed every frame to 56 % of its width).
  const lift = STYLE.camera.lift ?? 0;
  const { width: w, height: h } = size;
  camera.aspect = w / h;
  if (lift) camera.setViewOffset(w, h, 0, h * lift, w, h);
  camera.updateProjectionMatrix();
  camera.userData.keys = keys; // read by the probe (tools/probe.mjs)
  return null;
};
