import words from "./audio/words.json";
import { timeline, type Word } from "../../src/kit/timeline";
import { shot, topDown, type Key, type V3 } from "../../src/kit/camera";
import { TABLE_Y } from "../../src/kit/sets/garden";

/** Every event is keyed to a spoken word: at("word"), at("word", { line: 3 }), T.lineStart(n), T.lineEnd(n). */
export const FPS = 30;
export const T = timeline(words as Word[], FPS);
const at = T.at;

const fix9 = T.lineStart(9);
export const E = {
  tiny: at("tiny", { line: 0 }),
  wideHook: at("bookshelf", { line: 0 }),
  introEnd: T.lineStart(1),
  boardsIn: at("cedar"),
  cedarLabel: at("resists"),
  sides: at("sides"),
  shelves: at("shelves"),
  measure: at("measure"),
  twice: at("twice"),
  cut: at("cut", { line: 3 }),
  cutDone: at("cut", { line: 3 }) + 22,
  same: at("same", { line: 3 }),
  screws: at("screws", { line: 4 }),
  rust: at("rust"),
  secret: at("secret"),
  hole: at("pilot", { line: 5 }),
  why: T.lineStart(6),
  shoves: at("shoves"),
  near: T.lineStart(7),
  split: at("split", { line: 7 }),
  clears: at("clears"),
  tight: at("tight"),
  fixSides: fix9,
  // shelf k is fixed on these words; the top one (3) first, so no board ever passes over a fixed one
  fixShelf: [at("time"), at("one", { line: 9 }), at("between"), at("each")],
  square: at("square"),
  diagonals: at("diagonals"),
  same2: at("same", { line: 10 }),
  ends: at("seal"),
  grain: at("grain"),
  stand: at("stand"),
  fence: at("fence"),
  fill: at("fill"),
  end: T.lineStart(14),
  endWide: at("shelf", { line: 14 }),
};

/** Where things are (metres): loose boards in the middle, the shelf stack at +x, the two demo blocks at the front. */
export const DEMO: V3 = [-0.22, TABLE_Y, 0.3];
export const STACK_X = 0.78;
const MID: V3 = [0, TABLE_Y + 0.05, 0];
const SIDES: V3 = [0, TABLE_Y + 0.02, -0.15];
const STACK: V3 = [STACK_X, TABLE_Y + 0.06, 0];
const SAW: V3 = [STACK_X + 0.05, TABLE_Y + 0.11, 0.12];
const HOLE: V3 = [0.59, TABLE_Y + 0.1, -0.05];
const END: V3 = [0.6, TABLE_Y + 0.125, 0.3125];
const RISE: V3 = [0.85, 0.75, -0.65];
const WALL: V3 = [1.15, 0.75, -1.25];
const HOOK: V3 = [1.15, 0.74, -1.25];
const SCREWS: V3 = [0.42, TABLE_Y + 0.04, 0.33];
/** The pilot-hole screw on the finished shelf's left side, middle joint: the hook and the payoff look at it. */
export const HEAD: V3 = [0.823, 0.808, -1.323];
/** Shot list: low and close, slow drift between keys, { cut: true } on big jumps (a whoosh plays on each cut).
 *  The shelf is 1.2 m long and the frame is tall, so table shots look down its length (azimuth near 90). */
const over = (at: number, target: V3, h: number, o: { cut?: boolean } = {}): Key =>
  ({ at, pos: [target[0] + h * 0.06, target[1] + h, target[2]], look: target, ...o });
const TA: V3 = [DEMO[0] - 0.17 + 0.105, TABLE_Y + 0.04, DEMO[2]];
const TB: V3 = [DEMO[0] + 0.17 + 0.105, TABLE_Y + 0.04, DEMO[2]];
const FILL: V3 = [1.65, 1.32, -1.25]; // aimed high so the cheering hands sit below the end card
export const SHOTS: Key[] = [
  shot(0, HOOK, 2.6, 9, 34),
  shot(E.tiny, HEAD, 0.72, 10, -58, { cut: true }),
  shot(E.wideHook - 1, HEAD, 0.6, 12, -50),
  shot(E.wideHook, HOOK, 2.45, 10, 26, { cut: true }),
  shot(Math.round((E.wideHook + E.introEnd) / 2), HOOK, 2.25, 11, 18),
  shot(Math.round((E.wideHook + E.introEnd) / 2) + 1, [1.15, 0.95, -1.25], 1.3, 6, -24, { cut: true }),
  shot(E.introEnd - 1, [1.15, 0.95, -1.25], 1.15, 8, -34),
  shot(E.introEnd, MID, 2.7, 34, 66, { cut: true }),
  shot(E.cedarLabel - 1, MID, 2.6, 35, 70),
  shot(E.cedarLabel, MID, 1.35, 28, 40, { cut: true }), // closer on the cedar while it is named
  shot(E.sides - 1, MID, 1.25, 30, 30),
  shot(E.sides, SIDES, 1.7, 26, 78, { cut: true }),
  shot(E.shelves - 1, SIDES, 1.6, 28, 84),
  shot(E.shelves, STACK, 1.3, 28, 58, { cut: true }),
  shot(E.measure - 1, STACK, 1.2, 32, 48),
  shot(E.measure, SAW, 1.0, 38, 52, { cut: true }),
  shot(E.cutDone + 8, SAW, 1.05, 42, 64),
  shot(E.screws, SCREWS, 0.78, 28, 12, { cut: true }),
  shot(E.secret, SCREWS, 0.72, 30, 2),
  shot(E.secret + 8, HOLE, 1.0, 30, 60, { cut: true }),
  shot(E.why - 2, HOLE, 0.92, 34, 72),
  shot(E.why, TA, 0.58, 30, -48, { cut: true }),
  shot(E.split - 1, TA, 0.53, 31, -42),
  shot(E.split, TA, 0.34, 52, -30, { cut: true }), // in close and from above as it splits
  shot(E.clears - 5, TA, 0.3, 56, -20),
  shot(E.clears - 4, TB, 0.58, 30, 40, { cut: true }),
  shot(E.fixSides - 1, TB, 0.5, 32, 28),
  shot(E.fixSides, MID, 2.6, 42, 76, { cut: true }),
  shot(E.square - 4, MID, 2.5, 46, 86),
  over(E.square, [0, TABLE_Y, 0], 2.45, { cut: true }),
  over(E.ends - 1, [0, TABLE_Y, 0], 2.35),
  shot(E.ends, END, 0.34, 14, 68, { cut: true }), // close on the board end, a little to the side so the brush reads
  shot(E.grain - 1, END, 0.31, 15, 73),
  shot(E.grain, END, 0.62, 26, 48, { cut: true }), // back out: the whole board end, brush working
  shot(E.stand - 1, END, 0.56, 28, 56),
  shot(E.stand, RISE, 3.6, 16, 36, { cut: true }),
  shot(E.fence + 6, WALL, 2.8, 12, 12),
  shot(E.fill, FILL, 4.5, 8, 4),
  shot(E.end, HEAD, 0.66, 10, -58, { cut: true }),
  shot(E.endWide - 1, HEAD, 0.56, 12, -50),
  shot(E.endWide, FILL, 4.5, 8, 10, { cut: true }),
  shot(T.total, FILL, 4.3, 9, 4),
];
