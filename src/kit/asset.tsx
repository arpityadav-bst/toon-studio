import React, { useMemo } from "react";
import * as THREE from "three";
import { useGlb } from "./loader";
import { toon } from "./toon";
import { STYLE } from "./style";

/**
 * Bring an outside model (a CC0 GLB in videos/<slug>/assets/, or one made by tools/model3d.mjs) into the house
 * look (LOOK-06): every material becomes the toon band material in the model's own base colour, nudged toward the
 * palette and kept a little muted; colour maps are kept, other maps dropped; it is scaled to a real size and stood
 * on the ground. A model with no colour keeps a neutral wood tone.
 */
const PALETTE = Object.values(STYLE.palette).map((c) => new THREE.Color(c as string));

function houseColor(c: THREE.Color) {
  let best = PALETTE[0], d = Infinity;
  for (const p of PALETTE) {
    const e = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2;
    if (e < d) { d = e; best = p; }
  }
  const out = c.clone().lerp(best, 0.35);
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  return out.setHSL(hsl.h, Math.min(hsl.s, 0.72), hsl.l);
}

export function normalizeAsset(root: THREE.Object3D, height?: number) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
    const next = mats.map((mat) => {
      const base = mat?.color ? houseColor(mat.color) : new THREE.Color(STYLE.palette.wood);
      const map = mat?.map ?? undefined;
      return toon("#" + base.getHexString(), mat?.side ?? THREE.FrontSide, map, mat?.transparent ? mat.opacity : 1);
    });
    m.material = Array.isArray(m.material) ? next : next[0];
    m.castShadow = true;
    m.receiveShadow = true;
    if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
  });
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const s = height && size.y > 0 ? height / size.y : 1;
  root.scale.multiplyScalar(s);
  root.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  return root;
}

/** A model from public/ (staticFile path), in the house look, standing on y = 0, `height` metres tall. */
export const Model: React.FC<{ file: string; height?: number; position?: [number, number, number]; rotation?: [number, number, number]; id?: string }> = ({ file, height, position, rotation, id }) => {
  const gltf = useGlb(file);
  const obj = useMemo(() => {
    if (!gltf) return null;
    const o = normalizeAsset(gltf.scene.clone(true), height);
    // "model.<id>.<mesh>": meshes of one model share two id segments, so they may touch
    if (id) o.traverse((c) => { if ((c as THREE.Mesh).isMesh) c.userData.tag = { id: `model.${id}.${c.name || "part"}`, solid: true }; });
    return o;
  }, [gltf, height, id]);
  return obj ? <group position={position} rotation={rotation}><primitive object={obj} /></group> : null;
};
