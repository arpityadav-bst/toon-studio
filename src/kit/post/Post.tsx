import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "./ink";
import { STYLE } from "../style";

/**
 * Post stack: ink (depth + normal edges, its own pass) then neutral tone mapping.
 * Ink values come from style.json; widths are set for table-top scale (metres), see SUB-06.
 */
export const Post: React.FC = () => {
  const { scene, camera } = useThree();
  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { ...STYLE.ink }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    }),
    [scene, camera],
  );
  useEffect(() => () => fx.ink.dispose(), [fx]);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  );
};
