# Retro pixel scene

## Scenario

A game developer wants a 16-bit-style title screen, attract loop or trailer card for an original game,
with no image files to manage. From 0.13.0 a `grid` can be placed, sized and coloured with up to 15
named roles, so a sprite is a few lines of text in the spec. Console palette profiles snap everything to
an era's colours, and `led` adds a scrolling sign. The host supplies the score, the title and the beat.

![a sprite with no image file](/showcase/pixel-sprite.png)

## Example prompt

```text
Build a "retro title screen" renderer with animspec.

1. title.js (Node 22+, ESM): import { createCanvas } from "@napi-rs/canvas"
   and { drawSpec, validateAnimSpec } from "animspec". Render with
   creative: true, 384x224 at 30 fps, seed 7.
2. The spec (validate it, print result.dropped):
   { background: "black", profile: "genesis", accent: "#ff3060",
     roles: { o: "#100818", b: "#4a7ad8", s: "#f0d8b0", g: "#ffd040" },
     layers: [
       rings or a star field behind, placed with x / y,
       the hero: grid with solid true, gap 0, cols/rows = the sprite's size,
         colors "o,b,s,accent,g", pattern = rows of digits 1-5 and "."
         joined with "/" (12 to 32 cells a side), x/y/width/height placing
         it; bind its y to an "osc" sine for a gentle bob,
       led with the game's title text, scroll true, effect "glow" ] }
   Design the sprite yourself: an original character, outline in digit 1.
   For square cells: height = width × (384 / 224) × rows / cols.
3. Per frame: labels[0] = "PRESS START" (the led reads it when its text is
   empty), amplitude from a chip track's loudness, or a pulse every 15 frames.
4. Encode 6 seconds to title.mp4 (ffmpeg, raw RGBA on stdin) and save the
   middle frame as title.png.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

Profiles: `gameboy-dmg` (four greens), `genesis` (colours snapped to the console's levels) and `pop`.
Each needs `creative: true`. A digit naming `bg` draws an opaque background cell, so a sprite can hide
what is behind it. Params: [VOCABULARY.md](../VOCABULARY.md).

## What it yields

- `title.js`, `title.mp4` and `title.png`.

## What to check

- The sprite is pixel-exact: `gap: 0` with `solid: true`, and cells come out square.
- The validator reported no digit without a colour (`errors` lists any), and the pattern is 64 × 64 or
  smaller.
- The spec set `creative: true`; without it the colours become an even grey ramp.
- The character, title and music are original.
- Rendering twice gives the same frames.
