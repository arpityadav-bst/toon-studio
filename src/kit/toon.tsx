import React, { createContext, useContext } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STYLE, col } from "./style";

/**
 * The house material, shared by every part, code-built or imported (LOOK-01, LOOK-06):
 * - "band" (default): flat colour with one soft shadow band, as measured on the reference
 * - "smooth": soft matte shading, kept as an option
 * Ink comes from the post pass (post/ink.ts), so lines never glitch where parts intersect.
 * Nothing here animates by itself: all motion comes from useCurrentFrame() in the callers.
 */

let ramp: THREE.DataTexture | null = null;
/** The one-band light ramp: shadow value below the edge, full light above, a soft step between. */
export const bandRamp = () => {
  if (ramp) return ramp;
  const { shadow, edge, softness } = STYLE.shading;
  const n = 64;
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const t = THREE.MathUtils.smoothstep(x, edge - softness / 2, edge + softness / 2);
    const v = Math.round(255 * (shadow + (1 - shadow) * t));
    data.set([v, v, v, 255], i * 4);
  }
  ramp = new THREE.DataTexture(data, n, 1);
  ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
  ramp.needsUpdate = true;
  return ramp;
};

type Mat = THREE.MeshToonMaterial | THREE.MeshStandardMaterial;
const matCache = new Map<string, Mat>();

/** The cached house material for a colour (palette name or hex), side, optional painted map and opacity. */
export const toon = (color: string, side: THREE.Side = THREE.FrontSide, map?: THREE.Texture, opacity = 1) => {
  const c = col(color);
  const key = c + side + (map ? map.uuid : "") + opacity;
  let m = matCache.get(key);
  if (!m) {
    const common = { color: c, side, map: map ?? null, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 };
    m = STYLE.shading.mode === "band"
      ? new THREE.MeshToonMaterial({ ...common, gradientMap: bandRamp() })
      : new THREE.MeshStandardMaterial({ ...common, roughness: STYLE.shading.rough, metalness: 0 });
    matCache.set(key, m);
  }
  return m;
};

/**
 * Probe tags (tools/probe.mjs). Tag every physical part with a specific id ("cat.paw.l.f2"); a tagged part is solid
 * unless solid is false (smoke, glow, a part that is drawn passing through on purpose).
 * - Parts may overlap only where the overlap never moves (a joint built rigidly). A moving overlap is a clip.
 * - restOn: the id of the surface it stands on; that pair is checked by gap instead.
 * - touch: EXACT ids of parts this one turns around by design (a wheel and its axle, a hinge pin, a finger's
 *   knuckle in its palm), inside ONE Assembly. Never a prefix, a whole assembly, or a part of another model (a
 *   claw listing its case): the probe ignores a touch between two assemblies.
 * - overlay: a straight arrow, rope or tendon. Its middle 60 % is tested against every solid part (except its exact
 *   touch ids), and any overlap fails: an arrow or rope goes around parts, never through them.
 * - spin: degrees turned per frame; blades: how many identical blades or spokes (for the strobe check); blur: the
 *   part is faded into a SpinBlur disc at that speed, so it may spin as fast as it likes.
 */
export type Tag = { id?: string; solid?: boolean; restOn?: string; hero?: boolean; spin?: number; blades?: number; blur?: boolean; touch?: string[]; overlay?: boolean };

type PartProps = {
  geom: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  cast?: boolean;
  side?: THREE.Side;
  map?: THREE.Texture;
  opacity?: number;
  tag?: Tag;
};

const Scope = createContext<string | null>(null);
/**
 * Wrap a hero (and any object that moves) in an Assembly: every untagged part inside it that casts a shadow gets
 * an automatic id ("panda.paw" + its shape) and is checked by the probe like a tagged one. Nest them freely.
 */
export const Assembly: React.FC<{ id: string; children?: React.ReactNode }> = ({ id, children }) => {
  const parent = useContext(Scope);
  return <Scope.Provider value={parent ? `${parent}.${id}` : id}>{children}</Scope.Provider>;
};

/** One shaded mesh in the house look. */
export const Part: React.FC<PartProps> = ({ geom, color, position, rotation, scale, cast = true, side, map, opacity, tag }) => {
  const scope = useContext(Scope);
  return <mesh geometry={geom} material={toon(color, side, map, opacity)} position={position} rotation={rotation} scale={scale}
    castShadow={cast} receiveShadow userData={{ tag, part: true, cast, scope }} />;
};

/** Small geometry factory with caching, so parts share buffers. */
const geoCache = new Map<string, THREE.BufferGeometry>();
export const geo = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    g.userData.key = key;
    geoCache.set(key, g);
  }
  return g;
};

/** Bevelled box: corner radius 18 % of the smallest side (no razor edges anywhere). */
export const box = (w: number, h: number, d: number) =>
  geo(`box${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18));
export const cyl = (rt: number, rb: number, h: number, seg = 28, open = false) =>
  geo(`cyl${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
export const ball = (r: number, seg = 20) => geo(`ball${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6)));
