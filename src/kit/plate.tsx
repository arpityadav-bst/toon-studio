import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "./post/ink";
import { useTex } from "./loader";

/**
 * A painted far plate (route 3 of the setting layer): an unlit curved card far behind the action, on the no-ink
 * layer, with the ground hiding its lower part (LOOK-03). The plate's own horizon line (`groundLine`, 0 top .. 1
 * bottom, where its ground meets its far set) sits at y = 0, so the code ground runs straight into it.
 * Make plates with tools/plate.mjs (fal in the skill). Keep them soft and pale: they are distance.
 */
export type PlateProps = {
  file: string; // public path, e.g. "v/drone/plates/backdrop.jpg"
  aspect: number; // image width / height
  height: number; // metres the image spans vertically in the world
  groundLine: number; // fraction down the image where its ground meets its far set
  distance: number; // metres from the world centre to the card
  arc?: number; // horizontal angle the card covers, radians (curved, so other camera angles stay inside it)
  yaw?: number; // which way the card's centre faces, radians around +Y (0 = toward +Z, behind the action at -Z)
};

export const Plate: React.FC<PlateProps> = ({ file, aspect, height, groundLine, distance, arc, yaw = 0 }) => {
  const tex = useTex(file);
  const width = height * aspect;
  const theta = arc ?? width / distance; // keep the image's own proportions on the curve by default
  const mesh = useMemo(() => {
    const g = new THREE.CylinderGeometry(distance, distance, height, 64, 1, true, Math.PI - theta / 2, theta);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.position.y = height * (groundLine - 0.5);
    m.rotation.y = yaw;
    m.scale.x = -1; // seen from inside: un-mirror the image
    m.layers.set(NOINK);
    return m;
  }, [distance, height, theta, groundLine, yaw]);
  if (tex) {
    const mat = mesh.material as THREE.MeshBasicMaterial;
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
  }
  return <primitive object={mesh} dispose={null} />;
};
