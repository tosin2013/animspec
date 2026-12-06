# Implementation Plan: Print-Art Styles

**Branch**: `feature/033-print-art` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/033-print-art/spec.md`

## Summary

Three additions, all in the registry:
- **`profile: "pop"`** joins `PROFILE_NAMES`. `profilePalette` gains a `pop` branch: paper and ink, a process-red
  accent, a blue `fg2`, and the named roles `yellow`, `red`, `blue`, `cyan` and `magenta`, honoured in creative mode
  as spec 028's profiles are.
- **`halftone`** draws its screens with no per-dot draw calls:
  - uniform screens (Ben-Day, screentone, each offset screen) are a rotated `createPattern` tile and one `fillRect`,
    about 1 ms;
  - graded screens are 32 pre-drawn dot sprites placed on an off-screen grid-space canvas, then one rotated
    `drawImage`, about 8 ms.

  The lattice is anchored at the frame origin. The signal moves coverage within ±10% and never moves the grid.
- **`burst`** is a seeded star with a fill, outline, ring and speed lines. It is stateless: static, pulsing with the
  level, or shown while the onset strength is over a threshold. Its inversion is limited by time slot to one run per
  half second. It honours `reducedFlicker`.

Every existing frame stays byte-identical, because each new path needs a new type or `profile: "pop"`. The vocabulary
rises to 33; the constitution goes to 6.4.0 (MINOR); #143 is closed. See [research.md](research.md).

## Technical Context

- **Language/Version**: TypeScript in strict mode, ES modules; Node.js 22 or later.
- **Primary Dependencies**: `@napi-rs/canvas`, unchanged. No new dependency.
- **Storage**: new golden cases (arm64 committed; x64 via Docker), vocabulary record 33, two gallery stills, two
  loops, site pages.
- **Testing**: `npm run verify` (registry, validator, determinism, gates, site), plus new determinism checks: R3 flash
  bounds, R4 inversion slots, R5 seed stability, region clipping, and pop colour exactness.
- **Target Platform**: Node on macOS and Linux, arm64 and x64 reference sets.
- **Project Type**: library and CLI (the animspec renderer).
- **Performance Goals**: the default layer at 1080p at or under 3,000 counted operations and 50 ms. Measured
  prototypes: about 1 ms (pattern) and about 8 ms (graded).
- **Constraints**: no existing hash moves; no threshold or gate change; palette-triangle pixels only; stateless.
- **Scale/Scope**: 2 primitives (55 → 57 in the registry), 1
  profile value, about 14 golden cases.

## Constitution Check (6.3.0)

| Principle | Verdict | Notes |
| --- | --- | --- |
| I. Determinism | Pass | Patterns and sprites are pure functions of the params and frame. Misregistration and burst irregularity come from `mulberry32(mixSeed(...))`. There is no state, so they are chunk-stable. |
| II. Registry is the source of truth | Pass | Both primitives, their params and the profile name live in `registry.ts`. The schema and vocabulary are generated from it. |
| III. Pure, palette-only, CPU-only | Pass | Colours come only from roles. Offset screens are opaque, with no `multiply` (R5). Both read in black and white. `burst` honours `reducedFlicker`. The software rasteriser is used. |
| IV. Specs are untrusted | Pass | Params are clamped and sanitised by the registry; a bad `profile` is dropped and reported. |
| V. Saved specs keep rendering | Pass | Only new types and a new profile value add paths. Every existing golden hash is unchanged. |
| VI. One offline verify | Pass | The new checks live in the existing verify scripts. The WCAG loop screen is a one-off recorded in the PR, not a new dependency. |
| VII. Explicit boundaries | Recorded | "The format" names `pop`: MINOR, 6.3.0 → 6.4.0, amended in the same change. |

**Gate result**: pass. No violations to justify.

**Post-design re-check**: pass, unchanged. The design amended the spec in three places, all toward the constitution:
region names as `dither` has them, stateless burst timing (Principle I), and opaque offset screens (Principle III).

## Project Structure

### Documentation (this feature)

```text
specs/033-print-art/
├── spec.md              # amended at planning (R4–R6)
├── plan.md              # this file
├── research.md          # R1–R9: drawing paths, benchmarks, flash bounds, inversion slots, colours
├── data-model.md        # params of halftone and burst, the pop palette
├── quickstart.md        # validation runs
├── contracts/print-art.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/primitives/registry.ts   # PROFILE_NAMES + "pop"; POP colours; profilePalette pop branch;
                             #   halftone (pattern path, grid-sprite path, offset); burst;
                             #   VOCABULARY_VERSION 33
src/specInterpreter.ts       # the profile guard accepts "pop" (line 164's explicit list)
src/specValidator.ts         # the drop message lists pop (PROFILE_NAMES drives the check)
scripts/lib/goldenHashes.ts  # cases: halftone benday/tone/offset/screen-dots/screen-lines/region/mono,
                             #   burst static/beat/reduced-flicker/invert, pop light/dark/override
scripts/verify-determinism.ts  # R3 flash bounds, R4 slots, R5 seed stability, clipping, pop exactness
scripts/verify-spec-validator.ts  # profile "pop" kept; message text
scripts/lib/demos.ts         # gallery demos for halftone and burst
scripts/lib/showcase.ts      # loops: halftone, burst (and a pop-page showcase)
golden/arm64, golden/x64, golden/CHANGES.md, golden/vocabulary.json, VOCABULARY.md
gallery/halftone.png, gallery/burst.png, loops/halftone.gif, loops/burst.gif
docs/user-guide.md ("Style profiles": pop; new "Print art" section with the camera-motion note)
docs/gallery.md, docs/vocabulary.md, docs/public/... (site:generate)
.specify/memory/constitution.md (6.4.0), specs/ROADMAP.md
```

**Structure Decision**: single library project. Everything goes through the existing registry, scripts and site
generator, as specs 021, 028 and 031 did.

## Phases (for /speckit-tasks)

1. **Profile**: the `pop` branch, the validator and interpreter guards, its golden cases and a validator check.
2. **`halftone`**: the uniform pattern path (benday, screentone), then graded sprites (tone, `direction`), then
   offset with seeded misregistration, then the region and drive. Its cases and the R3 checks.
3. **`burst`**: the shape, ring and lines; the drives; slot-limited inversion; `reducedFlicker`. Its cases and the R4
   checks.
4. **Records**: `vocab:record -- "halftone, burst and the pop profile"`; the gallery, loops and `site:generate`; the
   user guide, constitution 6.4.0, ROADMAP.
5. **Verification**: `npm run verify` (at most 3 failed attempts, per AGENTS.md); x64 goldens via Docker; the one-off
   WCAG screen of both loops; the SC-005 comic page beside the kit's.

## Risks

- **Rotated pattern resampling** may differ in the last bit between arm64 and x64. That is the normal two-set case,
  handled by separate reference sets.
- **The composition budget** (heaviest 12 by operations) shouldn't change: both default layers take 1–3 operations.
- **Graded screens at large cells** could exceed 50 ms only in non-default configurations. The budget gate measures
  defaults, and the composition gate measures default layers, so a time-only info line is enough.

## Complexity Tracking

None.
