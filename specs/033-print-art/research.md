# Research: Print-Art Styles

The benchmarks below were run on 2026-12-06 on the maintainer's arm64 machine, at 1920 × 1080, with `@napi-rs/canvas` (the
pinned version). The gate limits come from `verify/core.ts`: at most **3,000 counted operations** (`fill`, `stroke`,
`fillRect`, `drawImage` and the like; off-screen work isn't counted) and at most **50 ms** for the default layer on a
loud frame. Pixels must stay inside the palette triangle (the palette gate). The default layer must change with the
signal level (the reactivity gate).

## R1. How `halftone` draws a dot screen within the budget

**Decision**: two drawing paths.
- **Uniform screens** (`benday`, `screen-dots`, `screen-lines`, and each screen of `offset`) use one small off-screen
  tile, one cell square with one dot (or one line band), drawn by `createPattern`. The pattern's transform rotates it by
  `angle` about the **frame origin**, and one `fillRect` fills the region, clipped to it.
- **Graded screens** (`tone`, and the screentone modes with `direction` set) use an off-screen canvas in **grid space**
  (axis-aligned, cell size a whole number of pixels). Each cell gets one of 32 pre-drawn dot sprites (radius quantised
  to 1/32 of the cell), chosen by the gradient at the cell's centre in frame space. The canvas is rotated onto the frame
  with one `drawImage` about the frame origin.

**Measured**:

| Approach | Time |
|---|---|
| Rotated pattern, uniform screen | ≈ 1 ms |
| Grid-space sprites, graded screen | ≈ 8–9 ms |
| Per-pixel shader (`ImageData`), one screen | ≈ 48–50 ms: at the ceiling |
| One path of 4,579 `arc`s, one `fill` | ≈ 710 ms |
| Four sprite screens | ≈ 62–66 ms: too slow, so `offset` doesn't grade |

**Rationale**: patterns are the cheapest exact screen; sprites are the only fast way to vary dot size. Cells between
dots never split a dot, so there are no seams where the dot size changes. Both paths take 1–3 counted operations.

**Alternatives considered**: a per-pixel shader (too slow, and harder to keep inside the triangle once antialiased);
one big path (far too slow in Skia); one `drawImage` per dot (over 3,000 operations at the default cell size).

**Refinement after merge (0.18.0 release check)**: on CI's x64 runners the full-frame per-pixel loop measured 23 to
253 ms at the default, against `dither`'s 17 to 28 ms. A diagnostic run on the runner found the cause: the gate process had grown to
15.7 GB of the runner's 16.8 GB, because canvas pixel memory is freed only by finalizers that run when the event
loop turns, and the gate run was fully synchronous. Fresh buffers were then slow to write (26–63 ms for a copy
that takes 1.3 ms in isolation). The gate run now yields and collects between primitives (`settle()` in
`scripts/verify-gates.ts`, run with `--expose-gc`), which keeps memory flat; what is measured is unchanged.
Independently, the screen itself was made cheaper: each screen's lattice is now snapped to whole pixels: basis
vectors (a, b) and (−b, a) with integer a, b near `cell`·(cos, sin) of the angle (`snapLattice`; spacing stays within
a pixel and never under 2 px, the angle within about a degree at the default cell, a few degrees at small cells). The screen then repeats exactly every
(a² + b²) / gcd(a, b) pixels across and down (32 at the default), so one tile is computed per frame and laid out with
typed-array copies, then drawn with one `putImageData` and one `drawImage`, as `dither` is: about 4 ms at 1080p
locally, below `dither`. Graded screens, and tiles larger than the region, are drawn pixel by pixel on the same snapped
lattice; a determinism check compares the two paths. Canvas patterns were measured and rejected: a 1080p pattern fill
costs about 38 ms once flushed.

## R2. Where the grid is anchored

**Decision**: every screen's lattice is anchored at the frame origin (0, 0) and rotated about it, never at the region.
The grid never moves with time or the signal.

**Rationale**: two regions with the same params share one continuous screen, as `dither` indexes its matrix from the
frame origin. The camera's transform applies to the layer as a whole, as for every primitive. Chunk-stable, because
nothing depends on the previous frame.

## R3. Signal response, and flash safety without state

**Decision**: with `drive: "level"`, coverage is `level × (1 + 0.2 × (amplitude − 0.5))`, so it is bounded to
`level ± 10%`. Primitives are stateless (one frame in, pixels out), so there is no temporal smoothing. Safety comes from
the bound itself:
- **Mean luminance:** a region's mean moves by at most `0.1 × level × contrast`, under 0.1 linear luminance for any
  `level ≤ 1`.
- **Pixels that flip:** only the ring at each dot's edge flips, about `2π·r·Δr / cell²`. At the defaults that's about
  4% of the area, far under the quarter-of-a-window rule of the WCAG screen.

**Implementation notes**: each cell's dot is drawn from its exact covered fraction (a supersampled grid of points into `ImageData`), not the canvas's antialiased arc, so small cells keep their coverage and both processor types draw the same tile bytes. `offset` breathes half as much (±5%), because its four screens' edges all move at once: at ±10% about 30% of pixels changed between silence and full level.

**Check**: a new `verify-determinism` check renders the default `halftone` and each mode at amplitudes 0 and 1, and
asserts the following on 1/3-frame windows at the reference size, 1920 × 1080: mean luminance changes by less than 0.1, and fewer than 25% of pixels
change. A one-off WCAG screen of the 10-second loops (the animspec-skills `check-flash.mjs`, run by hand) is recorded
in the PR. It isn't wired into `verify`, which stays offline and dependency-free.

**Alternatives considered**: smoothing over frames (impossible without state); no signal response (fails the
reactivity gate).

## R4. `burst` timing without state, and the inversion limit

**Decision**: `burst` is stateless.
- **`drive: "level"` (the default):** always drawn. Its size scales by `0.85 + 0.15 × amplitude`, which passes the
  reactivity gate and keeps it calm behind lettering.
- **`drive: "beat"`:** drawn while the strength (`beat` if the frame has it, else `amplitude`) is at or above
  `threshold`. Its size follows the strength, and the ring sits at `size × (1 + (1 − strength))`, so as a host's onset
  envelope falls the burst shrinks and the ring expands. **The spec's `decay` param is dropped:** decay is the host's
  envelope. A primitive can't remember a hit.
- **`drive: "none"`:** static.

**Inversion** (`invert: true`, `drive: "beat"`, `reducedFlicker` off, strength ≥ `threshold`) happens only when
`frac(t × 2) < 0.04`, that is, in the first 40 ms of each half second. That allows at most one inversion run (one to
three frames, at 24 to 60 fps) per half second: at most 2 flashes, 4 transitions a second, under the 3-flash limit.
Inversion uses the existing `flash` rules: a difference blend in monochrome, and a strong foreground wash when an accent
colour would leave the palette triangle.

**`reducedFlicker`**: no inversion; a beat-driven burst eases in up to 60% alpha with its outline at half width. (Implementation note: static and level-driven bursts are not softened, because the CLI always renders with reduced flicker on and a static burst cannot flicker.)

**Rationale**: spec 033 FR-009's intent holds, with a stricter limit (2 a second, where the spec said 3) because it is
stateless.

## R5. The offset screens without blended overprint

**Decision**: the screens are drawn opaque, in order. A later screen's dots cover an earlier one's where they overlap.
There is no `multiply`.

**Rationale**: `multiply` makes colours that are not mixes of palette colours (yellow × cyan = green), which the palette
gate rejects and Principle III forbids. Opaque overlap keeps every solid pixel a palette colour, and the eye still reads
it as a four-colour print.

**Misregistration**: each screen `k` is shifted by `(dx, dy) = misregister × cell × (u₁ − 0.5, u₂ − 0.5) × 2`, where
`u₁` and `u₂` come from `mulberry32(mixSeed(layerSeed ?? seed, k))`. Stable across frames, chunks and machines.

**Default colours** (when `colors` is unset): `cyan,magenta,yellow,fg` if the palette has those roles (under `pop`),
else `accent,fg2,fg`. Outside creative mode both read as foreground and grey mixes.

## R6. The region params

**Decision**: `x0`, `y0`, `x1` and `y1`, as `dither` has, not the spec's `x`, `y`, `w` and `h`.

**Rationale**: `halftone` is a region texture like `dither`, which already uses those names. Matching it lets authors
lay a halftone exactly over a dither band. The spec is amended to match.

## R7. Pop profile colours and roles

**Decision**:

| Role | Light (white bg) | Dark (black bg) |
|---|---|---|
| bg | `#fff8e7` (paper) | `#111111` |
| fg | `#111111` | `#fff8e7` |
| accent | `#e4202a` | `#e4202a` |
| `fg2` | `#1f5fd1` | `#1f5fd1` |
| `yellow` | `#ffd400` | `#ffd400` |
| `red` | `#e4202a` | `#e4202a` |
| `blue` | `#1f5fd1` | `#1f5fd1` |
| `cyan` | `#00a0e0` | `#00a0e0` |
| `magenta` | `#e0157a` | `#e0157a` |

A transparent background keeps black and white for the lift, as for `gameboy-dmg`. The spec's own `accent` and roles
win.

**Fixed greys**: under `pop`, `shade()` maps them as for any profile (the bg–fg mix snapped to the nearest palette
colour). It needs no change.

**Rationale**: flat inks close to four-colour comic print. Every colour stays distinct in luminance from paper and ink,
so the look reads in black and white.

## R8. The constitution and the vocabulary

**Decision**:
- **Constitution:** "The format" names `pop` among the profile names. That changes what specs may say, so it's a
  **MINOR** amendment, 6.3.0 → 6.4.0, as spec 028's was.
- **Vocabulary:** rises once, 32 → 33, for two primitives and a profile value, with one record:
  `npm run vocab:record -- "halftone, burst and the pop profile"`.
- **Issue #143** is closed with a pointer to `burst` with `drive: "beat"`.

## R9. Where the camera-motion warning lives

**Decision**: the user guide's "Print art" section says plainly that a fast pan or zoom across a fine screen strobes,
and recommends slow push-ins, cuts or dissolves. That finding comes from the animspec-skills comic work: the first
motion comic failed the flash screen on panel-to-panel pans. No code limits the camera. Composition is the author's
and the host's.
