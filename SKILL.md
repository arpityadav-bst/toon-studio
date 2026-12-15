---
name: toon-studio
description: Make a 60 to 90 second vertical "how it works" explainer Short (1080x1920) in an illustrated toon-3D look (cel shading, thin brown ink, painted textures, one-word pop captions, a friendly narrator) from any topic, such as "how a drone stays level", "how a fan works", "a person goes fishing". Built in code with Remotion and three.js; local free voice and sound; fal.ai only for an optional painted backdrop. Use when someone asks for a toon explainer, a "how X works" Short, or names toon-studio.
---

# toon-studio

You turn one sentence into a finished Short that looks and moves like `docs/LOOK.md`. Read that file first: it is
the target, and every judgment below is against it. Everything is code: the kit in `src/kit/`, a video in
`videos/<slug>/`. Copy patterns from `videos/drone/`, the golden example.

## Setup (once per machine)
`npm ci`, then `npx remotion browser ensure`, then `node tools/doctor.mjs` (checks Node 20+, ffmpeg, WebGL; writes
`~/.toon-studio/config.json`). Remotion needs a Company License for companies over 3 people: see README.

## The steps

**1. Brief.** `node tools/new.mjs <slug> --set garden|lake|workshop|kitchen|studio`. Fill `brief.json`: the hero (the
one object the video is about), how it works in one sentence (`how`, required), three reveals (each a thing the
viewer did not know), the set, any characters. Pick the set by where the thing really lives: garden table for
outdoor gear, workshop bench for machines and tools, kitchen counter for appliances, lake for water, `studio` only
when nothing else fits.
- **A story, not a mechanism** ("a person goes fishing", "a dog fetches a ball"): find the "how" inside it (how the
  reel's drag works, why the bobber floats). Offer the person three angles in one line each and take the best.
- **An idea with no object** ("how Wi-Fi works", "how interest grows"): pick a physical stand-in on the set (a
  router sending rings, coins stacking) and build that.
- **Big things become a model on the table** (a car, a helicopter, a ship, a house): build a toy-scale version
  under about 1 m. Ink, haze and shadows are tuned for that size. Tiny things (a watch, a zipper) scale up to
  hand size, about 0.2 to 0.5 m.
- **Decline or change:** real brand logos, real people, weapons, children (use adults). Say why in one line.
- Write `videos/<slug>/run.json` (`{"stage": "brief"}`) and update its stage after every step and both stops
  (`"scriptApproved": true`, `"stillsApproved": true`). After a break or a lost context, read it first and go on
  from there.

**2. Facts.** Research the topic on the web and fill `facts.json`: every claim the script will make, each with an
id, a source and the date checked. Directions (which way it spins, flows, tilts) are facts too. No claim, no line.
With no web access, mark each claim `"checked": "unverified"` and tell the person in the final report.

**3. Script.** 12 to 18 lines in `script.json`, 150 to 200 words, one idea per line, plain spoken English.
- Line 1 is the hook: a promise or a surprise about the hero, shown with the finished hero on screen.
- Then build the thing up part by part, one reveal per few lines, and end on the payoff in one short line.
- Write numbers and symbols as they are said ("four thousand", "degrees").
- On screen (labels) use the correct term ("stator", "impeller"). Comparisons belong in the voice and say "like"
  ("the coils work like a row of magnets taking turns").
- Hand the script to a fresh agent with only `brief.json`, `facts.json` and `script.json`, asking: "Is every line
  backed by a claim in facts.json? Which line is confusing to someone who knows nothing about this? Where would
  you scroll away? Answer line by line." Fix, then **stop and show the person the script** (stop 1 of 2).

**4. Timings.** `node tools/estimate.mjs <slug>` gives placeholder word timings, so you can build before the voice.

**5. Build.** In `videos/<slug>/`:
- `story.ts`: events keyed to spoken words (`at("magnets")`, `T.lineStart(3)`), and the shot list (`shot()`,
  `topDown()`, `{ cut: true }` on big jumps). Never hard-code frame numbers.
- Parts in their own files, built from the kit: `box`, `cyl`, `ball`, `lathe`, `tube`, `blade`, `gear`,
  `extrude` (`src/kit/parts.ts`, `toon.tsx`). Real sizes in metres. Tag every solid part
  (`tag={{ id: "fan.rotor.blade1", solid: true }}`), parts that rest on something (`restOn: "table"`), and the hero.
  Parts that touch by design must share the first two id segments (`fan.rotor.blade1` and `fan.rotor.hub`) or list
  each other in `touch: ["fan.motor"]`; otherwise the probe calls it a clip. Set surfaces to rest on: garden
  `"table"`, workshop `"bench"`, kitchen `"counter"`, lake `"dock"`, any set `"ground"`.
- Mechanisms: `meshAngle` in `parts.ts` (gears that mesh turn opposite ways); in `src/kit/mech.tsx`: `beltAngle`
  (chain or belt, same way), `crank` (pistons, pumps), `<Rope>` for any line that moves (never `tube`, which is cached), `<SpinBlur>`
  for blades too fast to draw. Tag spinning parts `{ spin: degreesPerFrame, blades: n }`; the probe fails a strobe.
- Cut-aways: show the inside with an open shell (`lathe(..., arc)` below a full turn, or the shell built without
  its front half), not a see-through one: see-through parts lose their ink outline. A loop of flow (a cooling
  circuit) is `<Flow closed />`.
- People: `<Person pose={POSES.hold} />` with `blend()` and `walk()` (`src/kit/character.tsx`). Animals and plants:
  `creatures.tsx`. Water: `water.tsx`. Air, current or fluid moving: `<Flow path={...} />`.
- Explain with `SpinArrow`, `Arrow`, `Halo`, `Label` (`explain.tsx`), `SlowMoTag`, `EndCard` (`Overlays.tsx`).
- `Video.tsx`: the scene inside `<World>`, captions in the overlay, and `SOUNDS` cues (`pops()`, `cutWhooshes()`,
  a `hum` for anything that spins).
- Every motion comes from `useCurrentFrame()`. Never `Math.random` (use `rng(seed)`), never clocks, never `useFrame`.

**6. Check, look, fix.** Repeat until clean:
- `node checks/check.mjs <slug>` (determinism, files, script, pacing) must print PASS.
- `node tools/stills.mjs <slug> beats` renders the middle of every line to `out/stills/`. Look at every still
  against `docs/LOOK.md`: is the subject big and clear, does each still show what its line says, is anything
  floating, clipping, cut off, too dark, or off-palette?
- `node tools/probe.mjs <slug>` finds parts passing through each other, floating or sinking, the camera inside
  something, the hero out of frame. It must print PASS.
- **Stop and show the person the stills** (stop 2 of 2).

**7. Voice and sound.** `node tools/voice.mjs <slug>` (local Kokoro with exact word timings; first run downloads
about 326 MB once). The timings move, so run stills and probe again. Then `node tools/sound.mjs <slug>`.

**8. Render.** `node tools/render.mjs <slug> --preview` (half size, quick), watch it, then
`node tools/render.mjs <slug>` and `node tools/encode.mjs <slug> --share`. The file is `out/<slug>.mp4`.

**9. Final review.** A fresh agent watches the final file against `docs/LOOK.md` and the facts, scores each LOOK.md
section from 1 to 10, and lists anything that looks glitchy, wrong or dull. Fix and re-render what it finds; never
call the video finished while any section scores under 8. Then hand over the file, the cost, and any unverified
facts.

## Pitfalls the test videos found (check these before the probe does)
- **Frame width.** The frame is tall: at distance d it shows only 0.39 d metres across (0.69 d tall). A 0.5 m
  drone needs d of about 1.5; a 1.2 m shelf lying on a table needs the camera looking down its length (azimuth
  near 90) or about 2.7 m away. Size every shot from this, not by eye.
- **No 180-degree turns.** When a part moves from a "lying" pose to a "built" pose, the two rotations must differ
  by one simple turn (90 degrees about one axis). If the lying pose points the part's long axis the other way,
  the blend swings it through the table. Check the axis each pose sends the part's length to.
- **Lift, turn, set down.** A part that moves into place rises first, turns while travelling, and descends last,
  so it never sweeps through what is under it. Take stacked parts from the top, and fix shelves farthest first so
  no part travels over one already fixed.
- **Wood grain runs along the box's x.** Build every board with its length along x (`box(length, t, w)`) and
  rotate the Part to stand it up; otherwise the grain runs across the board and reads as a zigzag.
- **Lathe profiles go from the bottom up** (`[[r, 0], [r, h]]`): a profile listed the other way round turns the
  normals inward and the part renders black.
- **Keep ids specific inside one hero** (`kettle.shell`, `kettle.disc`, `kettle.switch`): parts sharing two id
  segments are never checked against each other, so one id for the whole hero hides every clip inside it.
- **Arrows end-on read as blobs.** Put the camera so force arrows run across the screen, not toward it.
- **Labels stay inside the frame** of their shot: anchor them near what the camera aims at. `Label` clamps itself
  into the safe area and above the caption band, so a label anchored off screen sits at the edge nearest its part.
- **Subject against set.** Never put a wooden subject on a same-coloured table: `<GardenSet tone="weathered" />`
  gives a grey-brown table that a cedar or pine subject stands out from.
- **Show the change big.** A split, a crack or a gap must open by centimetres, not millimetres, and run the way it
  really does (wood splits along the grain).
- **No hold longer than 3 seconds.** Add a cut or a new angle inside any long line.
- **Drops settle above the base**: fall, then a small bounce that never goes below; `restOn` only once settled.
- Stills take a comma list of frames, or `beats` plus extra frames: `node tools/stills.mjs <slug> beats,120,900`.
  Add `--sheet` to also write `out/stills/sheet.jpg`, all stills tiled on one image, quick to look over.
- For the final review, give the reviewer frame sheets: `ffmpeg -i out/<slug>.mp4 -vf
  "fps=2,scale=270:-2,tile=6x4" out/review/sheet_%02d.jpg` (each sheet is 12 seconds).

## When a part is too hard to model in code
In this order:
1. Build it from more primitives. This is almost always enough, and always the most on-style.
2. A CC0 model you download into `videos/<slug>/assets/`, with its source and licence written in
   `videos/<slug>/assets/SOURCES.md`. Show it with `<Model file="v/<slug>/assets/x.glb" height={0.3} id="x" />`,
   which gives it the house look.
3. `node tools/model3d.mjs <slug> <name> "<the object>"`: fal image, fal image-to-3D, shrunk to under 5 MB.
A painted far backdrop can come from fal (`node tools/plate.mjs`), optional. AI images only guide shapes and
colours or sit far away as a backdrop: never put one on screen as the subject. At most two regenerations of any
AI piece, then ask the person. Tell the person the total from `videos/<slug>/cost.csv` at the end.

## Rules
- Never copy another video's script, shots or characters. Our own words and shots.
- Never show a claim that is not in `facts.json`.
- Keep the kit generic: anything topic-specific goes in `videos/<slug>/`. A part that more videos need moves to
  the kit.
- Code files stay under 300 lines.
- One video that throws on load (a missing word in `at()`) breaks every composition: fix it, or move its folder
  out of `videos/` while you work on another.
- When the person corrects something that would happen again on another topic, add it to "Pitfalls" above in
  the same session, so the next video does not repeat it.
