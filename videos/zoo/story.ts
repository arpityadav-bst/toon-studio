import { shot, type Key, type V3 } from "../../src/kit/camera";

/** The zoo: a silent 20 s gallery of the creature kit. No voice, so frames are fixed here (30 fps). */
export const FPS = 30;
export const TOTAL = 600;
export const B = 0.01; // the patio pavers' top

/** Where each preset stands in the row (x along the patio, all facing the camera side, +Z). */
export const ROW = { bear: -1.52, panda: -0.88, monkey: -0.3, dog: 0.1, cat: 0.5, rabbit: 0.84, bird: 1.1, fish: 1.37, hand: 1.62 };
export const CRATE = 0.16; // crate height under the bird, the fish tub and the hand

/** Close-up windows. */
export const C = { paw: 330, hand: 405, tail: 480, face: 545 };

const at = (x: number, y: number, z = 0): V3 => [x, B + y, z];
/** The panda's raised left front paw (worked out from its pose in gallery.tsx). */
const PAW = at(ROW.panda + 0.26, 0.5, 0.2);

/** Shot list: a wide look down the row, a slow dolly past every preset, then four close-ups. */
export const SHOTS: Key[] = [
  shot(0, at(0.1, 0.3), 5.6, 8, 64),
  shot(58, at(0.1, 0.3), 5.4, 9, 58),
  shot(60, at(ROW.bear, 0.4), 1.75, 9, 24, { cut: true }),
  shot(88, at(ROW.bear + 0.12, 0.38), 1.7, 10, 16),
  shot(90, at(ROW.panda, 0.45), 1.7, 8, 18, { cut: true }),
  shot(118, at(ROW.panda + 0.08, 0.45), 1.65, 9, 10),
  shot(120, at(ROW.monkey, 0.27), 1.05, 8, 20, { cut: true }),
  shot(148, at(ROW.monkey + 0.05, 0.27), 1.0, 9, 12),
  shot(150, at(ROW.dog, 0.3), 1.15, 9, 30, { cut: true }),
  shot(178, at(ROW.dog + 0.05, 0.3), 1.1, 10, 22),
  shot(180, at(ROW.cat, 0.22), 0.85, 10, 26, { cut: true }),
  shot(208, at(ROW.cat + 0.04, 0.22), 0.82, 11, 18),
  shot(210, at(ROW.rabbit, 0.2), 0.75, 9, 18, { cut: true }),
  shot(238, at(ROW.rabbit + 0.03, 0.2), 0.72, 10, 10),
  shot(240, at(ROW.bird, CRATE + 0.11), 0.62, 8, 22, { cut: true }),
  shot(268, at(ROW.bird + 0.02, CRATE + 0.11), 0.6, 9, 14),
  shot(270, at(ROW.fish, CRATE + 0.15), 0.58, 8, 30, { cut: true }),
  shot(298, at(ROW.fish, CRATE + 0.15), 0.55, 9, 22),
  shot(300, at(ROW.hand, CRATE + 0.22), 0.7, 6, 14, { cut: true }),
  shot(328, at(ROW.hand, CRATE + 0.22), 0.68, 7, 6),
  shot(C.paw, PAW, 0.62, 4, 16, { cut: true }),
  shot(C.hand - 1, PAW, 0.58, 6, 8),
  shot(C.hand, at(ROW.hand - 0.05, CRATE + 0.3), 0.78, 12, -8, { cut: true }),
  shot(C.tail - 1, at(ROW.hand - 0.05, CRATE + 0.3), 0.74, 14, -18),
  shot(C.tail, at(ROW.cat - 0.05, 0.33, -0.2), 0.8, 34, -150, { cut: true }),
  shot(C.face - 1, at(ROW.cat - 0.05, 0.33, -0.2), 0.76, 36, -162),
  shot(C.face, at(ROW.rabbit, 0.27, 0.12), 0.48, 6, 14, { cut: true }),
  shot(TOTAL, at(ROW.rabbit, 0.27, 0.12), 0.44, 7, 6),
];
