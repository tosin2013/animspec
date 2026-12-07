# Feature Specification: Pose Export (the stickman's motion, for callers' own figures)

**Feature Branch**: `feature/034-pose-export`

**Created**: 2026-12-06

**Status**: Released in 1.0.0. Amended in implementation: `wave` is a third action that does not repeat on its listed cycle (its body bob runs at 0.6 Hz; the whole pose repeats every 5 s).

**Input**: The maintainer's request (2026-12-06): a body builder in animspec-skills (issue #75) should dress the same
skeleton the `stickman` primitive moves, so clothed cartoon bodies and stick figures share one motion system instead of
a copy. Maintainer decisions (2026-12-06):

- **Reuse, don't copy**: the poses come from animspec, not from a second implementation in the kit.
- **Do it properly**: this is a new kind of export, so it goes through a spec, a constitution amendment in the same
  change, and a minor release (0.19.0 as planned; released as 1.0.0, see Release below).
- The body builder itself (proportions standard and chibi, clothes, front-facing faces) stays in animspec-skills.

## User Scenarios & Testing *(mandatory)*

The callers are developers and tools that draw their own characters (the animspec-skills body builder first) and want
them to walk, wave, point or bow exactly as animspec's stick figure does, frame for frame.

### User Story 1 - Pose a figure from an action name (Priority: P1)

A caller asks for an action ("walk") at a moment in the action's own time and gets back the figure's joint angles:
each arm and forearm, each thigh and shin, the torso's lean, the head's tilt, the whole body's turn and its offset.

**Why this priority**: Without the angles there is nothing to share. Everything else builds on them.

**Independent Test**: For every action, ask for its pose at a spread of times; check that the same inputs always give
the same angles, and that a looping action gives the same angles one cycle apart.

**Acceptance Scenarios**:

1. **Given** the action "walk" and a time, **When** the caller asks twice, **Then** both answers are identical.
2. **Given** any action except `fall`, `ko` and `wave`, and its cycle length, **When** the caller asks at time t and at t
   plus one cycle, **Then** the angles match.
3. **Given** a target action ("point") and an aim angle, **When** the caller asks, **Then** the pointing arm follows
   the aim, as the primitive's `targetX`/`targetY` do.
4. **Given** an unknown action name, **When** the caller asks, **Then** they get the idle pose, as the primitive does.

---

### User Story 2 - Turn angles into joint positions (Priority: P1)

A caller turns a pose into positions on their canvas: hip, neck and head centre (with its radius), both elbows and
hands, both knees and feet, for a figure of a given height standing at a given point and facing left or right.

**Why this priority**: Positions are what a renderer draws from. The body builder hangs its clothed parts on them.

**Independent Test**: For every action at several times, compute positions and compare them with the positions the
`stickman` primitive itself uses for the same figure.

**Acceptance Scenarios**:

1. **Given** a pose, a position, a height and a facing, **When** the caller computes positions, **Then** they equal
   the ones the stickman primitive uses to draw that figure at that moment.
2. **Given** a figure lying down (a turned pose, as in "fall" or "ko"), **When** positions are computed, **Then** the
   lowest point rests on the ground line, as in the primitive.
3. **Given** facing reversed, **When** positions are computed, **Then** the figure is mirrored about its position.

---

### User Story 3 - Know the actions and their timing (Priority: P2)

A caller lists the action names, learns which of them take an aim, and learns each looping action's cycle length, so a
clip can loop cleanly and a menu can offer the same moves the primitive has.

**Why this priority**: Needed for looping clips and for validating names; not needed to draw one frame.

**Independent Test**: Compare the exported names with the primitive's `action` values and the aim set with the
primitive's target actions.

**Acceptance Scenarios**:

1. **Given** the exported action names, **When** compared with the primitive's `action` param values, **Then** they
   are the same list in the same order.
2. **Given** the exported cycle lengths, **When** any action except `fall`, `ko` and `wave` is posed at 0 and at its cycle
   length, **Then** the poses match.

---

### Edge Cases

- **Negative and very large times**: poses are defined for any finite time, the same as the primitive draws them.
- **Aim outside its range**: clamped as the primitive clamps it (0 to 200 degrees).
- **Non-finite inputs** (NaN, Infinity): the result is whatever the primitive would draw; the export adds no new
  checking and no new failure mode. Documented as "pass finite numbers".
- **Actions that don't loop on their listed length**: `fall` plays once over 1.1 s and then stays down; `ko` lies
  still with a slow head movement on a 2 s period, while its listed length is 1 s; `wave`'s arm repeats on its listed
  0.625 s but its body bob on 1/0.6 s, so the whole pose repeats every 5 s (found in implementation). The listed lengths
  are the ones the primitive uses to spread a crowd's phases. The documentation names these three; the other 14 actions
  repeat exactly on their listed length.
