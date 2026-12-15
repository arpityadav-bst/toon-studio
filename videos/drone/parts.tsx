import React from "react";
import * as THREE from "three";
import { Part, box, cyl, geo } from "../../src/kit/toon";

/**
 * Code-built quadcopter parts, in metres (about a 5-inch FPV quad, scaled up a little to read on a phone).
 * Layout: X frame, motors on the diagonals at MOTOR_R from the centre.
 */
export const C = {
  frame: "#d9a566",
  frameDark: "#b9844a",
  motorBase: "#3b3f47",
  bell: "#9aa0a8",
  band: "#d6402f",
  nut: "#d8392b",
  copper: "#d98a3d",
  magnetN: "#e0503f",
  magnetS: "#3d7fd6",
  shaft: "#c9ccd2",
  prop: "#8e949c",
  propTip: "#ffcf3f",
  cw: "#3a8fe0",
  ccw: "#ef5a3c",
};

export const MOTOR_R = 0.21;
/** Motor angles: front-right, rear-right, rear-left, front-left (front is +z, towards the first camera). */
export const MOTOR_ANGLES = [Math.PI / 4, -Math.PI / 4, (-3 * Math.PI) / 4, (3 * Math.PI) / 4];
/** Props in: diagonal pairs share a direction. +1 = clockwise seen from above. */
export const SPIN_DIR = [-1, 1, -1, 1];
export const motorPos = (i: number): [number, number, number] => [
  Math.sin(MOTOR_ANGLES[i]) * MOTOR_R,
  0,
  Math.cos(MOTOR_ANGLES[i]) * MOTOR_R,
];

/** Centre plates and stack, sitting on four short standoffs. */
export const FrameBody: React.FC = () => (
  <group>
    <Part geom={box(0.13, 0.012, 0.13)} color={C.frame} position={[0, 0.006, 0]} rotation={[0, Math.PI / 4, 0]} tag={{ id: "drone.body.bottom", solid: true, hero: true }} />
    <Part geom={box(0.1, 0.008, 0.1)} color={C.frame} position={[0, 0.05, 0]} rotation={[0, Math.PI / 4, 0]} tag={{ id: "drone.body.top", solid: true }} />
    {[0, 1, 2, 3].map((i) => {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      return <Part key={i} geom={cyl(0.005, 0.005, 0.038, 10)} color={C.shaft} position={[Math.sin(a) * 0.045, 0.028, Math.cos(a) * 0.045]} />;
    })}
  </group>
);

/** One arm from the centre out to a motor mount. */
export const Arm: React.FC<{ i: number }> = ({ i }) => {
  const a = MOTOR_ANGLES[i];
  return (
    <group rotation={[0, a, 0]}>
      <Part geom={box(0.032, 0.01, 0.2)} color={C.frame} position={[0, 0.005, MOTOR_R / 2 + 0.01]} tag={{ id: `drone.arm${i}`, solid: true, touch: ["drone.body", `drone.m${i}`] }} />
      <Part geom={cyl(0.026, 0.026, 0.014, 32)} color={C.frameDark} position={[0, 0.007, MOTOR_R]} tag={{ id: `drone.m${i}.mount`, solid: true, touch: [`drone.arm${i}`] }} />
    </group>
  );
};

const N_TEETH = 12;
const N_MAGNETS = 14;

/**
 * Brushless outrunner: copper coils on a fixed stator inside, a bell with permanent magnets that spins around them.
 * bellAngle comes from the frame. clear (0..1) turns the bell see-through for the close-up (it then draws no ink,
 * so the magnets and coils inside keep theirs). glow(k) 0..1 lights coil k while the speed controller powers it.
 */
