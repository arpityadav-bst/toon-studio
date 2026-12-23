<img src="https://raw.githubusercontent.com/arpityadav-bst/arpityadav-bst/main/art/banner-toon-studio.webp" width="100%" alt="Toon Studio: one sentence in, a toon 3D explainer out" />

**[More of my work](https://appyships.pages.dev)**

A Claude Code skill that turns one sentence ("how does a drone stay level?", "a person goes fishing", "how a
fan moves air") into a 60 to 90 second vertical explainer Short in an illustrated toon-3D look: cel shading,
thin warm ink, painted wood and grass, one-word pop captions, a friendly narrator, light music and sound effects.

Everything is built in code (Remotion + three.js). The voice (Kokoro) and all sound run locally for free. fal.ai is
optional: only for a painted far backdrop or a model too hard to build in code.

`videos/drone/` is the worked example: "Why every drone needs a gyroscope".

## Setup

Needs Node 20+, ffmpeg on the PATH, and a machine with a GPU or integrated graphics.

```
npm ci
npx remotion browser ensure
node tools/doctor.mjs
```

`doctor` checks everything, finds the WebGL option that works on your machine and saves it. Run
`npx remotion browser ensure` again after every `npm ci` (it clears the browser download).

For fal (optional): put `FAL_KEY=<your key>` in `~/.toon-studio/.env`. Without it, `tools/plate.mjs` makes a
free placeholder so the whole flow still runs.

For free models (optional): searching Sketchfab needs nothing. To download from it, make a free Sketchfab
account and add `SKETCHFAB_TOKEN=<token from sketchfab.com/settings/password>` to the same file. A free
`POLYPIZZA_KEY` (poly.pizza/settings/api) adds Poly Pizza's low-poly models to the search.

## Use it

Open this folder in Claude Code (its `CLAUDE.md` points Claude at the skill) and ask: "make a toon-studio video
about how a ceiling fan works". Claude follows `SKILL.md`: brief, facts, script (you approve it), build, stills (you approve them), voice, sound, render. Finished
file: `videos/<slug>/out/<slug>.mp4`.

By hand, the tools are:

| Step | Command |
|---|---|
| New video | `node tools/new.mjs <slug> --set garden\|lake\|workshop\|kitchen\|studio` |
| Placeholder timings | `node tools/estimate.mjs <slug>` |
| Static checks | `node checks/check.mjs <slug>` |
| One look: probe, stills and motion sheets on one bundle | `node tools/look.mjs <slug> [--from s --to s] [--final]` |
| Look stills | `node tools/stills.mjs <slug> beats` |
| Glitch probe | `node tools/probe.mjs <slug>` |
| Motion sheets for the polish gate | `node tools/motion.mjs <slug>` (then `docs/REVIEW.md`) |
| Voice (local) | `node tools/voice.mjs <slug>` |
| Sound (synthesized) | `node tools/sound.mjs <slug>` |
| Preview, render, encode | `node tools/render.mjs <slug> --preview`, `node tools/render.mjs <slug>`, `node tools/encode.mjs <slug>` |
| Free model (Sketchfab, Poly Pizza) | `node tools/assets.mjs <slug> search "low poly panda"`, then `get <n> <name>` |
| Model too hard for code (fal) | `node tools/model3d.mjs <slug> <name> "a vintage toaster"` |
| Painted backdrop (optional) | `node tools/plate.mjs <slug> "a wooden fence, a house wall, green hills"` |
| Live preview | `npm run studio` |

## What it costs

A video made only from code, or with free models, costs nothing. A painted backdrop is one fal image call (a few cents); an image-to-3D
model is one fal call (under half a dollar). Every fal call is cached and written to `videos/<slug>/cost.csv`.
The first voice run downloads the Kokoro model (about 326 MB) once.

## Licences

The skill's own code is MIT (see `LICENSE`). Third-party parts and their licences are listed in `NOTICE`.

**Remotion is not free for every company.** Its licence allows free use for individuals, non-profits and
companies with up to 3 employees; larger companies need a Remotion Company License
(https://www.remotion.dev/license). Check before using this at work.

## Layout

- `src/kit/`: the shared kit (materials, parts, sets, characters, camera, captions, overlays, post ink, probe)
- `videos/<slug>/`: one folder per video (brief, facts, script, story, scene, audio, out)
- `tools/`: render, voice, sound, probe, stills and setup scripts
- `checks/`: static checks
- `docs/LOOK.md`: the look every video must hold
- `docs/REVIEW.md`: the polish gate, a fresh reviewer against `docs/reference/` (frames from the drone, the bar)
- `tests/prompts.md`: twenty test topics and what tends to go wrong on each
