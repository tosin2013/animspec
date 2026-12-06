---
description: "Task list for spec 033, print-art styles"
---

# Tasks: Print-Art Styles

**Input**: design documents in `specs/033-print-art/`: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/print-art.md](contracts/print-art.md) and [quickstart.md](quickstart.md).

**Tests**: included. The spec gives an independent test for each story, and the plan names new checks in
`scripts/verify-determinism.ts`, as a new section **16. Print art (spec 033)** after section 15. Every check goes in
that one section, and each story adds its own block.

**Rules for every task**:
- Never edit an existing golden hash, gate or threshold (AGENTS.md stop rules). At most 3 failed `npm run verify`
  attempts, then stop and report.
- Colour only through palette roles. Randomness only from `mulberry32` and `mixSeed` (`src/rng.ts`). Primitives keep
  no state.
- Every new path needs either a new layer type or `profile: "pop"`, so no existing frame changes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on unfinished tasks).
- **[Story]**: the user story (US1–US4) the task belongs to.

## Phase 1: Setup

- [X] T001 Confirm the baseline: on branch `feature/033-print-art`, run `npm run build && npm run verify`, and record
  in a scratch note that it passes and that the registry has 55 primitives and `VOCABULARY_VERSION = 32`
  (`src/primitives/registry.ts`). If the baseline fails, stop: it isn't this feature's to fix.
- [X] T002 [P] Read the conventions this feature reuses, before writing code: `profilePalette` and `shade`
  (`src/primitives/registry.ts:154–215`), the `dither` entry and its `x0 y0 x1 y1` region and role-name `colors`
  handling (`src/primitives/registry.ts:733`), the `flash` entry's inversion rules (`src/primitives/registry.ts:1276`),
  and determinism section 11 (`scripts/verify-determinism.ts:1066`).

## Phase 2: Foundational (blocks every story)

- [X] T003 Add one shared helper to `src/primitives/registry.ts`, next to the `dither` code: resolve a role-name
  string (`"fg"`, `"bg"`, `"accent"`, or a `roles` or profile name) to a colour. An undeclared role is reported once
  and falls back to `fg`, the same rule `dither` uses today. Reuse `dither`'s existing resolver if one exists, rather
  than writing a second one. Both `halftone` (US2) and `burst` (US3) call it.
- [X] T004 Add a section header `// 16. Print art (spec 033)` and an empty block at the end of the section list in
  `scripts/verify-determinism.ts`, with a shared `meanLuma(imageData, rect)` helper and a `changedFraction(a, b,
  rect)` helper, for the stories' checks to use.

**Checkpoint**: `npm run verify` still passes, with no hash change.

## Phase 3: User Story 1, a pop-art palette (P1) 🎯 MVP

**Goal**: `profile: "pop"` turns any creative-mode spec into paper, ink and flat process colours.

**Independent test**: render a solid scene (`shape`, `checker`, `bars`, `text`) under `pop` in creative mode, and check
that its solid regions hold only paper, ink and the five pop colours (SC-003).

### Tests for US1

- [X] T005 [P] [US1] In section 16 of `scripts/verify-determinism.ts`, add the following checks:
  - **(a) Solid colours:** a solid scene under `pop`, light and dark, holds only these colours in its solid
    regions: `#fff8e7`, `#111111`, `#e4202a`, `#1f5fd1`, `#ffd400`, `#00a0e0` and `#e0157a`.
  - **(b) No creative mode:** without creative mode, `pop` renders byte-identical to no profile. Add `"pop"` to the
    loop in the existing check at line 1096.
  - **(c) Spec colours win:** the spec's `accent`, and a spec `roles.yellow`, win over the profile.
  - **(d) Named roles:** `dither` with `colors: "yellow"` (and red, blue, cyan and magenta) draws exactly that colour.
  - **(e) Dark arrangement:** with `background: "black"`, bg is `#111111` and fg is `#fff8e7`, and the accent and
    named colours are unchanged.
  - **(f) Transparent background:** it keeps black and white, and still sets the accent and named roles.
