# Data story video

## Scenario

An analyst has a small dataset and one claim ("sales rose 40% this quarter") and wants a short narrated
chart video for a report or a social post. Every number on screen must come from the data, with its
source shown. animspec draws the chart, the counting number, the timeline and the name strap; the host
reads the CSV, computes the numbers, and (if wanted) writes the narration with an LLM and voices it.

![a bar chart of the host's numbers](/showcase/data-bars.gif)

## Example prompt

```text
Build a "data story" renderer with animspec.

1. story.js (Node 22+, ESM): import { createCanvas } from "@napi-rs/canvas"
   and { drawSpec, validateAnimSpec } from "animspec". Read sales.csv (month,
   value) and claim.json ({ headline, source, presenter: "Name | Title" }).
   Compute the change between the first and last month yourself.
2. One spec with a `sequence` of clips at 30 fps, back to back (clips can't
   overlap; validate the spec and print result.dropped):
   a. 0-3 s   lower-third, only if a presenter is given: labels[0] = presenter.
   b. 3-7 s   data-bars: one bar per month, highlight the last; values true.
              Frame data: coords[i].y = value_i / max, labels = month names.
   c. 7-10 s  stat-callout: labels[0] = the change as text ("40%"),
              labels[1] = the headline. It counts up to the number.
   d. 10-13 s timeline: labels = the months with an event; the playhead
              advances with the clip's time on its own (period = 3).
   In every clip also put a caption (case "asis", position "top") whose
   labelIndex points just past that clip's own labels, and append
   "Source: <source>" there, so the source is on screen throughout.
   Inside a clip, animation starts from the clip's own frame 0.
3. Render 1280x720 frames, building each SignalFrame from the clip it falls in.
   Encode to story.mp4 with ffmpeg (raw RGBA on stdin). If there is a voiced
   narration track, pass its loudness as amplitude and mux it in.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

Which label each primitive reads matters when several share a frame: `data-bars`, `timeline` and
`table-reveal` read `labels[i]` in order, `stat-callout` reads `labels[0]` (the number) and `labels[1]`
(its caption), and `caption` reads `labels[labelIndex]`. Keep primitives that compete for the same labels
in different clips. Params: [VOCABULARY.md](../VOCABULARY.md).

## What it yields

- `story.js` and `story.mp4` (with the narration muxed in when there is one).

## What to check

- Every number on screen traces back to the CSV; none was typed into the spec or the narration by hand.
- The source line is on screen whenever a number is.
- Bars start from zero, and the values are scaled by the data's own maximum, not adjusted to make the
  claim look bigger.
- `stat-callout`'s count steps at most a few times a second, so it never flashes.
- Rendering twice gives the same video; `result.dropped` is empty or reported.
