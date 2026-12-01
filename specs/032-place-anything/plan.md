# Implementation Plan: Place Anything

**Branch**: `feature/032-place-anything` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

- **`grid`**: a rectangle (`gx0`, `gy0`, `gw`, `gh`) replaces the frame in every expression; the
  defaults give exactly 0, 0 and the frame. `parsePattern` takes a `palette` flag, set when
  `colors` is non-empty. `parseRoleList` is `dither`'s parser with a limit.
- **One operation**: with `solid`, `gap: 0`, a pattern and no breaks, cells are written to an
  off-screen image clipped to the frame and copied in unsmoothed.
- **Centred primitives, `led`, `emitter`**: position and colour params in place of constants.
- **Skills check**: unquoted YAML values that real parsers reject now fail the registry gate.

## Constitution Check (6.3.0)

| Principle | Verdict | Notes |
| --- | --- | --- |
| I | Pass | Pure functions of the params and frame. |
| II–IV | Pass | Registry params; exact palette colours; every bad value reported. |
| V | Pass | No exception. All existing hashes unchanged. |
| VI–VII | Pass | Existing gates; no boundary change. |
