# Changelog

Every published version of `animspec`, newest first. Each version is one git tag (`v<version>`)
and one npm release; see [RELEASING.md](RELEASING.md). The vocabulary version that each
package version ships is listed because a render manifest that records the package version
also pins the vocabulary it was drawn with. Intended changes to the reference frames are
logged separately in [golden/CHANGES.md](golden/CHANGES.md).

## 1.0.0 — 2026-12-07 (vocabulary 33)

Characters that move and talk: the `stickman` primitive's motion is exported, so a figure you draw yourself moves
exactly as the stick figure does. No frame changes and no vocabulary bump; every spec renders as it did in 0.18.0.
Constitution 6.6.0.

- **Pose export (spec 034)**: `STICK_ACTIONS` (the 17 actions), `STICK_TARGET_ACTIONS`, `STICK_CYCLES`,
  `stickPose(action, t, aim)` (the joint angles at a time, closed form) and `stickBones(pose, x, ground, size, face,
  headScale)` (the joint positions), with the `StickPose` and `Bones` types. They are the primitive's own functions,
  not copies; `npm run verify` checks that they agree with what `stickman` draws. See the user guide, "Pose your own
  figures". First user: the animspec-skills body builder, which dresses this skeleton as clothed characters with
  talking faces.
- **What 1.0 means**: v1.0 is redefined (roadmap M3, constitution 6.6.0) as characters that move and talk on a stable
  public surface and spec format, not as a primitive count; 100 primitives moves to a later milestone. From 1.0.0 a
  breaking change to the exports or the spec format is a major version, and new primitives and vocabulary bumps are
  minor.

## 0.18.0 — 2026-12-06 (vocabulary 33)