- [X] T006 [P] [US1] In `scripts/verify-spec-validator.ts`, check that `profile: "pop"` is kept, and that a bad value
  reports exactly `profile dropped (must be gameboy-dmg, genesis or pop)`.

### Implementation for US1

- [X] T007 [US1] In `src/primitives/registry.ts`:
  - Add `"pop"` to `PROFILE_NAMES` (line 154).
  - Add a `POP` colour table with these colours: paper `#fff8e7`, ink `#111111`, accent and `red` `#e4202a`, `fg2`
    and `blue` `#1f5fd1`, `yellow` `#ffd400`, `cyan` `#00a0e0`, and `magenta` `#e0157a`.
  - Add a `pop` branch to `profilePalette`, as follows:
    - **Light (white bg):** bg is paper and fg is ink.
    - **Dark (black bg):** bg is ink and fg is paper.
    - **Transparent:** bg and fg stay black and white.
    - **Roles:** `{ fg2, yellow, red, blue, cyan, magenta, ...spec roles }`. The spec's `accent` and roles win (R7).
  - `shade()` stays unchanged (FR-004).
  - Update the schema `profile` description string (line ~4214) to name `pop`.
- [X] T008 [US1] In `src/specInterpreter.ts:164`, make the explicit profile guard accept `"pop"`. Prefer checking
  `PROFILE_NAMES.includes(spec.profile)` over adding a third literal, so the guard can't drift again. Update the doc
  comment at line 37.
- [X] T009 [US1] In `src/specValidator.ts`, make the drop message read `must be gameboy-dmg, genesis or pop`, and build
  it from `PROFILE_NAMES` if it is currently hard-coded.
- [X] T010 [US1] Add golden cases `pop-light`, `pop-dark` and `pop-override` (spec accent and `roles.yellow`) to
  `scripts/lib/goldenHashes.ts`, each a creative-mode solid scene. Run `npm run golden:update` for arm64 only, and
  confirm the diff adds cases and changes no existing hash.

**Checkpoint**: T005 and T006 pass, and `npm run verify` is green. US1 can ship alone.

## Phase 4: User Story 2, Ben-Day dots and halftone (P1)

**Goal**: a `halftone` layer draws Ben-Day, graded tone and offset screens, within the budget, flash-bounded and
palette-true.

**Independent test**: render each colour mode alone; measure dot spacing (within 1 px of `cell`), coverage (within 5%
of `level`) and the angle; check that two renders are identical (SC-002).

### Tests for US2

- [X] T011 [P] [US2] In section 16 of `scripts/verify-determinism.ts`, add the following checks:
  - **(a) Ben-Day measurements:** in `benday` at `cell` 0.02, `angle` 0, `level` 0.35 and `drive: "none"`, the
    measured spacing is within 1 px of `cell × min(w,h)`, and the coverage is within 5% of 0.35.
  - **(b) Graded tone:** in `tone`, with `direction` vertical, horizontal and radial, coverage rises monotonically
    along the direction, from about 0 to `level`.
  - **(c) Offset determinism:** `offset` renders identically twice with the same seed, and differently with another
    seed (R5).
  - **(d) Region clipping:** with region `x0 0.25, y0 0.25, x1 0.75, y1 0.75`, no pixel outside it differs from the
    background.
  - **(e) Shared grid:** two abutting regions with the same params share one continuous grid, so the seam column
    matches a single full-frame render (R2).
  - **(f) Flash bounds (R3):** with the default `halftone`, at amplitudes 0 and 1, mean luminance changes by less
    than 0.1 and fewer than 25% of pixels change, on each 1/3-frame window. The same holds for every mode.
  - **(g) Static when undriven:** `drive: "none"` gives identical frames at amplitudes 0 and 1.
  - **(h) Black and white:** outside creative mode, every solid pixel is bg, fg or a bg–fg mix (US2 scenario 6).
  - **(i) Two-pixel clamp:** a `cell` under 2 px at a small render size is clamped to 2 px.

