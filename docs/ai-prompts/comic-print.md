# Comic and pop-art panels

## Scenario

A creator wants comic-style panels or a short motion comic: flat print inks, Ben-Day dots, a starburst
behind the punchline, speed lines, and a character who speaks in a bubble. animspec 0.18.0 draws the
print look natively (the `pop` profile, `halftone`, `burst`); `speed-lines` and `stickman` with
`speech` supply the action and the dialogue. The host writes the script and lays out the panels.

![a pop-art page](/showcase/pop-print.gif)

## Example prompt

```text
Build a "comic panel" renderer with animspec.

1. panels.js (Node 22+, ESM): import { createCanvas } from "@napi-rs/canvas"
   and { drawSpec, validateAnimSpec } from "animspec". Read script.json: an array
   of panels, each { line, action, sfx? }.
2. For each panel, one spec, rendered with creative: true:
   { background: "white", profile: "pop", layers: [
     halftone regions for the backdrop (mode "benday" or "tone", colors one of
       the pop inks, each region bounded by x0/x1/y0/y1 so they tile),
     speed-lines (mode "radial") behind the figure for an action panel,
     burst (fill "yellow", lines true) where the panel has an sfx,
     stickman (style "bold", the panel's action, speech true) ] }
   Validate each spec and print result.dropped.
3. Per frame, labels[0] = the panel's line (40 characters at most; split longer
   lines across panels). amplitude: a gentle 0.3, or a beat on the sfx frame
   so the burst pops (drive "beat").
4. Write each panel's last frame as panel-N.png (1080x1080) and the panels in
   order as motion.mp4, 2 seconds each.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

The `pop` profile is creative mode only, and its inks (yellow, red, blue, cyan, magenta) are named roles
a layer can use as a colour; a spec's own roles win. Halftone regions on one frame share one grid, so
neighbouring regions join without a seam. Params: [VOCABULARY.md](../VOCABULARY.md).

## What it yields

- `panels.js`, one PNG per panel, and `motion.mp4`.

## What to check

- `creative: true` is set; without it the profile and colours fall back to the plain palette.
- The dots never crawl: a halftone with `drive: "level"` breathes in size only, and its grid stays put.
- A burst that inverts does so at most twice a second, and `reducedFlicker` turns it off.
- Speech lines were split by the host, not cut by animspec mid-word.
- Original characters and wording only, no existing comic's characters or panels.
