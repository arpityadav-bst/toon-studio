import words from "./audio/words.json";
import { timeline, type Word } from "../../src/kit/timeline";
import { shot, topDown, type Key, type V3 } from "../../src/kit/camera";
import { TABLE_Y } from "../../src/kit/sets/garden";
import { LEG_H, GYRO_POS } from "./electronics";
import { motorPos } from "./parts";

/** Golden test: why every drone needs a gyroscope. Every event is keyed to a spoken word (CAP-03). */
export const FPS = 30;
export const T = timeline(words as Word[], FPS);
const at = T.at;

export const DRONE_Y = TABLE_Y + LEG_H;
export const HOVER = 0.35;

export const E = {
  introEnd: T.lineStart(1) - 3,
  frameDrop: T.lineStart(1) - 3, // the X lands as the line starts: no empty table
  arms: T.lineStart(1) - 3,
  motors: [0, 1, 2, 3].map((k) => at("brushless") + k * 5),
  close: T.lineEnd(2) - 4,
  clear: at("inside"),
  magnets: at("magnets"),
  coils: at("coils", { line: 3 }),
  spinSlow: at("spins"),
  glowOn: at("switches"),
  glowOff: T.lineEnd(4),
  pullBack: T.lineStart(5) - 4,
  props: [0, 1, 2, 3].map((k) => at("propellers") + k * 5),
  topDown: T.lineStart(6),
  cw: at("clockwise"),
  ccw: at("other"),
  slowTo: T.lineEnd(7) + 6,
  yawIn: at("twisting"),
  yawOut: at("cancel"),
  fc: T.lineStart(8),
  fcLabel: at("controller", { line: 8 }),
  gyro: T.lineStart(9),
  gyroLabel: at("gyroscope", { line: 9 }),
  axes: at("tilt", { line: 10 }),
  takeoff: T.lineStart(11) - 4,
  gust: at("gust"),
  tip: at("tip"),
  catch: at("catches"),
  correct: at("speeds"),
  level: at("level"),
  without: T.lineStart(14),
  flips: at("flips"),
  end: T.lineStart(15),
};

const D: V3 = [0, DRONE_Y + 0.035, 0];
const H: V3 = [0, DRONE_Y + HOVER + 0.03, 0];
const m0 = motorPos(0);
const M0: V3 = [m0[0], DRONE_Y + 0.012, m0[2]]; // aim low so the motor sits above the captions
const G: V3 = [GYRO_POS[0], DRONE_Y + GYRO_POS[1], GYRO_POS[2]];

/** Shot list (MOT-01): low and close, slow drift, cuts on big jumps, top-down for the spin diagram. Azimuths stay
 *  within 0 to 45 degrees so the far plate always covers the view (LOOK-03). */
export const SHOTS: Key[] = [
  shot(0, H, 1.6, 12, 34),
  shot(E.introEnd - 1, H, 1.45, 13, 22),
  shot(E.introEnd, [0, TABLE_Y + 0.05, 0], 1.4, 20, 32, { cut: true }),
  shot(E.frameDrop, D, 1.25, 21, 26),
  shot(E.close - 2, D, 1.1, 23, 20),
  shot(E.close + 16, M0, 0.2, 24, 38),
  shot(Math.round((E.close + 16 + E.glowOn) / 2) - 1, M0, 0.19, 26, 46),
  shot(Math.round((E.close + 16 + E.glowOn) / 2), M0, 0.22, 16, -24, { cut: true }),
  shot(E.glowOn - 1, M0, 0.2, 18, -34),
  topDown(E.glowOn, [m0[0], DRONE_Y + 0.03, m0[2]], 0.26, { cut: true }), // the lit coils chase round, seen from above
  topDown(E.glowOff, [m0[0], DRONE_Y + 0.03, m0[2]], 0.22),
  shot(E.pullBack + 18, D, 1.3, 24, 24),
  topDown(E.topDown, D, 2.0, { cut: true }),
  topDown(E.yawIn - 1, D, 1.9),
  shot(E.yawIn, D, 1.8, 34, 60, { cut: true }), // the twisting forces, seen at an angle
  shot(E.fc - 1, D, 1.7, 38, 70),
  shot(E.fc, [0, DRONE_Y + 0.06, 0], 0.62, 52, 40, { cut: true }),
  shot(E.fcLabel - 1, [0, DRONE_Y + 0.06, 0], 0.56, 50, 32),
  shot(E.fcLabel, [0, DRONE_Y + 0.05, 0], 0.5, 40, -30, { cut: true }),
  shot(E.gyro - 1, [0, DRONE_Y + 0.05, 0], 0.44, 42, -40),
  shot(E.gyro, G, 0.26, 36, -10, { cut: true }),
  shot(E.axes - 1, G, 0.23, 40, 4),
  shot(E.axes, G, 0.25, 30, 40, { cut: true }),
  shot(Math.min(E.axes + 40, E.takeoff - 2), G, 0.23, 34, 26),
  shot(E.takeoff, H, 1.6, 12, 26, { cut: true }),
  shot(E.without - 1, H, 1.6, 11, 14),
  shot(E.without, H, 1.7, 13, 38, { cut: true }),
  shot(E.end - 1, H, 1.65, 14, 32),
  shot(E.end, H, 1.6, 13, 22, { cut: true }),
  shot(T.total, H, 1.45, 12, 30),
];