- **Mutation**: changing a returned pose or position object must not affect later calls or the primitive.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The public surface MUST offer the stickman's action names, in the primitive's order.
- **FR-002**: The public surface MUST offer the set of actions that take an aim (point, present, reach, look).
- **FR-003**: The public surface MUST offer each action's cycle length in seconds at speed 1, as the primitive uses it
  (to spread a crowd's phases), and the documentation MUST say which actions don't repeat on it (`fall`, `ko`, `wave`).
- **FR-004**: The public surface MUST offer a function from (action, local time, aim) to a pose: the joint angles and
  offsets the primitive draws from. It MUST be the same function the primitive uses, not a copy.
- **FR-005**: The public surface MUST offer a function from (pose, position, ground line, height, facing, head scale)
  to joint positions: hip, neck, head centre and radius, elbows, hands, knees and feet, and the drawn segments. It MUST
  be the same function the primitive uses.
- **FR-006**: The pose and positions types MUST be offered as types, with each field's meaning and units documented
  (angle conventions, the 120ths unit of the offsets, a sixth of the height as the limb unit).
- **FR-007**: Results MUST be deterministic: identical inputs give identical outputs, on every supported processor
  type within the cross-type tolerance the frames already have.
- **FR-008**: No existing frame may change: every reference hash on both processor types stays as it is, and no
  primitive, param or vocabulary entry changes.
- **FR-009**: The user guide MUST document the exports with one worked example (posing and drawing a figure of the
  caller's own) and say that pose values change only when the stickman's frames change (Principle V's reference log).
- **FR-010**: The constitution's public-surface list MUST be amended in the same change to include the pose helpers,
  and the plan's Constitution Check MUST record the boundary change.
- **FR-011**: The verify command MUST include a check that the exported functions are the primitive's own and that
  they agree with what the primitive draws for every action.

### Key Entities

- **Action name**: one of the stickman's 17 actions.
- **Pose**: joint angles (two arms, two forearms, two thighs, two shins), torso lean, head tilt, whole-body turn,
  horizontal and vertical offset, and an optional horizontal scale (used by `spin`).
- **Bones (positions)**: hip, neck, head centre and radius, two elbows, two hands, two knees, two feet, and the line
  segments between them, in the caller's canvas units.
- **Cycle length**: an action's listed length in seconds at speed 1: its exact period for 14 actions; `fall` plays
  once, `ko` rests, and `wave` repeats in full every 5 s.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A caller can pose and position a figure for any of the 17 actions with two calls and no other animspec
  setup (no canvas, no spec, no signal).
- **SC-002**: For all 17 actions at 24 sample times each, exported positions equal the primitive's own to the last
  digit on the processor type where the check runs.
- **SC-003**: 100% of existing reference frames are unchanged on both processor types.
- **SC-004**: The animspec-skills body builder (#75) can drop its need for any copied pose maths: it imports the poses
  from animspec 1.0.0.
- **SC-005**: The user guide's example runs as written and draws a posed figure.

## Boundaries *(mandatory, constitution Principle VII)*

### Outcome

- **For a caller drawing their own characters**: the stickman's motion (17 actions, joint angles, positions) as plain
  functions, so their figures move exactly like animspec's.
- **For animspec-skills**: one motion system shared by stick figures and clothed bodies.

### In scope

- Exporting the existing action list, target-action set, cycle lengths, pose function, positions function and their
  two types from the public surface.
- Documentation of units and conventions, a user-guide section with an example, and a verify check.
- The constitution amendment and the 1.0.0 release notes.

**Boundary change**: a new kind of export (a primitive's pose helpers) on the public surface. It is named here as a
boundary change; the constitution's Scope and Boundaries ("The vocabulary" entry, which lists what of a primitive is
public) is amended in the same change (a MINOR amendment: a material expansion of a section). No new output, runtime
dependency, external service, platform, primitive, param or spec field.

### Out of scope

- **The body builder itself** (clothes, proportions, faces, drawing): held by animspec-skills (#75).
- **New actions or changed poses**: any change to the stickman's motion is a normal stickman change with reference
  frames and a log entry, not part of this export.
- **A general skeleton or rig API** (custom joints, inverse kinematics, retargeting): not offered; callers who need it
  build it on these positions.
- **Exporting the stickman's renderers** (its six styles, speech marks, crowds): they stay internal; only the motion is
  shared.
- **Facing views** (three-quarter, side heads): held by animspec-skills (#74).

### External dependencies

- None.

### Non-negotiable constraints

- **Principle I**: the exports are pure, closed-form functions of their inputs; no state, clock or randomness.
- **Principle V**: no existing frame moves; a future change to pose values is a stickman change and goes through the
  reference log.
- **Principle VI**: one offline verify command, which gains the agreement check.
- **Principle VII**: the public-surface amendment ships in the same change.

## Assumptions

- **Names**: the exports keep the names they have inside the library (`STICK_ACTIONS`, `STICK_TARGET_ACTIONS`,
  `stickPose`, `stickBones`, `StickPose`, `Bones`) and the cycle table is exported as `STICK_CYCLES`; final names are
  confirmed at planning.
- **Stability promise**: pose values are as stable as the stickman's reference frames, because they are what those
  frames are drawn from. No separate versioning.
- **Release**: planned as 0.19.0 (a new export is a minor version under semantic versioning); shipped as 1.0.0, because v1.0 was redefined to mean characters that move and talk on a stable public surface (constitution 6.6.0, roadmap M3). No vocabulary bump.
- **Scope source**: the maintainer's request and decisions of 2026-12-06, animspec-skills issues #75 and #76, and
  spec 030 (the stickman's skeleton and poses).
