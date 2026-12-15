import React from "react";
import { Part, Assembly } from "../../toon";
import { capsule } from "../shapes";
import { humanHand } from "../paws";
import { Paw } from "../paw";
import { curlDigits } from "../motion";

/**
 * A person's hand on a short forearm, chunky and friendly: four fingers and a thumb, rounded nails, a palm
 * that is a touch lighter than the back. Same frame as every paw: the wrist at the origin, the fingers along
 * +Z, the palm facing -Y; the forearm runs back along -Z into an optional sleeve cuff. curl 0 open .. 1 a fist
 * (the little finger leads a little); thumb overrides the thumb's own curl (a thumbs-up is curl 1, thumb 0).
 * Tags: <id>.arm, <id>.cuff, <id>.palm, <id>.f1 (index) .. <id>.f4 (little), <id>.thumb.
 * children sit in the hand's frame. GRIP_AT is where a rod along X (radius up to GRIP_R x size / 0.085) runs
 * through the closed fist without touching a finger at any curl: a stick, a handle, a lollipop.
 */
export const GRIP_AT: [number, number, number] = [0, -0.02, 0.049];
export const GRIP_R = 0.0042;
export const HumanHand: React.FC<{
  curl?: number; thumb?: number; right?: boolean; size?: number; skin?: string; palm?: string; sleeve?: string; arm?: number; id?: string;
  children?: React.ReactNode;
}> = ({ curl = 0, thumb, right = true, size = 0.085, skin = "skin", palm = "#f6d3b2", sleeve, arm = 0.16, id = "hand", children }) => {
  const spec = humanHand(size, right);
  const k = size / 0.085;
  const c = [...curlDigits(curl, 4), thumb ?? curl];
  return (
    <Assembly id={id}>
      <group>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Part geom={capsule(0.03 * k, 0.034 * k, +(arm * k).toFixed(4))} color={skin} scale={[1, 1, 0.82]} tag={{ id: `${id}.arm` }} />
          {sleeve ? <Part geom={capsule(0.044 * k, 0.046 * k, +(0.07 * k).toFixed(4))} color={sleeve} position={[0, -arm * k + 0.075 * k, 0]} tag={{ id: `${id}.cuff`, touch: [`${id}.arm`] }} /> : null}
        </group>
        <Paw spec={spec} look={{ color: skin, palmColor: palm, tips: "nail" }} curl={c} id={id} touch={[`${id}.arm`]} />
        {children}
      </group>
    </Assembly>
  );
};
