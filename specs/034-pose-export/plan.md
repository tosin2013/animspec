# Implementation Plan: Pose Export

**Branch**: `feature/034-pose-export` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/034-pose-export/spec.md`

## Summary

The stickman's motion becomes public, unchanged. `src/index.ts` re-exports, from `src/primitives/stickman.ts`, the
same objects the primitive uses:

- `STICK_ACTIONS` (17 names, frozen), `STICK_TARGET_ACTIONS` (a frozen list of the 4 aimed actions; the primitive
  keeps its own private set, so a caller can't change what it draws), `STICK_CYCLES` (the cycle table, today the
  private `CYCLE`, renamed and frozen);
- `stickPose(action, t, aim)` and `stickBones(pose, x, ground, size, face, headScale)`, by identity, not wrappers;
- the types `StickPose`, `StickAction` and `StickBones` (today's `Bones`, exported under a less generic name).

No drawing code changes, so every reference hash stays. The verify command gains two checks: the source-level
agreement check (identity and values for all 17 actions at 24 times) in `verify-determinism.ts`, and a built-package
check in `verify-package.ts` that `dist/index.js` exposes the five runtime names. The user guide gains a section with a
worked example. The constitution's "The vocabulary" entry names the pose helpers (6.4.0 → 6.5.0, MINOR). Release
0.19.0, no vocabulary bump. See [research.md](research.md).

## Technical Context

- **Language/Version**: TypeScript in strict mode, ES modules; Node.js 22 or later.
- **Primary Dependencies**: `@napi-rs/canvas`, unchanged. No new dependency.
- **Storage**: none. No golden, vocabulary, gallery or loop file changes.
- **Testing**: `npm run verify`; new checks in `scripts/verify-determinism.ts` and `scripts/verify-package.ts`.
- **Target Platform**: Node on macOS and Linux, arm64 and x64.
- **Project Type**: library and CLI (the animspec renderer).
- **Performance Goals**: none new; the functions are the ones already run per frame.
- **Constraints**: no existing hash moves; no gate, threshold or reference change; exports are the primitive's own
  objects.
- **Scale/Scope**: 5 runtime exports and 3 types; about 15 changed lines in `stickman.ts` and `index.ts`.

## Constitution Check (6.4.0)

| Principle | Verdict | Notes |
| --- | --- | --- |
| I. Determinism | Pass | The exports are closed-form functions of their arguments, with no state, clock or randomness. They are the code that already draws every stickman frame. |
| II. Registry is the source of truth | Pass | The `action` enum is still built from `STICK_ACTIONS`; the export and the vocabulary can't drift apart. |
| III. Pure, palette-only, CPU-only | Pass | No drawing change. The exports draw nothing. |
| IV. Specs are untrusted | Pass | Unchanged: the exports are called by code, not by specs. The primitive still validates its params. |
| V. Saved specs keep rendering | Pass | No pixel changes; every golden hash stays. A future change to pose values is a stickman change, logged in `golden/CHANGES.md` as now. |
| VI. One offline verify | Pass | The two new checks live in existing verify scripts. |
| VII. Explicit boundaries | Recorded | A new kind of export (a primitive's pose helpers) on the public surface: a boundary change. "The vocabulary" entry is amended in the same change, MINOR, 6.4.0 → 6.5.0. |

**Gate result**: pass. No violations to justify.

**Post-design re-check**: pass. The design added one protection the spec asked for (Edge Cases, mutation): the
exported aimed-action list is a frozen copy, and the primitive keeps a private set, so nothing a caller does to an
export changes a frame.

## Project Structure

### Documentation (this feature)

```text
specs/034-pose-export/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R6
├── data-model.md        # pose, bones, units and conventions
├── quickstart.md        # validation scenarios
├── contracts/
│   └── pose-export.md   # the public signatures and guarantees
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
src/
├── index.ts                     # + re-export block for the pose helpers and types
└── primitives/
    └── stickman.ts              # CYCLE → exported frozen STICK_CYCLES; frozen STICK_ACTIONS; private target set
                                 # + exported frozen STICK_TARGET_ACTIONS list; StickAction type; Bones docs
scripts/
├── verify-determinism.ts        # + pose agreement check (identity, values, freezing, cycles)
└── verify-package.ts            # + the built package exposes the five runtime names
docs/user-guide.md               # + "Pose your own figures" under Embedding; version history row
.specify/memory/constitution.md  # "The vocabulary" entry + amendment note; 6.5.0
CHANGELOG.md, package.json, package-lock.json   # 0.19.0 (release PR)
```

**Structure Decision**: everything stays in `stickman.ts`; `index.ts` only re-exports. No new module.

## Phases (for /speckit-tasks)

1. **Exports**: `stickman.ts` naming and freezing; `index.ts` re-exports. `npm run check` passes.
2. **Checks**: the agreement check (US1, US2, US3) and the package check.
3. **Docs and governance**: user-guide section and example, constitution amendment.
4. **Verify and release**: `npm run verify` (hashes unchanged), the feature PR, then a 0.19.0 release PR.

## Risks

- **Freezing breaks an internal writer**: nothing writes to these objects today (grep in research R3); `npm run check`
  and the golden run confirm.
- **The public promise outlives a stickman fix**: pose values change only with stickman frames, and that path already
  requires a golden update and a `golden/CHANGES.md` row; the guide says so (R5).
- **Name clash for callers**: the generic `Bones` is exported as `StickBones` (R2).

## Complexity Tracking

None. No new abstraction: the exports are existing objects.
