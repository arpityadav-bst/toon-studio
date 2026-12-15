import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import { MeshBVH } from "three-mesh-bvh";
import { useCurrentFrame } from "remotion";
import type { Tag } from "./toon";

/**
 * Scene probe (GL-01, GL-02, MOT-05, MOT-06): in probe mode (inputProps.probe) the world renders without post,
 * and this logs one PROBE line per frame for tools/probe.mjs:
 * - every tagged part is solid unless tag.solid is false. Pairs near each other are tested on their real
 *   triangles (a BVH, so round parts are round and thin fingers are thin), and each near pair logs whether it
 *   overlaps plus its relative pose. tools/probe.mjs passes an overlap only when the pair is rigid (the same
 *   relative pose in every frame: a joint built that way, judged on the stills). An overlap that moves is a clip.
 *   Exempt: a part and the base it rests on (the gap check covers it), and exact ids listed in tag.touch (a
 *   wheel on its axle, a hinge, a limb in its body) when both are in the same Assembly. A touch across two
 *   assemblies (a claw listing the case around it) is ignored: that is how real clips got hidden.
 * - overlays (tag.overlay: straight arrows, ropes, tendons) are tested, at their middle 60 %, against every solid
 *   part except exact ids in their touch, and any overlap fails: an arrow or a rope never crosses a part.
 * - resting parts (tag.restOn): the gap between their bottom and the top of what they rest on
 * - untagged parts inside an Assembly get an automatic id and are checked too; untagged shadow-casting parts
 *   outside any Assembly but inside the hero's box fail: they would escape every check
 * - the camera position (inside a solid fails) and the hero's screen box (under the captions fails)
 * - declared spins (tag.spin, degrees a frame) for the aliasing check
 */
type Rec = { id: string; tag: Tag; mesh: THREE.Mesh; obb: OBB; box: THREE.Box3; scope?: string };

const SHRINK = 0.96; // faces that only touch are fine: the second part is tested 4 % smaller about its centre
const MIDDLE = 0.6; // an overlay is tested at its middle 60 %: arrows may start on a part and point into it
const NEAR = 0.03; // pairs whose boxes come within 3 cm are logged

const bvhs = new WeakMap<THREE.BufferGeometry, MeshBVH>();
const bvhOf = (g: THREE.BufferGeometry) => {
  let b = bvhs.get(g);
  if (!b) { b = new MeshBVH(g); bvhs.set(g, b); }
  return b;
};
const shrinkOf = (g: THREE.BufferGeometry, k = SHRINK) => {
  if (!g.boundingBox) g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new THREE.Vector3());
  return new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
};
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** OBB of a local box under a world matrix, safe for mirrored parts (negative scale), which OBB.applyMatrix4 is not. */
function obbOf(bb: THREE.Box3, mw: THREE.Matrix4) {
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  mw.extractBasis(x, y, z);
  const half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5 * 0.92);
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
  const loose: [string, THREE.Box3][] = [];
  const seen = new Map<string, number>();
  const autoSeen = new Map<string, number>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    let tag = o.userData?.tag as Tag | undefined;
    let auto = "";
    if (!tag && o.userData?.part && o.userData.cast !== false && o.userData.scope) {
      // Untagged inside an Assembly: named by assembly, shape and its order among the same shape there. Counted
      // before the visibility test, so a part popping in (scale 0) does not shift the others' names.
      auto = `${o.userData.scope}.(${m.geometry.userData?.key ?? m.geometry.type})`;
      const n = (autoSeen.get(auto) ?? 0) + 1;
      autoSeen.set(auto, n);
      tag = { id: n > 1 ? `${auto}${n}` : auto, solid: true };
    }
    if (!o.visible || !isShown(o)) return;
    if (!tag && o.userData?.part && o.userData.cast !== false) loose.push([m.geometry.userData?.key ?? m.geometry.type, new THREE.Box3().setFromObject(m)]);
    if (!tag) return;
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!.clone();
    const base = tag.id ?? m.geometry.uuid.slice(0, 6);
    const k = (seen.get(base) ?? 0) + 1;
    seen.set(base, k);
    recs.push({ id: k > 1 ? `${base}#${k}` : base, tag, mesh: m, obb: obbOf(bb, m.matrixWorld), box: bb.applyMatrix4(m.matrixWorld), scope: o.userData?.scope ?? undefined });
  });
  // Near pairs: [a, b, overlaps (1/0), relative pose, relative scale]. probe.mjs fails an overlap unless the pose
  // never changes; frames where one of the two is mid pop (its scale against the other is not the usual one) are skipped.
  const pairs: [string, string, number, number[], number][] = [];
  const solids = recs.filter((r) => r.tag.solid !== false && !flat(r.box) && !r.tag.overlay);
  const overlays = recs.filter((r) => r.tag.overlay);
  const clips: [string, string][] = []; // overlays crossing a solid: always a fail
  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  for (let i = 0; i < solids.length; i++)
    for (let j = i + 1; j < solids.length; j++) {
      const a = solids[i], b = solids[j];
      if (exempt(a, b) || (touches(a, b) && a.scope === b.scope) || !a.box.clone().expandByScalar(NEAR).intersectsBox(b.box)) continue;
      rel.copy(inv.copy(a.mesh.matrixWorld).invert()).multiply(b.mesh.matrixWorld);
      const hit = a.box.intersectsBox(b.box) && bvhOf(a.mesh.geometry).intersectsGeometry(b.mesh.geometry, rel.clone().multiply(shrinkOf(b.mesh.geometry)));
      pairs.push([a.id, b.id, hit ? 1 : 0, poseKey(rel, round(a.mesh.geometry), round(b.mesh.geometry)), r4(Math.cbrt(Math.abs(rel.determinant())))]);
    }
  for (const o of overlays) for (const b of solids) {
    if (touches(o, b) || !o.box.intersectsBox(b.box)) continue;
    // only the middle of an arrow or rope counts: its ends may start on a part or point into it
    rel.copy(inv.copy(b.mesh.matrixWorld).invert()).multiply(o.mesh.matrixWorld);
    if (bvhOf(b.mesh.geometry).intersectsGeometry(o.mesh.geometry, rel.clone().multiply(shrinkOf(o.mesh.geometry, MIDDLE)))) clips.push([o.id, b.id]);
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
  const heroWorld = new THREE.Box3();
  for (const r of recs.filter((x) => x.tag.hero)) heroWorld.union(r.box);
  const untagged = heroWorld.isEmpty() ? [] : [...new Set(loose.filter(([, b]) => b.intersectsBox(heroWorld)).map(([k]) => k))];
  // the hero's screen box from real vertices (box corners overstate round shapes), up to 240 per part
  const v = new THREE.Vector3();
  for (const r of recs.filter((x) => x.tag.hero)) {
    const pos = r.mesh.geometry.getAttribute("position");
    const step = Math.max(1, Math.floor(pos.count / 240));
    for (let i = 0; i < pos.count; i += step) {
      const p = v.fromBufferAttribute(pos, i).applyMatrix4(r.mesh.matrixWorld).project(camera);
      if (p.z < 1) hero.expandByPoint(new THREE.Vector2((p.x + 1) / 2, (1 - p.y) / 2));
    }
  }
  const spins = recs.filter((r) => r.tag.spin !== undefined).map((r) => [r.id, r.tag.spin, r.tag.blades ?? 0, r.tag.blur ? 1 : 0]);
  console.log("PROBE " + JSON.stringify({
    f: frame, w: size.width, pairs, clips, untagged, gaps, inside, spins, noBase: [...new Set(noBase)], hasBase: [...new Set(hasBase)],
    cam: cam.toArray().map((v) => +v.toFixed(3)),
    hero: hero.isEmpty() ? null : [hero.min.x, hero.min.y, hero.max.x, hero.max.y].map((v) => +v.toFixed(3)),
  }));
  }, [frame, scene, camera, size]);
  return null;
};

