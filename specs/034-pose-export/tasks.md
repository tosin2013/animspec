# Tasks: Pose Export

**Input**: Design documents from `specs/034-pose-export/`
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/pose-export.md](contracts/pose-export.md), [quickstart.md](quickstart.md)

**Tests**: requested by the spec (FR-011: the verify command checks agreement). The checks live in the existing verify
scripts (research R4). No new test runner.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (a different file, no dependency on an unfinished task).
- **[Story]**: US1 (pose from an action), US2 (positions), US3 (actions and timing).

---

## Phase 1: Setup

- [X] T001 Record the baseline: on `feature/034-pose-export`, run `npm run verify:determinism` and
  `git diff --stat golden/` (it must be empty). Note the stickman case keys in `golden/arm64/hashes.json` so T020
  can confirm that none moved.

---

## Phase 2: Foundational (blocks every story)

- [X] T002 In `src/primitives/stickman.ts`:
  - make the action list frozen:
    `export const STICK_ACTIONS = Object.freeze(["idle", …, "spin"] as const)`, keeping the same order;
  - add `export type StickAction = (typeof STICK_ACTIONS)[number]`.

  The registry's `values: [...STICK_ACTIONS]` (registry.ts:1961) still type-checks.
- [X] T003 In `src/primitives/stickman.ts`:
  - rename the private `const TARGETS: ReadonlySet<string> = new Set(["point", "present", "reach", "look"])` and
    point every internal use at it (lines 109, 180, 224 today);
  - add the exported frozen list
    `export const STICK_TARGET_ACTIONS: readonly StickAction[] = Object.freeze(["point", "present", "reach", "look"])`
    (research R3).
- [X] T004 In `src/primitives/stickman.ts`:
  - rename the private `CYCLE` to
    `export const STICK_CYCLES: Readonly<Record<StickAction, number>> = Object.freeze({...})`, with the same values;
  - update its one reader, `stickPlace` (`STICK_CYCLES[q.action as StickAction] ?? 1`);
  - add a doc comment: the seconds per cycle at speed 1. 15 actions repeat exactly on it; `fall` plays once, and
    `ko`'s head moves on a 2 s period. (Implementation found `wave` is a third exception: see T012.)
- [X] T005 In `src/primitives/stickman.ts`, extend the doc comments on `StickPose`, `Bones`, `stickPose` and
  `stickBones` with the units from `data-model.md`:
  - the angle conventions, and "forwards" following `face`;
  - `dx`/`dy` in 120ths of `size`;
  - `L = size / 6`;
  - `joints` = `[hip, neck, elbow0, knee0, elbow1, knee1]`;
  - an unknown action gives `idle`, and aim is clamped to 0–200;
  - "pass finite numbers".

  Comments only; no code change.
- [X] T006 In `src/index.ts`, add one re-export block (research R1, R2):
  `export { STICK_ACTIONS, STICK_TARGET_ACTIONS, STICK_CYCLES, stickPose, stickBones } from "./primitives/stickman.js";`
  and `export type { StickAction, StickPose, Bones as StickBones } from "./primitives/stickman.js";`.
- [X] T007 Run `npm run check`. It must pass with no type errors, in either the library or the CLI build.

**Checkpoint**: the exports exist, and no drawing code has changed.

---

## Phase 3: User Story 1, pose a figure from an action name (P1) 🎯 MVP

**Goal**: a caller gets the joint angles for any action at any time, deterministically.

**Independent Test**: the same inputs give the same pose; the cycle property holds; aimed actions follow the aim;
an unknown action gives idle.

- [X] T008 [US1] In `scripts/verify-determinism.ts`, add a "pose export" section that imports from `../src/index.js`
  and `../src/primitives/stickman.js`. Check:
  - identity: `index.stickPose === stickman.stickPose`;
  - repeatability: for each of the 17 actions at 24 times in [−1, 3) s, two calls give deep-equal results;
  - the aim: `stickPose("point", 1, a).A[1] === a` for `a` in {0, 45, 90, 150, 200}, and 250 clamps to 200;
  - an unknown action: `stickPose("nope", t, 90)` deep-equals `stickPose("idle", t, 90)`;
  - mutation: change a returned pose's `A[0]`, call again, and get the original value.

  Each failure prints a `FAIL pose:` line and sets the script's failure count.

**Checkpoint**: `npm run verify:determinism` passes with the US1 checks.

---

## Phase 4: User Story 2, turn angles into joint positions (P1)

**Goal**: positions equal what the primitive draws from.

**Independent Test**: for every action at 24 times, `stickBones(stickPose(...))` equals the primitive's
`stickFigureBones` with drive `none`.

- [X] T009 [US2] In `scripts/verify-determinism.ts`, in the pose section:
  - identity: `index.stickBones === stickman.stickBones`;
  - agreement (SC-002): build a `StickParams` with the registry defaults (drive `"none"`, speed 1, the default
    target), one `StickFigure` with `{x: 480, ground: 500, size: 300, face: 1, phase: 0}`, and frames
    `t = k / 12` for k in 0..23.

  For each of the 17 actions, compare `stickFigureBones(q, {t, amplitude: 0}, fig, 1, 960, 540)` with
  `stickBones(stickPose(action, t, aim), …)` to the last digit (deep equality). Compute `aim` by the documented rule
  (research R6): 90 for non-aimed actions; for aimed ones, `atan2((tx − neck.x) · face, ty − neck.y)` in degrees,
  from the idle pose's neck.
- [X] T010 [US2] In `scripts/verify-determinism.ts`, check two more things:
  - mirroring: for `walk` at `t = 0.3`, the bones with `face = -1` mirror the `face = 1` bones about `x`, to 1e-9;
  - lying down: for `ko`, the lowest y over `segs`, and `head + headR`, equals `ground`, to 1e-9.