### Implementation for US2

- [X] T012 [US2] Add the `halftone` registry entry in `src/primitives/registry.ts` (category `structure`, tier
  `contrib`). Use these params exactly, from data-model.md:
  - `mode` enum `benday | tone | offset | screen-dots | screen-lines`, default `benday`;
  - `cell` 0.004–0.1, default 0.02, "never under 2 px";
  - `angle` 0–180, default 45;
  - `level` 0–1, default 0.35;
  - `colors`: a string of "1–4 role names", default `fg`;
  - `direction` enum `none | vertical | horizontal | radial`, default `none`;
  - `misregister` 0–0.5, default 0.15;
  - `x0`, `y0`, `x1` and `y1`, each 0–1, defaults 0, 0, 1 and 1;
  - `drive` enum `level | none`, default `level`.

  Write the `desc` strings in the style of `dither`'s.
- [X] T013 [US2] Implement the uniform-screen path in the `halftone` draw function (R1):
  - **Tile:** one off-screen tile, one cell square, holding one dot, sized for the coverage.
  - **Pattern:** `createPattern`, with `setTransform` rotating it by `angle` about the frame origin (R2).
  - **Fill:** one `fillRect` of the region, clipped to `x0 y0 x1 y1`.
  - **Second colour:** in `benday`, a second `colors` role fills the region behind the dots first.
  - **Coverage under the drive:** with `drive: "level"`, coverage is `level × (1 + 0.2 × (amplitude − 0.5))` (R3).
  - **Cell size:** clamped to at least 2 px.
- [X] T014 [US2] Implement the graded path for `tone` (R1). This depends on T013.
  - **Grid canvas:** an off-screen canvas in grid space, axis-aligned, with a whole-pixel cell.
  - **Sprites:** 32 pre-drawn dot sprites, with the radius quantised to 1/32 of a cell.
  - **Choosing a sprite:** each cell takes the sprite matching the gradient value at the cell's centre in frame space.
  - **Directions:** vertical, horizontal or radial. For `tone`, `none` means vertical.
  - **Drawing:** one rotated `drawImage` about the frame origin, clipped to the region.
- [X] T015 [US2] Implement `offset` (R5). This depends on T013.
  - **Screens:** up to 4, drawn in order and opaque (no `multiply`).
  - **Angles:** `angle − 30`, `+ 30`, `− 45` and `+ 0`.
  - **Misregistration:** each screen `k` shifts by `misregister × cell × (u₁ − 0.5, u₂ − 0.5) × 2`, with `u₁` and
    `u₂` from `mulberry32(mixSeed(layerSeed ?? seed, k))`.
  - **Default colours:** `cyan,magenta,yellow,fg` when the palette has those roles, else `accent,fg2,fg`.
  - **No grading:** `offset` ignores `direction`.
- [X] T016 [US2] Add the following golden cases to `scripts/lib/goldenHashes.ts`: `halftone-benday`, `halftone-tone`,
  `halftone-offset`, `halftone-region` and `halftone-mono` (black and white). Run `npm run golden:update` for arm64,
  and confirm that only cases are added.
- [X] T017 [P] [US2] Add a `halftone` gallery demo in `scripts/lib/demos.ts`: a benday half and a tone half, under
  `pop`. Add a `halftone` loop in `scripts/lib/showcase.ts`, driven by the beat-heavy reference signal.

**Checkpoint**: T011 passes, and the budget gate lists `halftone` at or under 3,000 operations and 50 ms.

## Phase 5: User Story 3, the starburst and the impact (P2)

**Goal**: a `burst` layer draws a seeded star, static, level-driven or beat-driven, with rate-limited inversion and
`reducedFlicker`.

