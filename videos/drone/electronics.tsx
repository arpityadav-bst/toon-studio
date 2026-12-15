import React from "react";
import * as THREE from "three";
import { Part, box, cyl, geo } from "../../src/kit/toon";
import { MOTOR_ANGLES, MOTOR_R } from "./parts";

/** Height of the frame's underside above the table when the drone stands on its legs. */
export const LEG_H = 0.073;

/** Red and black motor wires running along the top of one arm, from the speed controller out to the motor. */
export const Wires: React.FC<{ i: number }> = ({ i }) => {
  const len = MOTOR_R - 0.09;
  return (
    <group rotation={[0, MOTOR_ANGLES[i], 0]}>
      {([[-0.006, "#c8322a"], [0.006, "#232327"]] as const).map(([x, c]) => (
        <Part key={c} geom={box(0.005, 0.004, len)} color={c} position={[x, 0.0122, 0.065 + len / 2]} />
      ))}
    </group>
  );
};

/** Where the gyroscope chip sits, in drone space (for labels, halos and the camera). */
export const GYRO_POS: [number, number, number] = [0.011, 0.067, -0.011]; // the FC turns 45 degrees: local x 0.0155 lands at (+x, -z)

const CHIPS: [number, number, number, number][] = [
  [-0.012, -0.004, 0.016, 0.016], // processor
  [0.016, -0.016, 0.008, 0.006],
  [-0.017, 0.016, 0.006, 0.006],
];

/**
 * The stack: a 4-in-1 speed controller board (ESC) under the flight controller (FC). The FC carries the
 * processor and the gyroscope chip (the IMU). gyroGlow 0..1 lights the gyro; dead greys it out.
 */
export const Stack: React.FC<{ gyroGlow?: number; dead?: boolean }> = ({ gyroGlow = 0, dead = false }) => (
  <group rotation={[0, Math.PI / 4, 0]}>
    <group position={[0, 0.024, 0]}>
      <Part geom={box(0.05, 0.004, 0.05)} color="#2e3a33" tag={{ id: "drone.esc", solid: true, touch: ["drone.body"] }} />
      {[[-0.012, -0.012], [0.012, -0.012], [-0.012, 0.012], [0.012, 0.012]].map(([x, z], k) => (
        <Part key={k} geom={box(0.008, 0.003, 0.008)} color="#4a4d55" position={[x, 0.0035, z]} />
      ))}
    </group>
    <group position={[0, 0.058, 0]}>
      <Part geom={box(0.052, 0.005, 0.052)} color="#24262b" tag={{ id: "drone.fc", solid: true, touch: ["drone.body"] }} />
      {CHIPS.map(([x, z, w, d], k) => (
        <Part key={k} geom={box(w, 0.004, d)} color={k ? "#4a4d55" : "#3a3c42"} position={[x, 0.0045, z]} />
      ))}
      <group position={[0.0155, 0.0048, 0]}>
        <Part geom={box(0.011, 0.0045, 0.011)} color={dead ? "#6d6f74" : gyroGlow > 0.5 ? "#2f6fa0" : "#30333a"} />
        <Part geom={geo("pin1", () => new THREE.CylinderGeometry(0.0012, 0.0012, 0.001, 10))} color="#e6e2d6" position={[-0.0035, 0.0028, -0.0035]} cast={false} />
      </group>
      {[-1, 1].map((s) => (
        <Part key={s} geom={box(0.008, 0.006, 0.004)} color="#e6e2d6" position={[s * 0.02, 0.005, -0.022]} />
      ))}
    </group>
  </group>
);

/** LiPo battery strapped under the frame (the reference's blue battery). */
export const Battery: React.FC = () => (
  <group position={[0, -0.022, 0]}>
    <Part geom={box(0.1, 0.034, 0.045)} color="#3f7fd0" tag={{ id: "drone.battery", solid: true, touch: ["drone.body", "drone.leg"] }} />
    <Part geom={box(0.102, 0.036, 0.008)} color="#24262b" />
  </group>
);

/** Four landing legs under the arms, with red ball feet. The feet rest on the table when landed. */
export const Legs: React.FC<{ landed: boolean }> = ({ landed }) => (
  <group>
    {MOTOR_ANGLES.map((a, k) => (
      <group key={k} position={[Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13]}>
        <Part geom={cyl(0.0045, 0.0045, LEG_H - 0.009, 10)} color="#2c2d31" position={[0, -(LEG_H - 0.009) / 2, 0]} tag={{ id: `drone.leg${k}`, solid: true, touch: ["drone.arm", "drone.body"] }} />
        <Part geom={geo("foot", () => new THREE.SphereGeometry(0.009, 14, 10))} color="#d8392b" position={[0, -LEG_H + 0.009, 0]}
          tag={landed ? { id: `drone.foot${k}`, restOn: "table" } : undefined} />
      </group>
    ))}
  </group>
);
