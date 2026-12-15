import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import { useCurrentFrame } from "remotion";
import type { Tag } from "./toon";

/**
 * Scene probe (GL-01, GL-02, MOT-05, MOT-06): in probe mode (inputProps.probe) the world renders without post,
 * and this logs one PROBE line per frame for tools/probe.mjs:
 * - solid parts (tag.solid) as oriented boxes: the check fails on pairs that pass through each other
 * - resting parts (tag.restOn): the gap between their bottom and the top of what they rest on
 * - the camera position (inside a solid fails) and the hero's screen box (under the captions fails)
 * - declared spins (tag.spin, degrees a frame) for the aliasing check
 */
type Rec = { id: string; tag: Tag; obb: OBB; box: THREE.Box3 };

const SHRINK = 0.92; // touching faces are fine; only real overlap counts

/** OBB of a local box under a world matrix, safe for mirrored parts (negative scale), which OBB.applyMatrix4 is not. */
function obbOf(bb: THREE.Box3, mw: THREE.Matrix4) {
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  mw.extractBasis(x, y, z);
  const half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5 * SHRINK);
  const obb = new OBB(bb.getCenter(new THREE.Vector3()).applyMatrix4(mw), new THREE.Vector3(half.x * x.length(), half.y * y.length(), half.z * z.length()));
  x.normalize(); y.normalize(); z.normalize();
  if (x.clone().cross(y).dot(z) < 0) z.negate(); // a mirrored box is the same box: keep the basis right-handed
  obb.rotation.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
  return obb;
}

export const Probe = () => {
  const frame = useCurrentFrame();
  const { scene, camera, size } = useThree();
  // After commit: R3F applies this frame's positions during commit, so a render-body read would see the last frame.
  useLayoutEffect(() => {
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(); // the default camera is not in the scene: its matrix is otherwise a frame stale
  const recs: Rec[] = [];
  let n = 0;
  scene.traverse((o) => {
    const tag = o.userData?.tag as Tag | undefined;
    const m = o as THREE.Mesh;
    if (!tag || !m.isMesh || !o.visible || !isShown(o)) return;
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!.clone();
    const obb = obbOf(bb, m.matrixWorld);
    recs.push({ id: tag.id ?? `${m.geometry.uuid.slice(0, 6)}#${n++}`, tag, obb, box: bb.applyMatrix4(m.matrixWorld) });
  });
  const hits: [string, string][] = [];
  const solids = recs.filter((r) => r.tag.solid);
  for (let i = 0; i < solids.length; i++)
    for (let j = i + 1; j < solids.length; j++) {
      const a = solids[i], b = solids[j];
      if (allowed(a, b)) continue;
      if (a.box.intersectsBox(b.box) && a.obb.intersectsOBB(b.obb)) hits.push([a.id, b.id]);
    }
  const gaps: [string, number][] = [];
  const noBase: string[] = [], hasBase: string[] = [];
  for (const r of recs.filter((x) => x.tag.restOn)) {
    const base = recs.find((x) => x.id === r.tag.restOn);
    if (base) { gaps.push([r.id, +(r.box.min.y - base.box.max.y).toFixed(4)]); hasBase.push(base.id); }
    else noBase.push(r.tag.restOn!);
  }
  const cam = camera.position;
  const inside = solids.filter((r) => r.obb.containsPoint(cam)).map((r) => r.id);
  const hero = new THREE.Box2();
  for (const r of recs.filter((x) => x.tag.hero)) {
    for (const c of corners(r.box)) {
      const p = c.project(camera);
      if (p.z < 1) hero.expandByPoint(new THREE.Vector2((p.x + 1) / 2, (1 - p.y) / 2));
    }
  }
  const spins = recs.filter((r) => r.tag.spin !== undefined).map((r) => [r.id, r.tag.spin, r.tag.blades ?? 0, r.tag.blur ? 1 : 0]);
  console.log("PROBE " + JSON.stringify({
    f: frame, w: size.width, hits, gaps, inside, spins, noBase: [...new Set(noBase)], hasBase: [...new Set(hasBase)],
    cam: cam.toArray().map((v) => +v.toFixed(3)),
    hero: hero.isEmpty() ? null : [hero.min.x, hero.min.y, hero.max.x, hero.max.y].map((v) => +v.toFixed(3)),
  }));
  }, [frame, scene, camera, size]);
  return null;
};

/** Contact allowed: parts of one sub-assembly ("drone.m1.bell" and "drone.m1.cap" share "drone.m1"), or listed in tag.touch. */
const allowed = (a: Rec, b: Rec) => {
  const x = a.id.split("."), y = b.id.split(".");
  let k = 0;
  while (k < x.length && k < y.length && x[k] === y[k]) k++;
  if (k >= 2) return true;
  return Boolean(a.tag.touch?.some((p) => b.id.startsWith(p)) || b.tag.touch?.some((p) => a.id.startsWith(p)));
};
const isShown = (o: THREE.Object3D): boolean => {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    if (!p.visible) return false;
    const s = p.scale;
    if (Math.abs(s.x * s.y * s.z) < 1e-6) return false;
  }
  return true;
};
const corners = (b: THREE.Box3) => {
  const out: THREE.Vector3[] = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z));
  return out;
};