**Independent test**: for a static burst, count the spikes and measure the extent. For a beat-driven burst, check when
it shows and how its size and ring follow the strength (R4).

### Tests for US3

- [X] T018 [P] [US3] In section 16 of `scripts/verify-determinism.ts`, add the following checks:
  - **(a) Static star:** with `drive: "none"` and `spikes` 16, sampling a circle between the inner and outer radius
    shows 16 fill/background alternations. Its extent is within 15% of `size × min(w,h)`. Frames at t 0 and t 3 are
    identical.
  - **(b) Beat threshold:** with `drive: "beat"` and threshold 0.6, a frame with `beat` 0.5 draws nothing, and one
    with `beat` 0.9 draws. Without `beat`, `amplitude` is used.
  - **(c) Size and ring follow strength:** the size at strength 0.9 is larger than at 0.7, and the ring radius is
    smaller.
  - **(d) Inversion slots (R4):** with `invert: true`, inversion happens only on frames where `frac(t × 2) < 0.04`.
    Over 10 s at 60 fps, at most 20 inversion runs occur, none longer than 3 frames.
  - **(e) Reduced flicker:** with `reducedFlicker`, no frame is inverted, and the peak alpha is at most 0.6.
  - **(f) Level drive:** with `drive: "level"`, the burst is drawn at amplitudes 0 and 1, larger at 1, so the
    reactivity gate holds.
  - **(g) Fill and outline:** `fill: "none"` draws an outline only, and `outline: "none"` draws a fill only.

### Implementation for US3

- [X] T019 [US3] Add the `burst` registry entry in `src/primitives/registry.ts` (category `motion`, tier `contrib`).
  Use these params exactly, from data-model.md:
  - placement: `x` 0–1 (0.5), `y` 0–1 (0.5), `size` 0.05–1.5 (0.4) and `rotation` 0–360 (0);
  - shape: `spikes` 6–48 (16, whole number) and `jag` 0–0.9 (0.35);
  - colour: `fill`, a role (`accent`, or `none`); `outline`, a role (`fg`, or `none`); and `outlineWidth` 0–0.05
    (0.012);
  - extras: `ring` boolean (false) and `lines` boolean (false);
  - timing: `drive` enum `level | beat | none` (default `level`) and `threshold` 0.05–1 (0.6);
  - `invert` boolean (false).
- [X] T020 [US3] Implement the shape in the `burst` draw function:
  - **Star:** a star path with `spikes` outer points, and an inner radius of `outer × (1 − jag)`.
  - **Irregularity:** each spike's radius varies by ±12%, from `mulberry32(layerSeed ?? seed)`, the same every frame.
  - **Rotation:** by `rotation`.
  - **Drawing:** fill with the `fill` role, then stroke with the `outline` role at `outlineWidth × min(w,h)`.
  - **Ring:** an optional stroked circle.
  - **Lines:** optional radial speed lines from the burst's edge to the frame's edge, all in one path and one
    `stroke`.
  - **Colours:** resolved through the T003 helper.
- [X] T021 [US3] Implement the drives and inversion in `src/primitives/registry.ts` (R4). This depends on T020.
  - **`level`:** size × `(0.85 + 0.15 × amplitude)`.
  - **`beat`:** strength = `beat ?? amplitude`. Draw only when strength ≥ `threshold`; size follows strength; the
    ring sits at `size × (1 + (1 − strength))`.
  - **`none`:** static.
  - **Inversion:** only when `invert`, `drive: "beat"`, `!reducedFlicker`, strength ≥ `threshold` and
    `frac(t × 2) < 0.04`. Clip to the star and reuse the `flash` primitive's inversion rule: a difference blend in
    monochrome, and a strong foreground wash when an accent would leave the palette triangle.
  - **`reducedFlicker`:** 60% alpha, half outline width, no inversion.
