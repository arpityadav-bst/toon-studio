import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { rng } from "./timeline";
import { col } from "./style";
import { NOINK } from "./post/ink";

/**
 * Flow kit (SUB-10): streaks travelling along a path (air from a fan, water through a pipe, current in a wire,
 * fuel into a cylinder). Seeded and frame-driven, so every render tab draws the same frame (GL-06). On the
 * no-ink layer: streaks are light, not objects.
 */
export const Flow: React.FC<{
  path: [number, number, number][]; count?: number; speed?: number; spread?: number; size?: number;
  color?: string; opacity?: number; seed?: number; on?: number; // on: 0..1 fade (start or stop the flow)
  closed?: boolean; // a loop (cooling circuit, chain, current round a circuit): no fade at the ends, no gap
  puff?: boolean; // steam, smoke, spray: soft balls that grow as they travel, instead of streaks
}> = ({ path, count = 40, speed = 0.5, spread = 0.03, size = 0.012, color = "white", opacity = 0.85, seed = 3, on = 1, closed = false, puff = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { curve, mesh, offs } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), closed);
    const g = puff ? new THREE.IcosahedronGeometry(size, 2) : new THREE.CapsuleGeometry(size * 0.5, size * 3, 2, 6).rotateX(Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: col(color), transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.InstancedMesh(g, m, count);
    mesh.layers.set(NOINK);
    mesh.frustumCulled = false;
    const r = rng(seed);
    const offs = Array.from({ length: count }, () => ({ u: r(), dx: (r() - 0.5) * 2, dy: (r() - 0.5) * 2, v: 0.8 + r() * 0.4 }));
    return { curve, mesh, offs };
  }, [JSON.stringify(path), count, size, color, opacity, seed, spread, closed, puff]);
  const len = curve.getLength();
  const tmp = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0), across = new THREE.Vector3(1, 0, 0);
  offs.forEach((o, i) => {
    const u = (o.u + (frame / fps) * speed * o.v / len) % 1;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const side = new THREE.Vector3().crossVectors(t, up);
    if (side.lengthSq() < 1e-4) side.crossVectors(t, across); // a vertical run (a pour, a downdraft) still spreads out
    side.normalize();
    const lift = new THREE.Vector3().crossVectors(side, t).normalize();
    tmp.position.copy(p).addScaledVector(side, o.dx * spread).addScaledVector(lift, o.dy * spread);
    tmp.lookAt(tmp.position.clone().add(t));
    const fade = (closed ? 1 : Math.min(1, u * 6, (1 - u) * 6)) * on;
    tmp.scale.setScalar(Math.max(0.0001, fade * (puff ? 0.5 + u * 2 : 1)));
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} dispose={null} />;
};