**Checkpoint**: `npm run verify:determinism` passes with the US2 checks.

---

## Phase 5: User Story 3, know the actions and their timing (P2)

**Goal**: the lists and cycle lengths are exported, match the primitive, and can't be changed.

**Independent Test**: the enum order, the target list, the cycle property and frozenness.

- [X] T011 [US3] In `scripts/verify-determinism.ts`, check:
  - `STICK_ACTIONS` deep-equals the registry's `stickman` `action` param `values`, in the same order;
  - `STICK_TARGET_ACTIONS` deep-equals `["point", "present", "reach", "look"]`, and each entry is treated as aimed:
    `stickPose(a, 1, 30)` differs from `stickPose(a, 1, 150)`;
  - `Object.keys(STICK_CYCLES)` equals `STICK_ACTIONS`;
  - `Object.isFrozen` holds for all three constants.
- [X] T012 [US3] In `scripts/verify-determinism.ts`, check the cycle property: for every action except `fall`, `ko`
  and `wave` (amended in implementation: wave's bob runs at 0.6 Hz, so it repeats in full every 5 s, also checked), `stickPose(a, t, 90)` and `stickPose(a, t + STICK_CYCLES[a], 90)` agree to 1e-9 at 6 times. Floating-point
  modulo can differ in the last digits, hence a tolerance rather than exact equality.
- [X] T013 [P] [US3] In `scripts/verify-package.ts`:
  - after importing `dist/index.js`, check that `STICK_ACTIONS`, `STICK_TARGET_ACTIONS`, `STICK_CYCLES`,
    `stickPose` and `stickBones` are exported with the right `typeof`;
  - check that `pkg.stickPose("walk", 0.4, 90)` deep-equals the source `stickPose("walk", 0.4, 90)`.

  Any miss prints `FAIL` and exits non-zero.

**Checkpoint**: `npm run verify:determinism` and `npm run verify:package` pass.

---

## Phase 6: Polish, documentation and governance

- [X] T014 [P] In `docs/user-guide.md`, add a section "Pose your own figures" under `## Embedding`, after
  "Reproducible manifests". It covers:
  - what is exported, and why: the same motion as `stickman`;
  - the units table from `data-model.md`;
  - the aim rule;
  - that `fall`, `ko` and `wave` don't repeat on their cycle;
  - the stability promise (research R5).

  Add one worked example: create a canvas, `stickPose("walk", 0.25, 90)`, `stickBones(...)`, stroke `segs` and the
  head circle in the caller's own colours, and write a PNG. Add the section to the Table of Contents.
- [X] T015 [P] In `docs/user-guide.md`, add a version-history row (`## Appendix` → Version history):
  `0.19.0 | <date> | Pose helpers exported (spec 034): STICK_ACTIONS, STICK_TARGET_ACTIONS, STICK_CYCLES, stickPose,
  stickBones; no frame changes`.
- [X] T016 [P] In `.specify/memory/constitution.md`, amend "The vocabulary" entry under "2. In scope" to add: "and
  the `stickman` primitive's pose helpers (its action list, aimed actions, cycle lengths, `stickPose` and
  `stickBones`), exported so callers' own figures move as it does". Set the version line to **6.5.0** and Last
  Amended to the implementation date. Append the amendment note: spec 034, what changed and why, MINOR.
- [X] T017 Run the guide's example from T014 with `npx tsx`, writing to the scratchpad. Look at the PNG: a figure
  mid-walk (SC-005, quickstart scenario 4).
- [X] T018 Run quickstart scenario 5 (mutation): in a scratch script, check that `STICK_ACTIONS.push("x")` and
  `STICK_CYCLES.walk = 9` throw under strict mode.
- [X] T019 In `specs/034-pose-export/spec.md`, set Status to "Implemented (release pending)"; note any amendment
  made during implementation.
- [X] T020 Run `npm run verify` (at most 3 failed attempts, per AGENTS.md). It must pass, and `git diff --stat golden/`
  must be empty (SC-003). Never edit a gate, threshold or reference to pass.
- [X] T021 Commit on `feature/034-pose-export` and open the feature PR to `main`. The PR body:
  - names the boundary change and the constitution amendment;
  - says the review is not done by Doomer (unreviewed);
  - lists `CHANGELOG.md` and the 0.19.0 bump as following in a separate release PR, after merge.

---

## Dependencies and execution order

- Phase 1 → Phase 2 (T002–T007, in order, since they share one file) → the stories.
- US1 (T008), US2 (T009–T010) and US3 (T011–T012) all edit `verify-determinism.ts`, so they run in order. T013 is a
  different file and can run alongside them.
- Polish: T014, T015 and T016 are different files, and can run in parallel after Phase 2. T017 depends on T014.
  T020 depends on every task before it; T021 depends on T020.
- The release (CHANGELOG, version bump, tag) is outside this task list. It follows the merge, and the user pushes the
  tag.

## Parallel opportunities

### Example: after Phase 2

```text
T008→T009→T010→T011→T012   (verify-determinism.ts, in order)
T013                        (verify-package.ts)
T014 + T015                 (user-guide.md, one editor)
T016                        (constitution.md)
```

## Implementation strategy

- **MVP**: Phases 1–3. The exports exist and US1 is checked. That's enough for the body builder to start posing
  figures.
- **Then**: US2 (the positions agreement, the core promise SC-002), US3 (timing and freezing, the package check), and
  the documentation and governance. The constitution amendment must ship in the same PR (FR-010), so the feature PR
  waits for Phase 6.
