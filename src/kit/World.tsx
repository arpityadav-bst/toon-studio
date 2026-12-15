import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, getInputProps, useVideoConfig } from "remotion";
import { STYLE } from "./style";
import { Post } from "./post/Post";
import { Probe } from "./Probe";

/**
 * The stage every video renders in: sky, haze, the house lights, soft shadows and the ink post pass.
 * `shadowBox` is the half size (metres) of the area that needs crisp shadows: fit it to the hero (GL-04).
 * Children: the set, the hero, characters, the explain layer, and a <CameraRig>.
 * `overlay` is the 2D layer on top (captions, tags, end card).
 */
export const World: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode; shadowBox?: number; shadowCenter?: [number, number, number] }> = ({ children, overlay, shadowBox = 1.6, shadowCenter = [0, 0, 0] }) => {
  const { width, height } = useVideoConfig();
  const probe = Boolean((getInputProps() as { probe?: boolean }).probe);
  const L = STYLE.light;
  const sun = new THREE.Vector3(...(L.sunDir as [number, number, number])).normalize().multiplyScalar(6).add(new THREE.Vector3(...shadowCenter));
  return (
    <AbsoluteFill style={{ backgroundColor: STYLE.sky }}>
      <ThreeCanvas width={width} height={height} shadows={{ type: THREE.PCFSoftShadowMap }} camera={{ fov: STYLE.camera.fov, near: 0.01, far: 150, position: [1, 1.6, 1.3] }}>
        <color attach="background" args={[STYLE.sky]} />
        <fog attach="fog" args={[STYLE.haze.color, STYLE.haze.near, STYLE.haze.far]} />
        <ambientLight intensity={L.ambient} />
        <hemisphereLight args={[L.hemiSky, L.hemiGround, L.hemi]} />
        <directionalLight
          position={sun.toArray()} intensity={L.sun} color={L.sunColor} castShadow shadow-radius={L.shadowRadius}
          shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.002}
          shadow-camera-left={-shadowBox} shadow-camera-right={shadowBox} shadow-camera-top={shadowBox} shadow-camera-bottom={-shadowBox}
          shadow-camera-near={0.5} shadow-camera-far={14}
        >
          <object3D attach="target" position={shadowCenter} />
        </directionalLight>
        {children}
        {probe ? <Probe /> : <Post />}
      </ThreeCanvas>
      {probe ? null : overlay}
    </AbsoluteFill>
  );
};
