# Feature Specification: Place Anything

**Feature Branch**: `feature/032-place-anything`

**Created**: 2026-12-01

**Status**: Implemented (0.13.0)

**Input**: Issues #205, #204, #197, #172, #195 and #198, from building music videos and a Short on
0.12.0. Maintainer decisions (2026-12-01): ship the six together, and make drawn art reach
16-bit console quality, which adds a palette to `grid` and a spawn point to `emitter`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A drawn object anywhere (Priority: P1)

1. **Given** a `grid` with `x`, `y`, `width` and `height`, **When** a frame is rendered, **Then** it
   fills exactly that rectangle and nothing else. Each is bindable.
2. **Given** `solid` and `gap: 0`, **Then** cells meet with no seam.

### User Story 2 - 16-bit art (Priority: P1)

1. **Given** `colors` naming up to 15 roles, **When** a pattern uses `1`–`9` and `A`–`F`, **Then** each
   cell is exactly its role's colour in creative mode.
2. **Given** a digit naming `bg`, **Then** the cell hides the layers behind it.
3. **Given** monochrome, **Then** the names are an even grey ramp, as `dither`'s are.

### User Story 3 - Placed shapes, signs and particles (Priority: P1)

1. **Given** `x` and `y` on `rings`, `orbits`, `particles`, `shape` or `spiral`, **Then** it is centred there.
2. **Given** `rings` `period: 2`, **Then** frames two seconds apart are identical at a constant signal.
3. **Given** `x`, `y`, `width` and `size` on `led`, **Then** the sign is placed and sized.
4. **Given** `emitter` `colour: "accent"` and `source: "point"`, **Then** accent particles spawn at `x`, `y`.

### Edge Cases

- **Off-frame**: draws only what shows; wholly off-frame draws nothing.
- **A digit past the last colour**: reported, and drawn as off.
- **Digits without `colors`**: unknown letters, reported and drawn as off, exactly as before.
- **A gap wider than a cell**: the cell draws nothing.
- **A transparent background**: a `bg` cell is the background, so it is transparent in the output.

## Requirements *(mandatory)*

- **FR-001**: `grid` MUST accept `x`, `y` (-0.5..1.5), `width`, `height` (0.01..2) and `gap` (0..16).
- **FR-002**: `grid` MUST accept `colors`. `checker` is unchanged.
- **FR-003**: Seamless pattern art MUST cost one drawing operation, and draw the same pixels as the
  per-cell path.
- **FR-004**: The five centred primitives and `led` MUST accept `x` and `y`; `rings` MUST accept
  `radius` and `period`; `led` MUST accept `width` and `size`.
- **FR-005**: `emitter` MUST accept `colour` and `source: "point"` with `x` and `y`.
- **FR-006**: Every default MUST reproduce the 0.12.0 picture.
- **FR-007**: The `pattern` descriptions MUST state the 64 x 64 limit.
- **FR-008**: The vocabulary version MUST rise to 25.

## Success Criteria *(mandatory)*

- **SC-001**: 100% of existing reference frames are byte-identical in both sets.
- **SC-002**: A 12-layer spec of full 64 x 64 palette art stays within the composition budget.

## Boundaries *(mandatory, constitution Principle VII)*

- **Outcome**: drawn and built-in objects placed, sized and coloured.
- **In scope**: the params above, validator reports, checks, reference cases and docs.
- **Boundary change**: none. No new export or kind of output.
- **Out of scope**: rotation; native vector paths; palettes on `checker`; positions on `radial`, `dots`
  and other primitives; spacing in `sprite` (#193); scaled previews (#194).
- **External dependencies**: None.
- **Non-negotiable constraints**: Principles I–VII. Principle V has no exception: digits are read
  only when `colors`, a new param, is set.

## Assumptions

- A layer of 64 x 64 and 15 colours matches the largest 16-bit console sprite; larger art uses several.
- `rings` keeps its original expression at the default period, so its floating-point result is unchanged.