Print-art styles (spec 033, #143): pop-art and comic print looks, native. Every addition is a new primitive or the new
`pop` profile, so no reference frame moved and every existing spec renders as it did in 0.17.0. 57 primitives: 25
core, 5 extended, 27 contrib. Constitution 6.4.0.

- **`profile: "pop"`**: flat process inks (yellow, red, blue, cyan, magenta) and black on off-white paper, with those
  inks as named roles. Creative mode only, like `gameboy-dmg` and `genesis`; a spec's own roles win.
- **`halftone`**: dot and line screens. `benday` (uniform dots, with an optional tint behind), `tone` (dot size
  graded vertically, horizontally or radially), `offset` (up to four overlapping screens at print angles with a
  seeded misregistration), and the manga screentones `screen-dots` and `screen-lines`. The grid is anchored to the
  frame, so abutting regions join seamlessly; with `drive: "level"` coverage breathes within flash-safe bounds and the
  grid never moves. Each screen's spacing and angle snap to the nearest whole-pixel lattice (within a
  pixel, never under 2 px), so uniform screens draw from one repeating tile (#236).
- **`burst`**: a jagged starburst with a fill, outline, optional shockwave ring and speed lines. Static, pulsing with
  the level, or popping on the beat with an optional inversion limited to once per half second; it honours
  `reducedFlicker`. It covers the impact-frame request (#143).
- **Showcase**: `pop-print`, a pop-art page with halftones, an offset screen, a burst and a stickman.
- **Verification**: the gate run now frees canvas memory between primitives (it grew to most of a 16 GB CI runner
  and slowed the budget timings); no gate or threshold changed (#236).

## 0.17.0 — 2026-12-03 (vocabulary 32)

Tables that sit where you put them, captions and lines that fit, and one-shot sprite sheets. Every change is a new
parameter whose default reproduces today's output: no reference frame moved, and every existing spec renders as it did
in 0.16.0. 55 primitives: 25 core, 5 extended, 25 contrib.

- **`table-reveal`** (#222, #230): `x`, `w` (left edge, width), `y`, `h` (vertical centre, most height) and
  `fontSize` (px at 1080p; 0 = automatic) place and size the table, so a slide can put it under its heading. A cell
  too long for its column now ends in an ellipsis instead of being cut mid-letter.
- **`stat-callout`** (#222, #230): `captionWidth`; a caption that doesn't fit wraps between words to a second line,
  ending in an ellipsis past that. A caption that fits is drawn exactly as before.
- **`type-reveal`** (#202, #230): `fit`. `none` (the default) is unchanged and is now documented as able to overflow;
  `shrink` shrinks the font until the widest unit fits `maxWidth` (sized from the whole text, so it never changes
  mid-reveal); `wrap` wraps each line of line mode inside `maxWidth`.
- **`image`** (#173, #231): `loop` for sprite sheets. `repeat` (the default) cycles as before; `once` plays through
  and holds the last cell, for one-shots such as a stamp, a slam or a door opening; `pingpong` runs forward and back.
  Each is a closed form of the clip's own time.

## 0.16.0 — 2026-12-03 (vocabulary 30)

Code and shares on screen, and captions beside data: `code-block` and `pie`, and `caption` can read a chosen label so
captions share a frame with label-driven data. No existing reference frame moved, and every existing spec renders as
it did in 0.15.0. 55 primitives: 25 core, 5 extended, 25 contrib.

- **`code-block`** (#218, #221): monospaced code from the `code` param (lines split on `\n`, at most 24) or the
  frame's `labels`, revealed line by line (`framesPerLine`; 0 shows every line at once), a line-number gutter, an
  accent bar and tint on the `highlight` line or range. Long lines are clipped with an ellipsis, never wrapped, and
  drawing stops at the frame's bottom. Because the validator turns real line breaks into spaces, the two characters
  `\n` also break a line, so a literal `\n` inside code (`printf("x\n")`) breaks it too.
- **`pie`** (#219, #221): shares from `coords[i].y`, labelled from `labels[i]` with percentages, sweeping clockwise from
  12 o'clock; `hole` makes a donut; the `highlight` slice is in accent and pulled out by `pull`.
- **`caption` `labelIndex`** (#217, #221): -1 (the default) keeps the active label exactly as before; 0 or more shows
  `labels[labelIndex]`, so a host can append the caption line after a chart's labels.
- **Gates** (#224, #226): the fixed composition cases are timed first, before the other checks draw anything; timed
  after them, palette art paid for their leftover work and tripped its limit on x64 runners. The limits are unchanged.
- **References**: three cases each for `code-block` and `pie` on both processor types, logged in `golden/CHANGES.md`.

## 0.15.0 — 2026-12-03 (vocabulary 29)

Bullet points that build: `bullet-list` draws a slide's points one at a time, wrapped within the slide, the newest in
the accent colour. No existing reference frame moved, and every existing spec renders as it did in 0.14.0.
53 primitives: 25 core, 5 extended, 23 contrib.

- **`bullet-list`** (#216, #220): items from the `items` param, split on `|` (at most 8), or the frame's `labels`
  when it is empty. Each item fades in on a frame schedule (`startFrame`, `framesPerItem`, `fadeFrames`), wraps within
  `w`, and stops at the bottom of the frame rather than running off it. The newest item is drawn in accent; `past:
  "dim"` fades the earlier ones. Markers: `dot`, `dash`, `number`, `check` (drawn as a path) or `none`.
- **animspec-author 2.6** (#215): the 0.14.0 primitives in the skill, with a want-to-primitive table and a data
  example.
- **References**: three `bullet-list` cases on both processor types, logged in `golden/CHANGES.md`.

## 0.14.0 — 2026-12-02 (vocabulary 28)

Seven new primitives for data, time and emphasis: labelled bar charts, the n-dimensional cube, a counting stat, a
timeline, a revealed table, a broadcast lower-third and speed lines, all reading the caller's data from the frame's
`coords` and `labels`. No existing reference frame moved, and every existing spec renders as it did in 0.13.0.
52 primitives: 25 core, 5 extended, 22 contrib.

- **`data-bars`** (#209, #211): a labelled bar chart of the caller's values (`coords[i].y`, already scaled) and
  `labels`, vertical or horizontal, growing on a frame schedule with a stagger, one `highlight` bar in accent,
  optional value ticks.
- **`hypercube`** (#210, #212): the n-cube (3 to 6 dimensions) turning in one chosen plane and projected with
  perspective to 2D, edges along the newest dimension in accent; `drive: "level"` adds the signal to the rotation
  (`none` turns by frame time alone).
- **`stat-callout`** (#135, #213): a big number counting up to the active label's value, with a caption line. The
  shown value steps at most four times a second (twice under `reducedFlicker`), so large digits never flash.
- **`timeline`** (#136, #213): an axis with event ticks and labels from the frame, and a playhead that advances and
  highlights the event it passes.
- **`table-reveal`** (#137, #213): rows of cells from `labels` (split on `|`), revealed row by row, the newest row
  marked.
- **`lower-third`** (#138, #213): a name line and a title line (`Name | Title`) in a bar that slides in, holds and
  slides out.
- **`speed-lines`** (#142, #213): radial or parallel focus lines around a clear centre, their length following the
  signal; the per-frame jitter is dropped under `reducedFlicker`.
- **References**: three cases per new primitive on both processor types (arm64 native, x64 in the
  `golden:update` container), logged in `golden/CHANGES.md`.

## 0.13.0 — 2026-12-01 (vocabulary 25)

Place anything, and draw anything: a `grid` can be placed, sized and shaded with 15 colours, so
16-bit console style art needs no image files; built-in shapes, signs and particles can be placed
too. No existing reference frame moved, and every default reproduces 0.12.0.

- **Drawn objects** (spec 032, #205, #204): `grid` takes `x`, `y`, `width` and `height`, all
  bindable, and `gap` (0 is seamless pixel art, drawn as one operation). `colors` names up to 15
  roles that the pattern digits `1`–`9` and `A`–`F` draw; a digit naming `bg` is an opaque cell.
  Without `colors`, digits read as off, as before. The `pattern` descriptions state the 64 × 64
  limit, and the validator reports digits with no colour.
- **Placed shapes** (#197, #172): `x` and `y` on `rings`, `orbits`, `particles`, `shape` and
  `spiral`; `radius` and `period` on `rings`, so it can loop cleanly.
- **`led`** (#195): `x`, `y`, `width` and `size`.
- **`emitter`** (#198): `colour`, and `source: "point"` at `x`, `y`.
- **Gates**: twelve full-frame palette grids are a permanent composition budget case. The skills
  check rejects unquoted YAML that parsers misread, which made skills tools skip the
  animspec-author skill 0.12.0 shipped (fixed on `main` on 2026-11-24).
- **animspec-author v2.5**: a guide to drawing your own art.
- Docs site dependency: vue 3.5.46 (#201).

## 0.12.0 — 2026-11-23 (vocabulary 24)

Stickman learns to bow and spin and to walk in from off-frame; the render manifest carries what
a downstream tool needs to mux and verify; the docs tell the truth about the version and the
params; and the animspec-author skill follows the Agent Skills format. No existing reference
frame moved.

- **Stickman** (spec 031, #179, #182): `bow` (lean, hold, rise) and `spin` (a full turn with the
  figure narrowing edge-on, a hop at the half-turn, direction from `facing`). `x` now ranges
  from -0.5 to 1.5, so a figure can stand off-frame and walk in (bind `x` from -0.2 to 0.5);
  `from: "coords"` takes the same range. Only a spec that set `x` outside 0..1 renders
  differently: it used to be clamped to the edge. New golden cases `stickman:bow`,
  `stickman:spin` and `stickman:walk-in`.
- **CLI render manifest** (#186): adds `fps`, `specSha256` and `signalSha256` (sha256 of the
  spec and track files as read), stable across renders. Existing fields are unchanged.
- **Docs truth** (#181, #187, #178): the user guide header names the package version, and a
  registry check now keeps it equal to `package.json`; the hard-coded primitive counts point to
  `VOCABULARY.md`; the package-to-vocabulary map is complete. `VOCABULARY.md` and the
  vocabulary page gain a Params table for every primitive (type, range or values, default,
  description), generated from the registry.
- **animspec-author skill v2.4** (#183, #184, #185): an environment inventory step; picture
  only, with the ffmpeg audio recipes as a user-owned handoff; a saved `render-manifest.json`
  for every render; the Agent Skills format (license, compatibility, metadata, and
  `references/` for the render manifest, audio, gap filing, creative direction, backgrounds and
  scenes, and retro looks); `selectDetailed` for named primitives; a creative push from the
  showcase, gallery and vocabulary. A registry check validates every skill in the repo against
  the Agent Skills format.
- Docs site dependency: vue 3.5.45 (#180).

## 0.11.0 — 2026-11-07 (vocabulary 23)

Stickman, the default avatar: a new core primitive `stickman` (spec 030), an articulated stick
figure that acts, gestures at the rest of the frame, speaks, moves with host data, and draws a
whole crowd from one layer. No existing reference frame moved.

- 15 actions: idle, walk, run, jump, punch, kick, hit, fall (tips over once and stays down),
  ko, wave and dance, plus `point`, `present`, `reach` and `look` aimed at
  `targetX`/`targetY`; `travel` and `facing`. Every pose is a closed-form function of time.
- Interaction through params and frame data: aim at a target such as a `line-chart`'s newest
  point, `speech` (the frame's label in a bubble), `from: "coords"` (stand where the host
  says), and `drive` level or beat; every number is bindable.
- Crowds in one layer: `count` up to 12, `arrangement` row, cluster or split, each figure's
  phase and size from the seed, one `highlight` and one speaker, `coords[index + i]` per
  figure.
- Six styles (classic, bold, outline, chibi, pixel, joints) and `colour` (fg, accent, fg2).
  The pixel style, and every style under `pixelMode`, is exact in the palette and the
  profiles.
- In the core vocabulary and the data-viz, minimal and arcade kits. Showcase:
  `stickman-presenter`, `stickman-fight` and `stickman-dance`; a gallery demo.
- AI prompting: three stickman use cases (data narrator, scenes from a prompt, interactive);
  the vocabulary example now matches the `select` / `selectDetailed` API.
- Dev dependency: `@types/node` 26.6.6.

## 0.10.0 — 2026-10-28 (vocabulary 22)

Palette profiles, a fighter and a line chart: named Game Boy and Genesis palettes (spec 028,
#102, #104), the `fighter` character with fighting poses and palette variants (spec 029), and
`line-chart` (#133). No existing reference frame moved.

- `profile` (spec-level, creative mode only): `gameboy-dmg` sets the background, ink, accent,
  `fg2` and the hero's and fighter's parts from the four DMG greens, so a solid 160 × 144
  scene uses exactly those four; `genesis` snaps every named colour and every image colour drawn
  in its own colours to the 512-colour 9-bit grid, with on-or-off transparency. Fixed greys in
  primitives follow the profile; `plasma` mixes from background to ink. Constitution 6.3.0:
  "The format" names `profile`.
- `dither` gains `matrix: "2"`, a 2 × 2 checkerboard for the Genesis colour mix; `tetris` joins
  pixel mode.
- `sprite`: the `fighter` character (a 28 × 34 martial artist with walk, guard, jump, punch, hit
  and KO frames, using the hero's role names); `pose` (`auto`, `punch`, `hit`, `ko`) holds a
  fighting pose, switched over time with `sequence` clips; `variant: "alt"` is a player-two
  palette swap through `<role>-alt` roles.
- `sprite`: the `ship` character, a nose-up shooter craft whose engine flame flickers; the
  `tate-shooter` loop now flies it under a drifting alien formation.
- `line-chart`: the frame's `coords` (or the spectrum) as a revealed polyline over light axes,
  the newest point an accent head that grows with the signal.
- Style profiles: Game Boy (160 × 144), Genesis (320 × 224) and a MAME-era horizontal arcade
  (256 × 224) join CPS II and tate.
- Showcase: `game-boy-dmg`, `genesis` and `arcade-attract`; `cps2-versus` restaged with two
  fighters, a punch and a hit; a `line-chart` gallery demo.

## 0.9.0 — 2026-10-28 (vocabulary 19)

Pixel mode, an arcade HUD and a news ticker: palette-exact whole-pixel drawing (spec 026,
#111, #158, #159), the data-bound `versus-bars` and `hud-score` (spec 027, #105, #106), and
`ticker` (#139). No existing reference frame moved.

- `pixelMode: true` (spec-level): camera offsets round to whole pixels, image smoothing is off
  for the frame, and `bars`, `hbars`, `rings`, `emitter`, `particles` and `image` draw on whole
  pixels, so on a solid background every pixel they draw is exactly a palette colour (bars at a
  248.025 px pitch: 2 colours, previously 26). Emitter particles show while their fade is at
  least one half. Constitution 6.2.0: "The format" names `pixelMode`.
- `tone2` on `bars` (`alternate`, `peak`) and `rings` (`alternate`): the second tone `fg2`
  (`roles.fg2` in creative mode, else mid grey).
- `versus-bars`: two opposed health bars whose health and damage tail come from the frame's
  `coords`, with whole-pixel stepped ends. `hud-score`: arcade read-outs (1UP, HI-SCORE,
  CREDIT, or a versus timer and names) from the frame's `labels`.
- `ticker`: the frame's `labels` as a scrolling news band; the centre item turns accent on loud
  frames.
- Style profiles in the user guide: CPS II versus stage (384 × 224) and arcade tate
  (224 × 288). The CRT finish stays Motion Studio's (#90).
- Showcase: `print-exact`, `cps2-versus`, `tate-shooter` and `news-ticker`; gallery demos for
  the three new primitives.
- `dither` renders about five times faster with byte-identical frames, so its default layer
  stays inside the 50 ms budget on CI runners.

## 0.8.2 — 2026-10-28 (vocabulary 16)

Reporting fixes for dropped layers, asset ids and signal tracks (#154, #155, #156, #157). The
vocabulary and every reference frame are unchanged.

- `validateAnimSpec` reports layers past the 12-layer cap, at the top level and in each clip
  (`layers: only the first 12 layers are used (14 given)`), and lists their types in
  `dropped` (#155).
- `animspec render` prints the validator's `errors` as a JSON line on stderr, and a new
  `--strict` flag exits with code 2 instead of rendering when anything was dropped or
  reported (#154).
- An invalid asset or plugin id now states the rule: lowercase letters, digits and `-`,
  starting with a letter, at most 16 characters (#154).
- `type-reveal`: the `x` and `align` descriptions state that rows align inside a `maxWidth`
  box centred on `x`. The validator reports a left- or right-aligned box that leaves the
  frame (#156). Rendering is unchanged.
- `decodeSignalTrack` accepts raw file bytes (any byte view) as a track with no sidecar, and
  a wrong argument throws an error that names the expected shape (#157).

## 0.8.1 — 2026-10-24 (vocabulary 16)

A rendering fix for `emitter` petals (#126). The vocabulary is unchanged.

- `emitter` petals are drawn as a transformed unit circle instead of a rotated ellipse: the
  same shape, but small petals now rasterise within the cross-type tolerance (a dense fall
  differed by 13 of 255 between arm64 and x64; now at most 5).
- Two reference frames moved (`emitter:petals-top@mid`, `@loud`) and a dense-petal case was
  added, including a steady-state frame at 5 s; see `golden/CHANGES.md`.
- `gallery/emitter.png` and `loops/emitter.gif` regenerated.

## 0.8.0 — 2026-10-24 (vocabulary 16)

Art in, animated, and the Motion Studio integration: image assets (spec 022, #108, #109),
sprite sheets (spec 023, #110), the plugin slot (spec 024, #92) and clip sequences (spec 025,
#91). The finish chain (#90) is decided as Motion Studio's. No existing reference frame moved.

- `image`: a declared, digest-pinned image asset (spec `assets`: id, sha256, size), placed,
  fitted, cropped, flipped, faded, tiled and scrolled; in the art's own colours in creative
  mode, or mapped to the palette. Hosts pass decoded bitmaps; `checkAssets` verifies bytes.
- The command-line renderer loads `<id>.png` next to the spec (or `--assets <dir>`), refuses a
  missing or mismatched asset with exit 5, records digests in the manifest, and gains
  `--creative`.
- Constitution 5.0.0: Principles III and IV amended for image assets. The finish chain (#90)
  is decided as Motion Studio's; post-process effects stay out of scope.
- A `parallax-forest` showcase loop.
- `image` sprite sheets: `sheetCols`, `sheetRows`, `frames`, `fps` and `frameStart` play one
  cell per frame as a closed form of time (spec 023, #110). A `sheet-walk` showcase loop.
- The plugin slot (spec 024, #92): `registerPlugin` adds namespaced `ext:<plugin>/<type>`
  primitives from a host; specs declare `plugins` with exact versions; `animspec/verify`
  (`verifyPlugin`) and `animspec verify-plugin [--json]` run the core checks on a plugin; the
  CLI loads `--plugin` modules and records their digests. Constitution 6.0.0.
- Clip sequences (spec 025, #91): a spec-level `sequence` of clips with absolute frame ranges,
  per-clip layers and camera, and cut, wipe, iris or fade transitions; any frame renders alone.
  A `shot-list` showcase loop. Constitution 6.1.0.

## 0.7.0 — 2026-10-24 (vocabulary 14)

Palette roles and retro looks: sprite format v2 with the `hero` character (spec 020, #103), a
second pattern tone (spec 019, #97), and ordered-dither scenes (spec 021, #107), with Game Boy,
SNES and DOS adventure showcase loops. No existing reference frame moved.

- A spec may carry a `roles` map of named colours (up to 16), used only in creative mode.
  Outside creative mode every role falls back to a grey, so output stays monochrome.
- `sprite` gains `hero`, a 16 × 20 character whose ten parts (hair, skin, eyes, gold trim,
  cloak, boots and more) take their colours from `roles`. Built-in characters may now
  declare a per-letter palette (format v2, up to 32 × 48); `mascot`, `bot` and `ghost` are
  unchanged.
- `sanitizeRoles` is exported. `npm run verify` now checks that built-in characters are
  well-formed, and the palette gate accepts mixes of the background with a declared role.
- `grid` and `checker` patterns: the letter `b` draws a second tone, coloured by `roles.fg2` in
  creative mode and mid grey otherwise (spec 019, #97). Patterns without `b` are unchanged.
- `dither`: an ordered (Bayer) dither gradient through up to six palette roles in a region,
  for DOS/VGA-style skies, ground, props and UI bars (spec 021, #107). `caption` gains
  `margin`, and a spec may declare `pixelAspect` (recorded in the command-line manifest, never
  changing a pixel). A `dos-adventure` showcase loop shows the look.
- Constitution 4.0.0: Principle III now reads "palette roles" instead of only background,
  foreground and accent. Constitution 4.1.0: the palette
  gate accepts a role mixed with both background and foreground, as it does the accent.
  Constitution 4.2.0: `pixelAspect` joins the format.

## 0.6.0 — 2026-10-23 (vocabulary 13)

Designed grids, a showcase page, and stricter gallery checks. No existing reference frame moved.

- `grid` and `checker`: a `pattern` param, one letter per cell with rows split by `/`
  (`.` off, `#` foreground, `a` accent, `~` lit by the spectrum), so designed patterns such
  as quilts, mosaics and boards can be authored (#96). A `breaks` param turns or shifts
  single cells, for example `"3,2 r15; 0,4 dx0.25"` (#101). Both default to empty, so no
  existing frame moved. Problems are reported by the validator, and the layer still renders.
- Site: a [showcase page](https://tosin2013.github.io/animspec/showcase) for the params and
  spec options the default-layer gallery cannot show (0.4.0 and 0.5.0 additions), generated
  by `npm run showcase:generate`.
- `npm run verify` now fails when a committed gallery thumbnail or showcase still is stale,
  not only when it is missing. Constitution 3.2.0.

## 0.5.0 — 2026-10-23 (vocabulary 12)

Two format additions; the vocabulary is unchanged and no existing reference frame moved.

- Camera shake: `camera.shake = { amp, freq }`, a seeded, closed-form tremble (`amp` up to
  0.05 of the frame, `freq` up to 5 per second, default 3), scaled by `depth` under
  parallax (#87). A camera without a shake renders exactly as before.
- Camera keyframe `x`/`y` now run from -1 to 2 instead of 0 to 1, so a camera can travel
  one and a half screens from the centre (#111). Cameras inside 0..1 are unchanged.
- **Intended change**: a spec stored without validation, with a camera keyframe outside
  0..1, used to be clamped to 0..1 when validated; it now renders at its stated position
  (within -1..2). Specs stored after validation already hold clamped values and do not
  change. Constitution 2.16.0.
- Transparent background: `background: "transparent"` with an optional `ink` (`"light"`, the
  default, or `"dark"`). Frames carry alpha; laid over black (light) or white (dark) they equal
  the solid render, for every primitive. `animspec render --png` writes RGBA PNGs and `--raw`
  carries alpha (#100). Constitution 3.1.0.
- Cross-type reference checks now include alpha, and a pixel that is not fully opaque is
  compared by its colour weighted by alpha. Opaque pixels are compared as before, so no
  existing result changed. Constitution 3.0.0 (Principle I).
- **Intended change**: a spec stored without validation with `background: "transparent"` used
  to draw on black; it now draws transparent. Validated specs hold `"black"` and do not change.

## 0.4.0 — 2026-10-23 (vocabulary 12)

Every new param defaults to the earlier behaviour: no existing reference frame moved.

- `figure`: `x`, `y` and `scale` params, and the `wave` and `cheer` stances (#88, #89).
- `rig`: the `wave`, `present` and `reach` poses (#89).
- `grid`: `solid`, lit cells at full opacity on whole pixels, so every pixel is exactly
  bg, fg or accent (#98).
- `thickness` (line width in pixels) on `radial`, `lissajous`, `shape`, `rings` and `graph`;
  `wave`'s thickness now goes up to 32 (#99).
- A whole-composition budget gate: specs at the 12-layer cap, with a camera, stay within
  12,000 drawing operations and 200 ms per 1080p frame (#93). Constitution 2.15.0.
- `buildJsonSchema()` and `buildVocabPrompt()` without a selection throw a clear error;
  there is still no full-vocabulary default (#112).
- README links are absolute, so they work on the npm page (#112).
- This changelog (#86).
- Toolchain: TypeScript 7 (#10); Dependabot pull requests that change only the manifest and
  lockfile are exempt from the CLA check.

## 0.3.0 — 2026-10-18 (vocabulary 11)

- New primitives: `rig`, `emitter` and `figure`.
- Per-layer signal `bind` map: drive any numeric param from a SignalFrame feature (spec 013).
- Spec-level `camera` (pan, zoom, push, parallax) with per-layer `depth` (spec 014).
- `SignalFrame` `viseme` and `beat`, with an optional ASFT extras chunk (spec 015).
- The CLI streams with bounded memory.
- The AI-prompting guide and `llms.txt`.

## 0.2.1 — 2026-10-18 (vocabulary 8)

- Packaging fix: the `animspec` bin is declared at the top level again. 0.2.0 shipped the CLI
  file but did not expose the command on install.

## 0.2.0 — 2026-10-18 (vocabulary 8)

- New primitives: `type-reveal` and `quote-card`.
- The SignalFrame track format with its per-frame reader (`readSignalTrackHeader`,
  `readSignalFrame`, `indexSignalTrackSidecar`) (specs 008, 011).
- The `animspec render` command-line renderer: frame ranges, raw RGBA or PNG (spec 010).
- The Copilot primitive agent path: `AGENTS.md`, the `primitive-proposal` skill and the agent
  PR guard (spec 007).
- Frame-order gates extended to fresh processes.
- `@napi-rs/canvas` 1.0.11.

## 0.1.4 — 2026-10-17 (vocabulary 3)

- Documented frame-order independence: chunked and parallel renders are safe.
- The embedding guide: worker model, pixel format, reproducibility manifests, model authoring.
- The community site on GitHub Pages, with the animated gallery (spec 006).

## 0.1.3 — 2026-10-09

- Publishing fixes: provenance needs the repository URL; OIDC trusted publishing on npm 11.
- First version of the user guide.

## 0.1.2 — 2026-10-09

- First published version: the `AnimSpec` format, the reference interpreter, the primitive
  registry with tiers and a vocabulary version, the validator, deterministic selection,
  shipped fonts, and one reference set per processor type (specs 001 to 005).