export const Motor: React.FC<{ i: number; bellAngle: number; clear?: number; glow?: (k: number) => number }> = ({ i, bellAngle, clear = 0, glow }) => {
  const shell = 1 - clear * 0.72;
  return (
    <group>
      <Part geom={cyl(0.022, 0.024, 0.007, 28)} color={C.motorBase} position={[0, 0.0155, 0]} tag={{ id: `drone.m${i}.base`, solid: true, hero: i === 0, touch: [`drone.arm${i}`] }} />
      <Part geom={cyl(0.008, 0.008, 0.018, 16)} color={C.motorBase} position={[0, 0.028, 0]} />
      {Array.from({ length: N_TEETH }, (_, k) => {
        const a = (k / N_TEETH) * Math.PI * 2;
        const g = glow ? glow(k) : 0;
        return (
          <group key={k} position={[Math.sin(a) * 0.0125, 0.028, Math.cos(a) * 0.0125]} rotation={[0, a, 0]}>
            <Part geom={box(0.0035, 0.018, 0.009)} color="#8f969e" />
            <Part geom={box(0.0068, 0.014, 0.0072)} color={g > 0.5 ? "#ffb347" : C.copper} scale={1 + g * 0.08} />
          </group>
        );
      })}
      <group rotation={[0, bellAngle, 0]} position={[0, 0.028, 0]}>
        <Part geom={cyl(0.025, 0.025, 0.02, 32, true)} color={C.bell} side={THREE.DoubleSide} opacity={shell} />
        <Part geom={cyl(0.0258, 0.0258, 0.007, 32, true)} color={C.band} side={THREE.DoubleSide} position={[0, -0.002, 0]} opacity={clear > 0.5 ? 0.85 : 1} />
        {Array.from({ length: N_MAGNETS }, (_, k) => {
          const a = (k / N_MAGNETS) * Math.PI * 2;
          return (
            <Part key={k} geom={box(0.008, 0.016, 0.0035)} color={k % 2 ? C.magnetS : C.magnetN} position={[Math.sin(a) * 0.0215, 0, Math.cos(a) * 0.0215]} rotation={[0, a, 0]} />
          );
        })}
        <group position={[0, 0.011, 0]}>
          <Part geom={cyl(0.025, 0.025, 0.003, 32)} color={C.bell} opacity={shell} />
          <Part geom={cyl(0.003, 0.003, 0.03, 10)} color={C.shaft} position={[0, 0.012, 0]} />
          <Part geom={geo("capNut", () => new THREE.SphereGeometry(0.005, 16, 10))} color={C.nut} position={[0, 0.004, 0]} />
        </group>
      </group>
    </group>
  );
};

const bladeGeom = () =>
  geo("blade", () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.008);
    s.quadraticCurveTo(0.05, -0.016, 0.086, -0.006);
    s.quadraticCurveTo(0.09, 0.004, 0.084, 0.009);
    s.quadraticCurveTo(0.04, 0.012, 0, 0.008);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  });

/** Three-blade prop with a red hub nut. angle = spin angle from the frame; dir mirrors the blade pitch for CW/CCW props. */
export const Prop: React.FC<{ i: number; angle: number; dir: number; blur: number }> = ({ i, angle, dir, blur }) => (
  <group rotation={[0, angle, 0]} scale={[dir, 1, 1]}>
    <Part geom={cyl(0.009, 0.009, 0.01, 16)} color={C.prop} tag={{ id: `drone.p${i}.hub`, solid: true, touch: [`drone.m${i}`] }} />
    <Part geom={geo("propNut", () => new THREE.SphereGeometry(0.0085, 16, 10))} color={C.nut} position={[0, 0.008, 0]} />
    {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((r) => (
      <group key={r} rotation={[0, r, 0]}>
        <group rotation={[0.22, 0, 0]}>
          <Part geom={bladeGeom()} color={C.prop} position={[0.006, 0, 0]} tag={{ id: `drone.p${i}.blade${r.toFixed(1)}`, solid: true, touch: [`drone.m${i}`] }} />
        </group>
      </group>
    ))}
    {blur > 0 ? ( // one-sided on purpose: the golden render hides it when the drone tips over (kit SpinBlur is two-sided)
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.012, 0.088, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.16 * blur} depthWrite={false} />
      </mesh>
    ) : null}
  </group>
);

