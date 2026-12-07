# Research: Pose Export

No open questions came out of the Technical Context. These are the design decisions.

## R1. Re-export the primitive's own objects

- **Decision**: `src/index.ts` re-exports `stickPose` and `stickBones` from `src/primitives/stickman.ts` by name.
  There are no wrappers.
- **Rationale**: FR-004 and FR-005 ask for "the same function the primitive uses". With a re-export, the check is a
  plain identity test, and the export can't drift from what draws the frames.
- **Alternatives considered**:
  - A wrapper that validates its inputs. Rejected: it adds a failure mode the spec rules out (Edge Cases, non-finite
    inputs), and it is no longer the same function.
  - A new `pose.ts` module. Rejected: it moves code for no gain (Complexity: the default is no).

## R2. Names

- **Decision**: these are the exported names:
  - `STICK_ACTIONS`, `STICK_TARGET_ACTIONS`, `STICK_CYCLES`;
  - `stickPose` and `stickBones`;
  - the types `StickPose`, `StickAction` (the union of the 17 names) and `StickBones`. Inside the module the type
    is still called `Bones`; it is exported under that alias.
- **Rationale**: the `stick` prefix matches the primitive and the internal names. A bare `Bones` at the package root
  would be generic enough to clash with a caller's own types. `STICK_CYCLES` replaces the private `CYCLE`, matching
  the other constants.
- **Alternatives considered**: a namespace object (`stickman.pose(...)`). Rejected: the package exports nothing else
  that way.

## R3. Mutation safety

- **Decision**:
  - `STICK_ACTIONS` and `STICK_CYCLES` are frozen where they are defined.
  - The aimed-action set the primitive uses becomes private (`TARGETS`).
  - `STICK_TARGET_ACTIONS` is exported as a separate frozen list, `["point", "present", "reach", "look"]`.
- **Rationale**:
  - The spec requires that changing a returned object can't affect later calls or the primitive (Edge Cases,
    mutation).
  - `Object.freeze` doesn't stop `Set.prototype.add`, so a shared `Set` could be changed through a cast. A private
    set plus a frozen copy closes that.
  - `stickPose` and `stickBones` already build new objects and arrays on every call (`base()` and the `at` helper),
    so their results need no freezing.
  - A grep shows no code writes to `CYCLE`, `STICK_ACTIONS` or the target set. The registry copies
    `[...STICK_ACTIONS]` into its enum.
- **Alternatives considered**: exporting a `ReadonlySet` copy. Rejected: a frozen array is simpler to document and
  can't be changed at all.

## R4. Where the checks live

- **Decision**:
  - `scripts/verify-determinism.ts` gets the agreement check:
    - identity of `stickPose` and `stickBones` between `src/index.ts` and `stickman.ts`;
    - `STICK_ACTIONS` equals the registry's `action` enum, in the same order;
    - the target list equals the primitive's private set;
    - for all 17 actions at 24 times over two cycles, the internal `stickFigureBones` (drive `none`) equals
      `stickBones(stickPose(...))` to the last digit. Aimed actions use the documented aim rule.
    - the cycle property holds for the 14 repeating actions, and `wave` repeats every 5 s;
    - the exported constants are frozen.
  - `scripts/verify-package.ts` checks that the built `dist/index.js` exports the five runtime names, and that one
    pose taken through the built package equals the source pose.
- **Rationale**: both scripts already run inside `npm run verify` (Principle VI). Determinism is the right home for
  value checks, and the package script is where the built surface is already imported.
- **Alternatives considered**: a new `verify:pose` script. Rejected: it would add a step to the verify chain for a
  handful of assertions.

## R5. The stability promise

- **Decision**: the user guide says that pose values change only when the stickman's frames change. Such a change
  needs `npm run golden:update` and a `golden/CHANGES.md` row, so callers can find it in the changelog.
- **Rationale**: Principle V already guards those frames. Since the exported values *are* what draws them, no second
  versioning scheme is needed (spec Assumptions).

## R6. The aim rule, documented

- **Decision**: the guide documents how the primitive computes `aim` for the aimed actions. It is the angle in
  degrees from straight down, measured at the neck of the idle pose, towards the target:
  `atan2((tx - neck.x) * face, ty - neck.y)`, which `stickPose` then clamps to 0–200.
- **Rationale**: SC-002 compares exported positions with the primitive's own for every action, including the aimed
  ones. A caller who wants the same pointing needs the same rule.
- **Alternatives considered**: also exporting `stickFigureBones`. Rejected: it takes the primitive's full param and
  frame objects (drive, crowd phase, signal), which is renderer machinery and out of scope.

## Constitution version

The amendment expands the Scope and Boundaries baseline ("The vocabulary" entry) materially, so it is MINOR:
6.4.0 → 6.5.0. The amendment note goes in the constitution's history, with the spec number and the reason.
