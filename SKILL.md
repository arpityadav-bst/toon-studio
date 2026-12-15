---
name: toon-studio
description: Make a 55 to 70 second vertical "how it works" explainer Short (1080x1920) in an illustrated toon-3D look (cel shading, thin brown ink, painted textures, one-word pop captions, a friendly narrator) from any topic, such as "how a drone stays level", "how a fan works", "a person goes fishing". Built in code with Remotion and three.js; local free voice and sound; fal.ai only for an optional painted backdrop. Use when someone asks for a toon explainer, a "how X works" Short, or names toon-studio.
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
viewer did not know), the set, any characters, and `angles` (the ones you offered). Pick the set by where the
thing really lives: garden table for outdoor gear, workshop bench for machines, tools and models of buildings,
kitchen counter for appliances, lake for water, the garden with `<GardenSet table={false} />` for animals, people
and anything that stands on the ground, `studio` only when nothing else fits. Every topic finds its "how":
- **A story, not a mechanism** ("a person goes fishing", "a dog fetches a ball"): find the "how" inside it (how the
  reel's drag works, why the bobber floats). Offer the person three angles in one line each and take the best.
- **A living thing** ("a panda", "a cat"): find one mechanism in its body or behaviour (how a cat lands on its
  feet, how a panda grips bamboo), offer three angles, take the one with a part to build and open. Animals keep
  real scale on the ground (a cat 0.3 m tall); people are 1.75 m. Use the creature kit (step 5) or a free model.
- **A place or a landmark** ("the Burj Khalifa", "a dam"): a toy-scale model on the workshop bench, built in code,
  and the mechanism that makes it work (how its shape fights the wind, how the dam holds the water).
- **An idea with no object** ("how Wi-Fi works", "how interest grows"): pick a physical stand-in on the set (a
  router sending rings, coins stacking) and build that.
- **Big things become a model on the table** (a car, a helicopter, a ship, a house): build a toy-scale version
  under about 1 m. Ink, haze and shadows are tuned for that size. Tiny things (a watch, a zipper) scale up to
  hand size, about 0.2 to 0.5 m.
- **Decline or change:** real brand logos, real people, named characters from films, games or shows, weapons, children (use adults). Say why in one line.
- **Judge every part before building it.** List the hero's main parts and give each a route, in `brief.json`
  as `"routes": {"<part>": "code" | "asset" | "model3d"}` with a few words why. Machines, tools, buildings and
  anything made of boxes, cylinders and turned shapes: `code`. Animals, faces, plants with character, and
  complex organic curves are hard in code: search for a free model now (`node tools/assets.mjs <slug> search
  "low poly <thing>"`), open the contact sheet it writes, and judge the candidates against `docs/LOOK.md`
  before anything is built. Take one only if all are true: simple low-poly or toy shapes (not a photo scan,
  not realistic fur), it reads at once as the thing from the angle the video needs, a pose that fits (an
  animated model plays still), CC0 or CC-BY, not a named character or a brand (fan art is never free, even
  when marked CC-BY), and the faces and size the tool shows are small. None passes: route `code`, and build a
  rough blockout first, render one still and judge it before detailing. Say each route to the person in one
  line with the script.
- Write `videos/<slug>/run.json` (`{"stage": "brief"}`) and update its stage after every step and both stops
  (`"scriptApproved": true`, `"stillsApproved": true`). After a break or a lost context, read it first and go on
  from there.

**2. Facts.** Research the topic on the web and fill `facts.json`: every claim the script will make, each with an
id, a source and the date checked. Directions (which way it spins, flows, tilts) are facts too. No claim, no line.
With no web access, mark each claim `"checked": "unverified"` and tell the person in the final report.

**3. Script.** 12 to 16 lines in `script.json`, 140 to 170 words (55 to 70 seconds at the default brisk voice, about
2.8 words a second), one idea per line, plain spoken English. Cut any line that only repeats or sets up the next.
- Line 1 is the hook: a promise or a surprise about the hero, shown with the finished hero on screen.
- Then build the thing up part by part, one reveal per few lines, and end on the payoff in one short line.
- Write numbers and symbols as they are said ("four thousand", "degrees").
- On screen (labels) use the correct term ("stator", "impeller"). Comparisons belong in the voice and say "like"
  ("the coils work like a row of magnets taking turns").
- Hand the script to a fresh agent with only `brief.json`, `facts.json` and `script.json`, asking: "Is every line
  backed by a claim in facts.json? Which line is confusing to someone who knows nothing about this? Where would
  you scroll away? Answer line by line." Fix, then **stop and show the person the script** (stop 1 of 2).

**4. Voice.** As soon as the script is approved: `node tools/voice.mjs <slug>` (local Kokoro, about 10 seconds, exact
word timings; the first run downloads about 326 MB into `node_modules`, so again after `npm ci`). Build on the real
timings from the start, so nothing has to be checked twice. A script change later means voice again, then
`look --final`. Only when the voice cannot run, `node tools/estimate.mjs <slug>` gives placeholder timings.

**5. Build.** In `videos/<slug>/`. Use the kit before writing your own; a helper more videos could use goes into
the kit, not the video.
- `story.ts`: events keyed to spoken words (`at("magnets")`, `T.lineStart(3)`). Never hard-code frame numbers.
- **Camera (`src/kit/shots.ts`).** Never size a shot by eye or by distance alone: frame what must be on screen with
  `fit(box3(base, size, round), elev, azim)`, or a whole list with `shotList(beats, T.total)`, which cuts in,
  drifts, and adds a second angle to any beat over 3 seconds (wider, higher or lower, turned 60 degrees, so it reads
  as a new shot). `band: "clear"` keeps a detail above the captions; the last shot uses `band: "end"`, below the
  end card's word. Act on the probe's notes: shots over 3 s, and a subject cut off by a sliver at the frame edge.
  Cut on every new idea and change the angle by 30 degrees or the distance by 1.5 times, so a cut never reads as a
  jump. The payoff returns to the hook's shot. Fit `World shadowBox` to the hero and what it stands on.
- **Parts** in their own files, built from the kit: `box`, `cyl`, `ball`, `lathe`, `tube`, `blade`, `gear`,
  `extrude` (`src/kit/parts.ts`, `toon.tsx`), real sizes in metres, each built with its base at its origin.
- **Tags and the probe.** Wrap the hero, and anything else that moves, in `<Assembly id="fan">` (`toon.tsx`): every
  part inside is then checked, tagged or not. Tag the parts you will name or rest (`tag={{ id: "fan.rotor.blade1"
  }}`); a tagged part is solid unless `solid: false`. Parts may overlap only at a joint that never moves. A part
  that turns or slides against another by design (a wheel on its axle, a hinge, a knuckle in its palm, a cap
  riding a growing column) lists the other's exact id in `touch`, never a prefix or a whole assembly. Resting
  parts say what they rest on: garden `"table"` or `"pavers"` (the patio), workshop `"bench"`, kitchen
  `"counter"`, lake `"dock"`, any set `"ground"`.
- **Motion (`src/kit/motion.tsx`).** Parts arrive with `<PopIn at={E.x}>` or `popIn()`: grown from the base, no
  overshoot (`overshoot={1}` only for rings and arrows with nothing beside them). Things that come and go: `life()`
  or `<PopIn until>`. Labels, flows and glows: `fade()` or `envelope()`. The hook shows the finished hero:
  `hooked(f, E.introEnd)`. Landings: `drop()` and a `landing()` thud, `restOn` only once settled. Moving into
  place: `liftMove()`; an assembly turning over: `arcMove()`; parts in a moving parent: `inFrame()`. Spins:
  `spinAngle()` under `maxSpin(blades)`, tagged `{ spin, blades }`, `<SpinBlur>` past it. A finished hero is
  never dead still: `bob()`.
- **Mechanisms:** `meshAngle` in `parts.ts` (meshing gears turn opposite ways); in `src/kit/mech.tsx`: `beltAngle`
  (chain or belt, same way), `crank` (pistons, pumps), `<Rope>` for any line that moves (never `tube`, which is
  cached). A loop of flow (a cooling circuit) is `<Flow closed />`.
- **Cut-aways:** an open shell (`lathe(..., arc)` below a full turn, or the shell built without its front half),
  never a see-through one: see-through parts lose their ink outline.
- **Living things** (`src/kit/body/`, re-exported by `creatures.tsx`). Never build a body, a face or a hand from
  boxes. `videos/zoo/` shows every preset.
  - Presets: `<Cat|Dog|Bear|Panda|Monkey|Rabbit pose position yaw scale id spec />`, `<Bird pose open flap />`,
    `<Fish len swim color />`, `<HumanHand curl thumb right size skin sleeve>{held thing}</HumanHand>`. Each is
    already an Assembly with exact joint `touch` ids. For another animal, copy the nearest spec (`catSpec`,
    `dogSpec`, `bearSpec`, `pandaSpec`, `monkeySpec`, `rabbitSpec`, `birdSpec`), change it, pass it as `spec`.
  - `CreaturePose`: `legs {fl, fr, hl, hr: {swing, spread, bend, wrist}}`, `curl` (digits), `hand` (turn a free
    paw), `head [yaw, pitch]`, `blink`, `twitch`, `chew`, `breathe`, `sway`, `bob`, `roll`. Planted paws stay
    level and the body sets itself on the ground.
  - Motion from the frame: `idle(f, seed)` (all the small life at once), `walkCycle(t, stride)`, `grip`,
    `curlDigits`, `headTurn`, `chew`, `blink`.
  - Parts for something new: `Creature`, `Limb`, `Chain`, `Paw` (`animalPaw`, `humanHand`, `birdFoot`), `Head`,
    `Tail`, `Wing`, `Fin`, `coat(base, marks)` for markings, and the shapes `blob`, `capsule`, `pillow`, `cone`,
    `bone` (anatomy models: knobbed ends, never capsules). A digit's `tip` overrides the paw's claws (a false thumb
    or a dewclaw: `"none"`).
  - People: `<Person>` in `character.tsx`, with `hands={{ grip, gripL }}` for jointed hands (`GRIP_AT` and
    `GRIP_R` put a rod in a closed fist). No preset pose puts an arm through the body.
- Water: `water.tsx`. Air or fluid moving: `<Flow path={...} />`.
- **Explain:** labels are a `Callout[]` list shown with `<Callouts>` (`explain.tsx`): each appears on the word that
  names it, with a ding on the same frame (`dings()`), for at least a second. Give each a `point` (the part) and put
  `at` beside it in clear air, so the pill never sits on what it names; a leader line joins them. Straight `Arrow`s
  and `Rope`s are checked by the probe: route them around parts (`touch` only for what an end is fixed to). Reveal in this order: show the part,
  name it, light it (`lit()`), then the arrow, then what follows. Arrows come before the motion they explain and
  run across the screen. Also `SpinArrow`, `Arrow`, `Halo`, `SlowMoTag`, `EndCard` (`Overlays.tsx`). Fire, sparks
  and anything lit from inside: `<Glow>` (unlit), never a toon `Part`.
- **Sound** (`src/kit/cues.ts`, in `Video.tsx`'s `SOUNDS`): a pop per part, a quiet whoosh on cuts (`cutWhooshes()`, default gain 0.18, never above 0.3), a
  `hum()` under anything that spins, `strokes()` for a tool at work, a `landing()` thud, a sparkle on the end card.
- **Paint:** new surfaces use `paintTex()` from `src/kit/paint.ts`, never a copied canvas helper; `glassTex` and
  `concreteTex` cover towers and kerbs.
- Every motion comes from `useCurrentFrame()`. Never `Math.random` (use `rng(seed)`), never clocks, never `useFrame`.

**6. Check, look, fix.** Each look is one heavy job:
- `node checks/check.mjs <slug>` (determinism, files, script, pacing) must print PASS. It is quick: run it first.
- `node tools/look.mjs <slug>` bundles once, then runs the probe (every 6th frame), the stills sheet (the middle of
  every line) and the motion sheets (6 seconds a sheet). The probe finds parts passing through each other on their
  real shapes, untagged parts, floating or sinking, the camera inside something, the hero out of frame, strobing
  spins. Look at every sheet against `docs/LOOK.md` and `docs/reference/`.
- After a fix, look again at only what changed: `node tools/look.mjs <slug> --from 12 --to 24` (seconds) probes
  that stretch and redoes only its motion sheets. Fix everything you can see in one pass before looking again.
- `node tools/look.mjs <slug> --final` (the whole video, the probe at every 3rd frame) must print PASS before the
  gate. It is never skipped.
- **The polish gate** (`docs/REVIEW.md`): a fresh reviewer, not you, compares the sheets with the reference and
  must say PASS. Every problem that could happen on another topic is fixed in the kit, a tool or the Pitfalls
  below, not only in this video. Rounds after the first get only the sheets that changed and the last findings.
- **Stop and show the person the stills** (stop 2 of 2).

**7. Sound.** `node tools/sound.mjs <slug>`. If the voice was an estimate until now, run the voice, then check and
`look --final` again before going on.

**8. Render.** `node tools/render.mjs <slug>` and `node tools/encode.mjs <slug>` (one heavy job each, or both in
one lock). Hand over `out/<slug>.mp4`, the only file it makes:
portrait 1080x1920, crisp (CRF 20, tuned for animation) and under 70 MB. `silent.mp4` is scratch.

**9. Final review.** If anything changed after the gate passed (a fix, the voice, a timing), the polish gate again
on the changed sheets (`look --final` first). If nothing changed, the gate's PASS stands: the render is the same
frames. Check every fact on screen and in the voice against `facts.json`. Then hand over
the file, the cost, the credit lines in `assets/SOURCES.md` (CC-BY models need them in the post's description),
and any unverified facts.

## Pitfalls the test videos found (check these before the probe does)
Each line is a lesson from a real video. They hold for every topic.
- **Frame with `fit()`, not by eye.** The camera aims 43 % from the top so the subject clears the captions: at
  distance d there is 0.30 d of picture above the aim point, 0.39 d below it, and only 0.12 d before the caption
  line. A tall subject aimed at its middle loses its top. `fit()` counts all of this; mark round subjects `round`.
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
- **Keep ids specific inside one hero** (`kettle.shell`, `kettle.disc`, `kettle.switch`), and keep `touch` to the
  exact pair that pivots: a broad `touch` hides every clip it covers.
- **Joints that bend.** Root each moving part (a finger, a limb, a jaw, a lid) in a sphere or capsule end at its
  pivot, so it stays inside its parent at every angle and no seam or gap opens; then list the pair in `touch`.
  A segment that bends further than its neighbour allows passes through it: limit the angles.
- **Pops grow from the base and never overshoot** into a neighbour: `PopIn` or `popIn()`. Scaling a resting part
  from its centre lifts it off its surface.
- **Props never hide the mechanism.** When a held thing (a cane, a tool, a cup) would cover what the line
  explains, take it away for those lines or frame the shot from the other side.
- **Parts waiting inside others** (a spire inside a core, a piston inside a cylinder) are hidden (`visible`
  false) until they start to emerge, then `touch` the part they slide out of.
- **No near-black fills.** The ink is dark brown: black fur, tyres or glass painted near black lose every inner
  edge. Use a warm dark grey (`#4a4442` or lighter) and keep close-ups on the light side of the part.
- **Arrows end-on read as blobs.** Put the camera so force arrows run across the screen, not toward it.
- **Labels stay inside the frame** of their shot: anchor them near what the camera aims at. `Label` clamps itself
  into the safe area and above the caption band, so a label anchored off screen sits at the edge nearest its part.
- **Subject against set.** Never put a wooden subject on a same-coloured table: `<GardenSet tone="weathered" />`
  gives a grey-brown table that a cedar or pine subject stands out from.
- **Show the change big.** A split, a crack or a gap must open by centimetres, not millimetres, and run the way it
  really does (wood splits along the grain).
- **No hold longer than 3 seconds.** Add a cut or a new angle inside any long line.
- **Drops settle above the base**: fall, then a small bounce that never goes below; `restOn` only once settled.
- **Stacked landings:** a part that lands on another lands without a bounce, or waits until the one below has
  settled (`drop()` takes about 20 frames); otherwise the lower one bounces up into it.
- **People and animals keep clear:** a person's swinging arms reach 0.45 m to the side and a cheer opens them
  wider: walk paths stay 0.55 m off walls and fences and stop 0.65 m from what they stand beside.
- Stills take a comma list of frames, or `beats` plus extra frames: `node tools/stills.mjs <slug> beats,120,900`.
  Add `--sheet` to also write `out/stills/sheet.jpg`, all stills tiled on one image, quick to look over.
- Stills clear `out/stills/` first (`--keep` adds to it), so the folder always matches the current timings.
- **One video per checkout at a time.** Every tool rewrites the shared `src/videos.gen.ts`, and one video that
  throws breaks every composition. Two sessions at once need two clones (or git worktrees). On a shared PC, run
  one render, probe or stills job at a time.

## When a part is too hard to model in code
The route is chosen in step 1. If a part built in code still looks wrong after two fix rounds, change its route:
1. Machines and simple forms: more primitives. This is almost always enough, and always the most on-style.
2. A free model: `node tools/assets.mjs <slug> search "<words>"` lists downloadable CC0 and CC-BY models from
   Sketchfab (and Poly Pizza, low poly, when `POLYPIZZA_KEY` is set) and writes a numbered contact sheet. Judge
   it as in step 1, then `node tools/assets.mjs <slug> get <number> <name>`: it downloads (Sketchfab needs
   `SKETCHFAB_TOKEN`), shrinks it into `assets/<name>.glb` and writes the credit to `assets/SOURCES.md`. Try
   other words ("cartoon", "stylized", "toy") before giving up. Show it with
   `<Model file="v/<slug>/assets/<name>.glb" height={0.3} id="<name>" />`, which gives it the house look.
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
