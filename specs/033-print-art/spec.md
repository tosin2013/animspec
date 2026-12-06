# Feature Specification: Print-Art Styles (Pop Art, Comic Print, Manga Screentone)

**Feature Branch**: `feature/033-print-art`

**Created**: 2026-12-06

**Status**: Implemented, not yet released (amended at planning: region params, stateless burst timing, opaque offset screens; see research.md R4–R6)

**Input**: The maintainer's request (2026-12-06): "pop art in the comics … animspec could support this natively, and we may look at similar art in this field." It is motivated by animspec-comic (animspec-skills #69), whose page art draws its own dots, bursts and colours in the kit. It absorbs issue #143 (`impact-frame`). Maintainer decisions (2026-12-06):

- **The pop set**: a `pop` palette profile, a `halftone` primitive and a `burst` primitive, in one feature.
- **Manga screentone is in, as a test**: two black-and-white screentone modes of `halftone`.
- **Risograph is out**: no `riso` profile in this feature.
- **The comic skill ships first** with its current look (#69). A follow-up there moves it onto these primitives once they are released.

## User Scenarios & Testing *(mandatory)*

Comic and pop-art looks today exist only outside animspec: the comic kit draws a dot screen, burst lettering backgrounds and its own colours on a canvas, so no spec can say "pop art", and no other skill or host can reuse it. Print art has a small, well-known vocabulary:
- **Ben-Day dots**: uniform dots on a regular grid, the flat tints of mid-century comics and of pop-art paintings;
- **halftone**: dots whose size follows tone;
- **offset screens**: overlapping colour screens at different angles, slightly out of register;
- **screentone**: the dot and line tones of black-and-white manga;
- **the starburst**: behind sound effects and impacts.

This feature makes them native, deterministic and flash-safe.

### User Story 1 - A pop-art palette (Priority: P1)

An author sets `profile: "pop"` on a creative-mode spec. The page becomes off-white paper with black ink, the accent becomes a flat process red, and the named colours `yellow`, `red`, `blue`, `cyan` and `magenta` are available to any primitive that takes colour roles.

**Why this priority**: The palette is the cheapest part, and it makes every existing primitive look pop at once. The other two stories use it.

**Independent Test**: Render a solid scene (`shape`, `checker`, `bars`, `text`) with the profile in creative mode, and list the distinct colours of its solid regions.

**Acceptance Scenarios**:

1. **Given** `profile: "pop"`, creative mode and `background: "white"`, **When** a frame is rendered, **Then** the background is the paper colour, the ink black, the accent red, and `fg2` blue.
2. **Given** `background: "black"`, **When** a frame is rendered, **Then** the arrangement inverts: the background is the ink, and the foreground the paper. The accent and named colours are unchanged.
3. **Given** a layer that takes role names (`dither`, `grid`, `halftone`, `burst`) naming `yellow` (or `red`, `blue`, `cyan`, `magenta`), **When** it is rendered under the profile, **Then** it draws in that pop colour.
4. **Given** the same spec without creative mode, **When** it is rendered, **Then** it is black and white, exactly as without a profile.
5. **Given** a spec that also sets `accent` or a `roles` entry (including one named `yellow`), **When** it is rendered, **Then** the spec's own colour wins.

---

### User Story 2 - Ben-Day dots and halftone (Priority: P1)

An author adds a `halftone` layer for a flat comic tint, a shaded gradient, or an offset colour print, over the whole frame or a region of it.

**Why this priority**: The dot screen is the signature of the look, and the comic kit already needs it.

**Independent Test**: Render each colour mode alone. Measure dot spacing, dot size and screen angle against the params, and check that two renders are identical.

**Acceptance Scenarios**:

1. **Given** `mode: "benday"`, **When** a frame is rendered, **Then** the region is covered by dots of one size, on a regular grid at `angle`, spaced `cell` apart, covering `level` of the area (±5%).
2. **Given** `mode: "tone"`, **When** a frame is rendered, **Then** dot size grows along `direction` (vertical, horizontal or radial) from empty to `level` coverage, on the same grid.
3. **Given** `mode: "offset"` with two to four colour roles, **When** a frame is rendered, **Then** each colour is its own screen at its own angle (15°, 75°, 0°, 45° in order at the default `angle`), each shifted by a small seeded offset (`misregister`, in cells). Where screens overlap, a later screen covers an earlier one, so every pixel stays a palette colour (no blended overprint). The same seed always gives the same shift.
4. **Given** a region `x0`, `y0`, `x1`, `y1` (as `dither` has), **When** a frame is rendered, **Then** nothing is drawn outside it.
5. **Given** `drive: "level"` (the default), **When** the signal rises and falls, **Then** dot coverage breathes within a tenth of `level`, and the grid never moves. **Given** `drive: "none"`, **Then** every frame is the same.
6. **Given** any colour mode outside creative mode, **When** a frame is rendered, **Then** it reads in black and white: dots in the foreground, or in a background–foreground mix.

---

### User Story 3 - The starburst and the impact (Priority: P2)

An author adds a `burst` layer: a jagged star with a fill and an outline, behind a sound effect or a punchline, or on the beat as an impact.

**Why this priority**: The comic kit draws a speech-balloon "shout" and sound-effect backgrounds by hand, and #143 asks for an impact frame. One primitive covers both.

**Independent Test**: Render a static burst (`drive: "none"`) and count its spikes and its extent. Render a beat-driven burst over frames of known onset strength, and check when it shows and how its size and ring follow the strength.

**Acceptance Scenarios**:

1. **Given** `drive: "none"`, **When** a frame is rendered, **Then** a star with `spikes` points, `jag` deep, centred at (`x`, `y`) and `size` across, is filled with `fill` and outlined with `outline`. Its seeded irregularity is the same every frame.
2. **Given** `ring: true` or `lines: true`, **When** a frame is rendered, **Then** a shockwave ring, or radial speed lines from the burst's edge, are drawn as well.
3. **Given** `drive: "beat"`, **When** the onset strength (the frame's `beat`, else its `amplitude`) is at or above `threshold`, **Then** the burst is drawn, sized by the strength. As the host's onset envelope falls, the burst shrinks and its ring expands. Below `threshold` nothing is drawn. Primitives are stateless, so the decay is the host's envelope; there is no `decay` param.
4. **Given** `invert: true`, `drive: "beat"` and `reducedFlicker` off, **When** a hit arrives, **Then** the frame inside the burst inverts, but only in the first 40 ms of each half second. That allows at most one inversion run per half second, and the rest draw without inversion.
5. **Given** `reducedFlicker` on, **When** a hit arrives, **Then** there is no inversion, the burst eases in rather than appearing at once, and its peak contrast is softened.

---

### User Story 4 - Manga screentone, as a test (Priority: P3)

An author shades a black-and-white scene with screentone: a fine dot tone, or a line tone, as manga is shaded.

**Why this priority**: The maintainer asked to test the manga look. It is two modes on the same primitive, and black and white by nature.

**Independent Test**: Render `screen-dots` and `screen-lines` at three `level`s, and measure coverage and line spacing.

**Acceptance Scenarios**:

1. **Given** `mode: "screen-dots"`, **When** a frame is rendered, **Then** a fine, regular dot tone at `level` coverage fills the region in the foreground colour, tilted by `angle` (45° by default).
2. **Given** `mode: "screen-lines"`, **When** a frame is rendered, **Then** parallel lines at `angle`, spaced `cell` apart, whose thickness gives `level` coverage, fill the region.
3. **Given** `direction` set, **When** a frame is rendered, **Then** the tone grades from empty to `level` across the region, like a gradient screentone sheet.
4. **Given** a screentone mode with any `colors`, **When** it is rendered, **Then** only the first colour role is used: screentone is one ink.

### Edge Cases

- **Unknown profile name**: dropped and reported, as today. The message now lists `pop`.
- **Pop colour roles without the profile**: `yellow`, `red`, `blue`, `cyan` and `magenta` are ordinary role names. A layer naming one that the spec doesn't declare and no profile supplies falls back as an undeclared role does today (reported, then drawn in the foreground).
- **A cell smaller than two pixels** at the render size: clamped to two pixels, so a small render shows a coarser screen instead of noise. The clamp is reported once per layer in strict mode.
- **Moiré** between two `halftone` layers at near angles: allowed, as in print. The offset mode's own angles are chosen to keep it low.
- **Camera motion over a dot screen**: a fast pan of a fine screen strobes. That is a host's or composition's choice, not a primitive's. The user guide says so and names the safe practice: slow push-ins, cuts or dissolves.
- **Transparent background**: the profile keeps the background and ink as black and white for the lift, and still sets the accent and named colours (spec 028 behaviour).
- **Antialiased edges** of dots, lines and bursts blend between palette colours, as all curves do today. Exactness of colour is promised for solid regions only.
- **`burst` at a frame edge**: drawn and clipped by the frame; `x` and `y` may be anywhere in 0–1.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `profile` MUST accept `"pop"` besides `"gameboy-dmg"` and `"genesis"`. The drop message and JSON schema MUST list it.
- **FR-002**: `pop` MUST set, in creative mode only, the background, ink, accent, `fg2`, and the named roles `yellow`, `red`, `blue`, `cyan` and `magenta`. It has a light (white background) and a dark (black background) arrangement. Outside creative mode, frames MUST be byte-identical to the same spec without a profile.
- **FR-003**: A spec's own `accent` and `roles` MUST take precedence over `pop`'s.
- **FR-004**: Under `pop`, fixed greys in primitives MUST follow the spec 028 rule: the matching background–foreground mix, snapped to the nearest palette colour.
- **FR-005**: A new primitive `halftone` MUST be added, with:
  - `mode`: `benday`, `tone`, `offset`, `screen-dots` or `screen-lines`;
  - `cell`: dot or line spacing, as a fraction of the frame's shorter side;
  - `angle`, `level` (coverage) and `colors` (one to four palette role names);
  - `direction`: none, vertical, horizontal or radial;
  - `misregister` (offset only);
  - `x0`, `y0`, `x1` and `y1`: the region, as `dither` has;
  - `drive`: `level` or `none`.

  Defaults MUST give a full-frame, foreground Ben-Day tint at 45°.
- **FR-006**: `halftone` MUST NOT move its grid with the signal or with time. Signal-driven coverage changes MUST be bounded to a tenth of `level`, so no region's luminance swings more than the flash rules allow.
- **FR-007**: `offset` misregistration MUST derive from the render seed and the layer's index only, so it is stable across frames, chunks and machines.
- **FR-008**: A new primitive `burst` MUST be added, with:
  - placement: `x`, `y`, `size` and `rotation`;
  - shape: `spikes`, `jag`, and a seeded irregularity;
  - colour: `fill` and `outline` roles, and `outlineWidth`;
  - extras: `ring` and `lines`;
  - timing: `drive` (`beat`, `level` or `none`), with `threshold`;
  - `invert`.

  Static defaults MUST draw a red-filled (accent), black-outlined star suitable behind lettering.
- **FR-009**: `burst` MUST honour `reducedFlicker`: no inversion, eased entry, softened peak contrast. With `invert`, at most one inversion run per half second MAY happen.
- **FR-010**: Both primitives MUST colour only through palette roles, read correctly in pure black and white, and stay pure, deterministic and chunk-stable (constitution Principles I and III).
- **FR-011**: Every existing reference frame MUST stay byte-identical on both platforms.
- **FR-012**: The vocabulary version MUST rise for the two primitives and the `profile` value. `golden/vocabulary.json` and `VOCABULARY.md` MUST be re-recorded, and reference cases added for each `halftone` mode, both `burst` drives, `reducedFlicker`, and the `pop` profile in both arrangements.
- **FR-013**: The gallery MUST gain `halftone` and `burst` stills, and the loops a `halftone` and a `burst` loop. The user guide's "Style profiles" section MUST document `pop`, and a short "Print art" section MUST show a pop page, an offset print and a screentone scene. This section MUST include the camera-motion guidance.
- **FR-014**: Issue #143 MUST be closed by this feature, with a note that `burst` with `drive: "beat"` covers it.

### Key Entities

- **Pop profile**: a named palette (paper, ink, process red, blue, yellow, cyan, magenta) selected by `profile: "pop"`, honoured in creative mode.
- **Screen**: a regular grid of dots or lines with a spacing, an angle, a coverage and one colour role. Offset mode stacks up to four.
- **Burst**: a seeded star shape with fill, outline and optional ring and lines; static, pulsing with the level, or shown while an onset is strong.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of existing reference frames are byte-identical in both reference sets.
- **SC-002**: In a Ben-Day test frame, measured dot spacing is within 1 pixel of `cell`, and coverage within 5% of `level`.
- **SC-003**: A pop-profile scene of solid primitives has only paper, ink and the five pop colours in its solid regions.
- **SC-004**: A 10-second loop of each new primitive, driven by a loud, beat-heavy signal, passes the flash check (general and red) with zero hits. The `burst` loop passes with `invert` on.
- **SC-005**: The comic kit's pop page can be expressed as an animspec spec, with no kit-drawn dots or bursts, and a reviewer judges it at least as good as the kit's version side by side.
- **SC-006**: The verify command passes offline within the CI budget.

## Boundaries *(mandatory, constitution Principle VII)*

### Outcome

- **For an author or a model**: say "pop art", "comic print" or "manga screentone" in a spec, and get a deterministic, flash-safe, palette-true result.
- **For the comic skill**: native pages instead of kit drawing.

### In scope

- The `pop` profile value: its colours, named roles, validation and schema.
- The `halftone` primitive, with its five modes, and the `burst` primitive.
- Reference cases, the vocabulary bump, the gallery, loops and user-guide sections.
- Closing #143.

**Boundary change**: two new primitives and a new value of an existing spec-level enum. No new spec-level field, export, output, dependency or service. The constitution's "The format" entry gains `pop` in the profile list (PATCH or MINOR amendment, decided at planning).

### Out of scope

- **A `riso` profile** (spot inks, grain, misregistration of whole layers): a later feature.
- **Speech balloons as a primitive**: the comic kit keeps drawing them. A `balloon` primitive is a separate proposal.
- **Frame-level filters**: no post-process that turns any frame into halftone. Halftone is a layer, like every primitive. Frame finishes stay Motion Studio's (#90).
- **Imitating specific artists' works**: the look is the general print vocabulary, not copies of named paintings.
- **Changing the comic skill**: that follows in animspec-skills once this is released.

### External dependencies

- None.

### Non-negotiable constraints

- **Principle I**: pure, deterministic, chunk-stable; seeded irregularity only.
- **Principle III**: colour only through palette roles; a profile is a palette, honoured only in creative mode. `burst` honours `reducedFlicker`.
- **Principle IV**: bad values are dropped and reported.
- **Principle V**: no existing frame moves.
- **Principle VI**: one offline verify command.
- **Principle VII**: "The format" is amended in the same change.

## Assumptions

- **Pop colours**:

  | Role | Colour |
  |---|---|
  | paper | `#fff8e7` |
  | ink | `#111111` |
  | red (accent) | `#e4202a` |
  | blue (`fg2`) | `#1f5fd1` |
  | yellow | `#ffd400` |
  | cyan | `#00a0e0` |
  | magenta | `#e0157a` |

  These are flat process-like inks, close to classic four-colour comic printing. Tuned at planning against the gallery.
- **Ben-Day default coverage** is 0.35 at 45°. **Offset screen angles** follow the traditional four-colour set: 15°, 75°, 0° and 45°.
- **`misregister`** defaults to 0.15 of a cell, at most 0.5.
- **Screentone** spacing defaults are finer than Ben-Day: `cell` 0.012 of the shorter side, against 0.02.
- **Flash safety** is checked with the existing flash screen, at the default sizes and with the loudest reference signal.
- **Scope source**: the maintainer's request and decisions of 2026-12-06, issue #143, spec 028 (palette profiles), and the comic kit in animspec-skills #69.
