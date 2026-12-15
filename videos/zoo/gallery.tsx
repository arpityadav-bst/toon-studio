import React from "react";
import { useCurrentFrame } from "remotion";
import { Part, box, cyl } from "../../src/kit/toon";
import { woodTex } from "../../src/kit/paint";
import { Cat, Dog, Bear, Panda, Monkey, Rabbit, Bird, Fish, HumanHand } from "../../src/kit/creatures";
import { GRIP_AT, GRIP_R } from "../../src/kit/body/presets/hand";
import { idle, chew, grip, sway, blink, headTurn } from "../../src/kit/body/motion";
import { B, C, CRATE, ROW } from "./story";

/** A small wooden crate to lift the little ones to eye level. */
const Crate: React.FC<{ x: number; id: string }> = ({ x, id }) => (
  <Part geom={box(0.26, CRATE, 0.26)} color="#ffffff" map={woodTex("#c98a4b", 7)} position={[x, B + CRATE / 2, 0]} tag={{ id, restOn: "pavers" }} />
);

/** Every preset in a row on the patio, each idling on its own seed. */
export const Gallery: React.FC = () => {
  const f = useCurrentFrame();
  const life = (seed: number) => idle(f, seed);
  const pawCurl = grip(f, C.paw + 8, C.paw + 30, C.paw + 46, C.paw + 66);
  const fist = grip(f, C.hand + 8, C.hand + 26, C.tail, C.tail + 1);
  const pop = f >= C.hand && f < C.tail;
  const faceBlink = Math.max(blink(f, 30, 5), f >= C.face + 22 && f <= C.face + 27 ? 1 - Math.abs(f - C.face - 24.5) / 2.5 : 0);
  return (
    <group>
      <Bear position={[ROW.bear, B, 0]} yaw={0.3} pose={{ ...life(1), head: headTurn(f, 60, 90, [0, 0], [-0.25, 0.1]) }} />
      <Panda position={[ROW.panda, B, 0]} yaw={0.25} pose={{ ...life(2), chew: chew(f, 30, 1.6, f < C.paw ? 1 : 0), legs: { fl: { swing: -0.9, bend: -0.7 } }, curl: { fl: pawCurl, fr: 0.25 }, hand: { fl: [Math.PI / 2, 0, -0.25] } }} />
      <Monkey position={[ROW.monkey, B, 0]} yaw={0.2} pose={{ ...life(3), head: [0.15 * Math.sin(f / 25), 0.05], curl: { fl: 0.5, fr: 0.5 } }} />
      <Dog position={[ROW.dog, B, 0]} yaw={0.3} wag={sway(f, 30, 2.2)} pose={{ ...life(4), sway: sway(f, 30, 2.2), head: [0.1, -0.08] }} />
      <Cat position={[ROW.cat, B, 0]} yaw={0.35} pose={{ ...life(5), sway: sway(f, 30, 0.55), head: [-0.2, 0.05] }} />
      <Rabbit position={[ROW.rabbit, B, 0]} yaw={0.15} pose={{ ...life(6), blink: faceBlink, chew: chew(f, 30, 3, 0.5) }} />
      <Crate x={ROW.bird} id="zoo.crate.bird" />
      <Bird position={[ROW.bird, B + CRATE, 0]} yaw={0.4} pose={{ ...life(7), head: [0.3 * Math.sin(f / 18), 0], chew: f % 40 < 6 ? 1 : 0 }} flap={0} />
      <Crate x={ROW.fish} id="zoo.crate.fish" />
      <group position={[ROW.fish, B + CRATE, 0]}>
        <Part geom={cyl(0.1, 0.085, 0.07, 28)} color="#5e88b0" position={[0, 0.035, 0]} tag={{ id: "zoo.tub", restOn: "zoo.crate.fish" }} />
        <Part geom={cyl(0.088, 0.088, 0.004, 28)} color="water" position={[0, 0.062, 0]} cast={false} tag={{ id: "zoo.water", solid: false }} />
        <group position={[0, 0.17 + 0.012 * Math.sin(f / 9), 0]} rotation={[0.25, 0.9, 0.2 * Math.sin(f / 9)]}>
          <Fish len={0.2} swim={sway(f, 30, 1.6)} stripes="#fbf3e6" color="orange" belly="#f7c48a" />
        </group>
      </group>
      <Crate x={ROW.hand} id="zoo.crate.hand" />
      <group position={[ROW.hand, B + CRATE, 0]} rotation={[0, 0, f < C.paw ? 0.12 * Math.sin(f / 14) : 0]}>
      <group position={[0, 0.232, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <HumanHand curl={fist} sleeve="shirt" arm={0.19} id="zoo.hand">
          {pop ? (
            <group position={GRIP_AT}>
              <Part geom={cyl(GRIP_R, GRIP_R, 0.15, 10)} color="#f4efe2" position={[-0.035, 0, 0]} rotation={[0, 0, Math.PI / 2]} tag={{ id: "zoo.pop.stick" }} />
              <Part geom={cyl(0.04, 0.04, 0.018, 28)} color="#e8607a" position={[-0.143, 0, 0]} tag={{ id: "zoo.pop.candy", touch: ["zoo.pop.stick"] }} />
            </group>
          ) : null}
        </HumanHand>
      </group>
      </group>
    </group>
  );
};