- [X] T022 [US3] Add the following golden cases to `scripts/lib/goldenHashes.ts`: `burst-static`, `burst-beat` (one
  frame above threshold), `burst-reduced-flicker` and `burst-invert` (a frame inside an inversion slot). Run `npm run
  golden:update` for arm64, and confirm that only cases are added.
- [X] T023 [P] [US3] Add a `burst` gallery demo in `scripts/lib/demos.ts`: yellow fill, lines, under `pop`. Add a
  `burst` loop in `scripts/lib/showcase.ts`, with `drive: "beat"`, `ring`, `lines` and `invert: true`, over the
  beat-heavy reference signal.

**Checkpoint**: T018 passes, and the budget gate lists `burst` at or under 3,000 operations and 50 ms.

## Phase 6: User Story 4, manga screentone, as a test (P3)

**Goal**: the `screen-dots` and `screen-lines` modes of `halftone`, in one ink, flat or graded.

**Independent test**: render both modes at `level` 0.2, 0.4 and 0.6; measure the coverage (within 5%) and the line
spacing.

This phase depends on US2 (T013 and T014).

### Tests for US4

- [X] T024 [P] [US4] In section 16 of `scripts/verify-determinism.ts`, add the following checks:
  - **(a) Coverage:** `screen-dots` and `screen-lines` at `level` 0.2, 0.4 and 0.6, with `drive: "none"`, each have
    coverage within 5% of `level`.
  - **(b) Line spacing:** in `screen-lines` at `angle` 0, the line period is within 1 px of `cell × min(w,h)`.
  - **(c) One ink:** with `colors: "accent,fg2"`, only the first role appears.
  - **(d) Graded:** with `direction` set, coverage grades from about 0 to `level`.

### Implementation for US4

- [X] T025 [US4] In the `halftone` draw function in `src/primitives/registry.ts`, add the two modes:
  - **`screen-dots`:** the uniform pattern path, with the first colour only.
  - **`screen-lines`:** a tile holding one line band, whose thickness is `level × cell`, rotated by `angle`.
  - **Graded:** both use the graded path when `direction` isn't `none`. For lines, that means a band-sprite set of 32
    thicknesses.
  - **Colours:** take only the first role of `colors`.
- [X] T026 [US4] Add golden cases `halftone-screen-dots` and `halftone-screen-lines` (one graded radial) to
  `scripts/lib/goldenHashes.ts`. Run `npm run golden:update` for arm64, and confirm that only cases are added.

**Checkpoint**: T024 passes. All four stories work independently.

## Phase 7: Polish and records

- [X] T027 Set `VOCABULARY_VERSION` to 33 in `src/primitives/registry.ts`, then run `npm run vocab:record --
  "halftone, burst and the pop profile"`. Confirm that `golden/vocabulary.json` and `VOCABULARY.md` list `halftone`,
  `burst` and the `pop` profile value.
- [X] T028 Run `npm run gallery:generate`, `npm run loops:generate` and `npm run site:generate`. Check that they
  produce `gallery/halftone.png`, `gallery/burst.png`, `loops/halftone.gif`, `loops/burst.gif`, `docs/gallery.md`,
  `docs/vocabulary.md` and `docs/public/...`. Look at both stills and both loops before committing.
- [X] T029 [P] Make two changes to `docs/user-guide.md`:
  - **"Palette profiles" (line ~616):** document `pop`, with its colour table, both arrangements, the named roles and
    precedence.
  - **New "Print art" section after "Style profiles":** include a pop page, an offset print and a screentone scene,
    using the quickstart's JSON examples. Add the camera-motion guidance (R9): a fast pan or zoom over a fine screen
    strobes, so use slow push-ins, cuts or dissolves.
- [X] T030 [P] Amend `.specify/memory/constitution.md` to 6.4.0 (MINOR): "The format" lists `pop` among the profile
  names. Add a version-history line naming spec 033.
