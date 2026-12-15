# The polish gate

A video is not shown to the person, and not rendered in full, until a fresh reviewer passes it here. The builder
never judges their own work: they have seen every frame being made and no longer see it fresh. Run it at step 6
(before stop 2), and at step 9 only if something changed after it passed.

## What to give the reviewer

Spawn ONE fresh agent that has not seen the build, and keep it for every round (send it the next round with
SendMessage, in the foreground, and wait for its verdict). A new reviewer each round scores from scratch and raises
new points, so the rounds never settle. Give it only:
- `docs/LOOK.md` (the target) and this file
- `docs/reference/`: frames from the golden drone video. This is the bar.
- the video's `brief.json`, `facts.json` and `script.json`
- the stills sheet and every motion sheet (`node tools/look.mjs <slug> --final` makes both: 6 seconds of motion
  per sheet, 4 frames a second)

If you cannot spawn an agent, say so to the person: the gate was not run blind.

## The checklist (the same every round)

> You are the last check before a person sees this video. Compare it, sheet by sheet, against the reference
> frames and LOOK.md. The reference is the bar, not "good for a first try". Look at every frame on every sheet.
> Answer ONLY these items, each as "ok" or a list of problems (sheet, frame position, what, the smallest fix):
>
> 1. **Cutting through:** a part into or through another; a hand, paw or prop into a body; an arrow, rope or label
>    crossing a solid it should not; a part sinking into a surface.
> 2. **Odd shapes:** a limb, finger or bone that reads as a block, a sausage or a comb; seams and floating bits at
>    joints; an unappealing face; a shape nobody would recognise without its label.
> 3. **Framing:** the subject small, dark, or cut off by a sliver at a frame edge; anything behind the caption or
>    under the end card; a background prop touching the subject's outline (a tangent).
> 4. **Motion and pace:** jumps; pops that overshoot; things appearing without a pop or fade; a shot over 3 s; a
>    cut to nearly the same angle; dead air where nothing new appears for 2 s.
> 5. **Labels and arrows:** in frame, readable, beside (not on) what they name, not on each other, captions
>    readable on what is behind them.
> 6. **Scores** 1 to 10, one per LOOK.md section (Render, World, Subject, Overlays, Motion and camera), against
>    the reference: would this sit next to the drone video without looking cheaper?
>
> Mark each problem **video** (only this topic) or **kit** (could happen on any topic). End with PASS only if
> items 1 and 2 are "ok" and every score is 8 or more. Otherwise FAIL.

## Rounds

- Fix every line. A **kit** problem is fixed in the kit (`src/kit/`), a tool, or SKILL.md's Pitfalls, not only
  in this video, and the fix says what it prevents.
- Round 2 and 3 go to the SAME reviewer: the changed sheets (`look.mjs --from --to`), the list of what was fixed,
  and the instruction "judge only your open items and anything new these fixes broke; an item you marked ok stays
  ok unless a fix changed it". Scores move only where something changed.
- At most three rounds. Still failing after three: show the person the sheets and the open items, split into
  video and kit, and ask. If you may not edit the kit, the open kit items go in your report as the fix list.
