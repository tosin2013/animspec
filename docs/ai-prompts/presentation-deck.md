# Presentation deck video

## Scenario

Someone has a talk outline and wants it as a video that looks like a presented slide deck: a title,
points that build one at a time, a code sample, a table, a chart. The host turns each slide into one
clip of an animspec `sequence` and feeds that slide's text and numbers through the frame's `labels`
and `coords`. animspec draws the slides; the host (or an LLM it calls) writes the outline and any
narration.

![bullet points that build](/showcase/slide-bullets.gif)

## Example prompt

```text
Build a "deck to video" renderer with animspec.

1. deck.js (Node 22+, ESM): import { createCanvas } from "@napi-rs/canvas"
   and { drawSpec, validateAnimSpec } from "animspec". Read outline.json: an array
   of slides, each { kind, seconds, ... }, with kinds:
   - "title": { text }            → type-reveal (mode "line", fit "shrink")
   - "bullets": { title, items }  → type-reveal heading + bullet-list
                                     (items joined with "|", marker "check",
                                     past "dim", framesPerItem so every item
                                     lands before the slide ends)
   - "code": { title, code, highlight: [from, to] }
                                   → code-block (code lines joined with the two
                                     characters \n; highlight / highlightTo)
   - "table": { title, rows }      → table-reveal placed under the heading
                                     (x 0.08, w 0.84, y 0.6, h 0.6); each row is
                                     one label, its cells joined with " | "
   - "chart": { title, values, names, highlight }
                                   → data-bars (coords[i].y = value / max,
                                     labels = names) or pie for shares
   Build ONE spec whose `sequence` has one clip per slide ({ from, to } in frames
   at 30 fps, back to back) and validate it once; print result.dropped.
2. Render 1280x720 at 30 fps. For each frame, find its slide and build the
   SignalFrame: labels and coords from that slide only (table rows, chart names
   and values), amplitude 0.3. Inside a clip, schedules (startFrame,
   framesPerItem) count from the clip's own frame 0.
3. Encode to deck.mp4 with ffmpeg (raw RGBA on stdin). Also write one PNG of
   each slide's last frame, for a PDF handout.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

Primitives used, all in the vocabulary ([VOCABULARY.md](../VOCABULARY.md)): `type-reveal`, `bullet-list`,
`code-block`, `table-reveal`, `data-bars`, `pie`, and `caption` with `labelIndex` when a caption shares a
frame with a chart's labels. The [showcase](/showcase) has a slide of each kind with its spec.

## What it yields

- `deck.js`, `deck.mp4`, and one PNG per slide.

## What to check

- Each slide's text comes from the outline through `labels`, `items` or `code`, and nothing is
  hard-coded in the spec.
- Every bullet has appeared before its slide ends: `startFrame + framesPerItem × items` fits in the clip.
- Long titles shrink rather than run off the slide, and long table cells end in an ellipsis instead of
  overflowing.
- Code with a real line break was joined with the two characters `\n` (the validator turns real line
  breaks into spaces).
- Rendering twice gives the same video; `result.dropped` is empty or reported.