const base = (id: string) => id.replace(/#\d+$/, "");
/** Never tested as a clip: a part and its base (the gap check covers it). */
const exempt = (a: Rec, b: Rec) => a.tag.restOn === base(b.id) || b.tag.restOn === base(a.id);
/** Exact ids in either part's tag.touch: a joint (for overlays: what its ends are fixed to). */
const touches = (a: Rec, b: Rec) => Boolean(a.tag.touch?.includes(base(b.id)) || b.tag.touch?.includes(base(a.id)));
/** A full turn around the local y axis: a cylinder, a sphere, a cone, a closed lathe. Spinning it shows nothing new. */
const round = (g: THREE.BufferGeometry) => {
  const p = (g as THREE.BufferGeometry & { parameters?: Record<string, number> }).parameters ?? {};
  const full = (v?: number) => v === undefined || Math.abs(v - Math.PI * 2) < 1e-3;
  if (g.type === "CylinderGeometry" || g.type === "ConeGeometry") return full(p.thetaLength);
  if (g.type === "SphereGeometry") return full(p.phiLength);
  if (g.type === "LatheGeometry") return full(p.phiLength);
  return g.type === "CapsuleGeometry";
};
/**
 * The relative pose of b in a's frame, with what cannot be seen taken out: a uniform scale (a pop-in), a spin of a
 * round a about its axis (b's place around it), and a spin of a round b about its own axis. What is left changes
 * only when the two really move against each other.
 */
const poseKey = (rel: THREE.Matrix4, aRound: boolean, bRound: boolean) => {
  const m = rel.clone();
  const s = Math.cbrt(Math.abs(m.determinant())) || 1;
  const e = m.elements;
  for (let i = 0; i < 16; i++) if (i % 4 !== 3) e[i] /= s;
  if (aRound) {
    const r = Math.hypot(e[12], e[14]);
    const phi = r > 1e-4 ? Math.atan2(e[12], e[14]) : bRound ? 0 : Math.atan2(-e[2], e[0]);
    m.premultiply(new THREE.Matrix4().makeRotationY(-phi));
  }
  const k = m.elements;
  const pos = [k[12], k[13], k[14]], yAxis = [k[4], k[5], k[6]];
  return (bRound ? [...pos, ...yAxis] : [...pos, ...yAxis, k[0], k[1], k[2], k[8], k[9], k[10]]).map(r4);
};
/** A flat surface (a ground plane) has no inside to pass through. */
const flat = (b: THREE.Box3) => { const s = b.getSize(new THREE.Vector3()); return Math.min(s.x, s.y, s.z) < 1e-4; };
const isShown = (o: THREE.Object3D): boolean => {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    if (!p.visible) return false;
    const s = p.scale;
    if (Math.abs(s.x * s.y * s.z) < 1e-6) return false;
  }
  return true;
};