- [X] T031 [P] Make three record updates:
  - **`specs/ROADMAP.md`:** add spec 033.
  - **`golden/CHANGES.md`:** add a row for the new cases, stating "no existing hash changed".
  - **Spec status:** mark the spec's status as implemented in `specs/033-print-art/spec.md`.
- [X] T032 Run the full `npm run verify`, with at most 3 failed attempts per AGENTS.md. Then refresh the x64 reference
  set through Docker, per the release runbook. Confirm that the x64 diff only adds the new cases.
- [X] T033 Do a one-off flash screen, as in quickstart §4: run `node
  ../animspec-skills/packages/kit/src/check-flash.mjs` on `loops/halftone.gif` and `loops/burst.gif`. Expect zero
  general and red hits. Paste the output into the PR description (SC-004).
- [X] T034 Run the SC-005 comic comparison, as in quickstart §5: rebuild the comic kit's example page as animspec
  specs with `profile: "pop"`, in a scratch directory and not committed. Show it to the maintainer beside the kit's
  page for the side-by-side judgement.
- [X] T035 Open the PR from `feature/033-print-art` into `main`. The PR text must:
  - say "Closes #143" (with the note that `burst` with `drive: "beat"` covers it, FR-014);
  - include the flash-screen output;
  - report the Doomer review status.

  Don't tag a release: the maintainer pushes tags.

## Dependencies and execution order

- **Setup (T001–T002)** → **Foundational (T003–T004)** → stories.
- **US1 (T005–T010)** depends only on Foundational. It is the MVP and needs no other story.
- **US2 (T011–T017)** depends on Foundational (T003). It doesn't need US1, but its demos use `pop`, so do US1 first if
  you're working alone.
- **US3 (T018–T023)** depends on Foundational (T003). It is independent of US2.
- **US4 (T024–T026)** depends on US2's drawing paths (T013 and T014).
- **Polish (T027–T035)** depends on every story it records. The vocabulary step (T027) comes after the last registry
  change.
- **Within a story:** the tests are written first and fail; then the registry entry, then the drawing, then the golden
  cases.
- **Shared files:** most implementation tasks touch `src/primitives/registry.ts` or `scripts/lib/goldenHashes.ts`, so
  those tasks run one at a time even across stories.

## Parallel opportunities

- **T002** can run beside T001.
- **Tests in different files run in parallel:** T005 beside T006.
- **Different stories:** after Foundational, US2's test block (T011) and US3's (T018) can be written in parallel with
  US1's implementation. They are separate blocks of section 16, but the same file, so merge them carefully.
- **Demos and loops** (T017 and T023) are in `scripts/lib/demos.ts` and `showcase.ts`: parallel with each other once
  their primitives exist.
- **Docs and records:** T029, T030 and T031 are parallel (three different files).

### Example: US1 in parallel

```text
Task: "T005 [US1] pop checks in section 16 of scripts/verify-determinism.ts"
Task: "T006 [US1] pop validator checks in scripts/verify-spec-validator.ts"
```

### Example: after Foundational, two developers

```text
Developer A: US1 (T005–T010), then US4 (T024–T026) once US2's paths land
Developer B: US3 (T018–T023)
Then: US2 (T011–T017) by whoever finishes first
```

## Implementation strategy

1. **MVP:** Setup, then Foundational, then US1 (`pop`). Every existing primitive gains the pop palette. Verify and stop
   to look.
2. **Add US2 (`halftone`):** the dot screen, the signature of the look. Verify.
3. **Add US3 (`burst`):** closes #143. Verify.
4. **Add US4 (screentone):** the manga test, cheap once US2's paths exist.
5. **Polish:** the vocabulary bump (once, at the end), gallery, loops, site, docs, constitution 6.4.0, x64 set, flash
   screen, comic comparison, then the PR.

Each step adds golden cases only; a moved hash means stop and investigate, never re-record it.
