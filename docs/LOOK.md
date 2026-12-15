# The look card

What "the same feel" means, measured once from the reference reel (an illustrated 3D "how it works" Short) and
written down so every video holds it. Every value here lives in `src/kit/style.json`, which every layer reads.
Change the look only there.

## Render
- **Cel shading:** flat colour with one soft shadow band. The shadow side is the same hue, darker and a touch
  cooler. Never hard black shadows, never shiny plastic. (`shading.mode: "band"`, built into `toon()`.)
- **Ink:** warm brown-black `#2a1d16`, thin: about 2.6 px near, 1.5 px far, on silhouettes and a few creases. It
  comes from the post pass (depth and normal edges). Painted textures carry their own darker lines.
- **Textures are painted, not photos:** wood with grain streaks, darker plank edges and nail dots; grass with short
  strokes; stone with thin joints. Use `src/kit/paint.ts`, or add a painter there.
- **Distance:** the background is softer and paler (haze from 7 m to 60 m), never heavily blurred.
- **Palette:** warm and a little muted. Pick from `style.json` palette names (`"wood"`, `"red"`, `"copper"`...).
  Fully saturated primaries look like toys.

## World
- One believable place, lived in: a table or bench as the stage, a ground with texture, a far set (fence, house,
  hills, trees). Sets in `src/kit/sets/`: garden, lake, workshop, kitchen, studio.
- Real scale in metres. A drone is 0.45 m across, a person 1.75 m, a table top 0.77 m high.
- Characters are blocky and friendly (`src/kit/character.tsx`), never realistic. Animals the same (`creatures.tsx`).

## Subject
- The hero is built from simple solids with a few honest details (screws, wires, labels of colour). Bevelled boxes,
  not sharp ones (`box()` rounds every edge).
- Cut-aways explain: open the shell (leave out its front, or a `lathe` with an arc under a full turn) so the inside
  shows with its outlines, and light the active part. See-through shells lose their ink outline.

## Overlays
- **Captions:** one word at a time, lowercase, white, heavy rounded sans (Nunito 900), thin dark outline, about
  66 px on a 1080 frame, centred at 66 % height. Each word pops in on the frame it is spoken.
- **Arrows and rings:** thin coloured tubes with a flat head: blue clockwise, red counter-clockwise, yellow for
  force or "up". Big ring around the whole object for a turn of the whole thing.
- **Labels:** a white pill with dark text and outline, pinned to the part, same size on screen at any distance.
- **Slow motion tag:** a clock icon and small uppercase text while a beat is slowed.
- **End card:** one big yellow word with a dark outline at the top.

## Motion and camera
- Low and close: the lens near the stage height, the subject big in frame.
- Slow continuous drift between shots, under 30 degrees a second. Cut on big jumps (a barely-there whoosh, at most one every 4 seconds).
- Top-down for any spin or layout diagram.
- Parts arrive one at a time, on the word that names them, with a quick spring that settles without passing its
  full size, each grown from where it touches its surface. Rings and arrows may overshoot. Labels fade in over
  about 5 frames. Things that leave shrink or fade over about 6 frames, never just vanish.
- The finished hero opens the video, alive: hovering, breathing or turning. The active part is lit warm.
- No stretch longer than 3 seconds without a cut; a drift inside a beat pushes in a little and orbits a little.
- Nothing ever passes through anything else, still or moving: hands, paws, props, parts and surfaces.
- A new thing to look at about every 1 to 2 seconds; speech brisk, about 2.7 to 3.0 words a second, and the whole video 55 to 70 seconds.
- Spinning parts strobe or seem to run backwards when they turn too far between frames: past about 162 / n
  degrees a frame for n blades (54 for a 3-blade prop, 32 for a 5-blade fan), 60 for anything without blades.
  Slow them for the shot, or fade the blades into a `SpinBlur` disc. The probe checks parts tagged `spin`.

## Sound
- A clear friendly narrator (Kokoro, local), a light plucked music bed ducked under the voice, a pop for every
  part, a soft air whoosh on some cuts (quiet, never on top of the voice), a hum for motors, a ding for labels, a sparkle on the end card.
