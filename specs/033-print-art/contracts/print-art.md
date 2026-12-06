# Contract: Print-Art Styles

The public surface this feature adds. It is part of "The format" (constitution Principle VII). The JSON schema is
generated from the registry, so these entries appear there automatically.

## 1. `profile: "pop"`

```json
{ "profile": "pop", "background": "white", "layers": [ { "type": "dither", "colors": "yellow", "drive": "none" } ] }
```

- **Accepted** with `gameboy-dmg` and `genesis`. Honoured only when the host renders in creative mode.
- **Outside creative mode**, the render is byte-identical to the same spec without `profile`.
- **Named roles it supplies:** `fg2`, `yellow`, `red`, `blue`, `cyan` and `magenta`. A spec's own `roles` entry of the
  same name wins. A role is usable wherever a primitive takes role names (`dither`, `grid` and `sprite` colours, and
  `halftone` and `burst`). Primitives with a fixed `fg`, `accent` or `fg2` choice take the profile through those three.
- **Validator message** for a bad value: `profile dropped (must be gameboy-dmg, genesis or pop)`.

## 2. Layer `halftone`

```json
{ "type": "halftone", "mode": "benday", "cell": 0.02, "angle": 45, "level": 0.35, "colors": "red",
  "x0": 0, "y0": 0, "x1": 1, "y1": 1, "drive": "level" }
```

```json
{ "type": "halftone", "mode": "offset", "colors": "cyan,magenta,yellow,fg", "misregister": 0.2, "drive": "none" }
```

```json
{ "type": "halftone", "mode": "screen-lines", "cell": 0.012, "angle": 30, "level": 0.4, "direction": "radial" }
```

Params, ranges and defaults: [data-model.md](../data-model.md). Out-of-range numbers are clamped and unknown enum
values dropped, as for every primitive.

**Guarantees**:
- The grid is anchored at the frame origin, and moves neither with time nor the signal.
- With `drive: "level"`, coverage stays within `level ± 10%` (offset: ± 5%).
- Nothing is drawn outside the region.
- `offset` misregistration depends only on the seed and the layer's index.
- Every pixel is a palette colour, or an antialiased mix of palette colours.

## 3. Layer `burst`

```json
{ "type": "burst", "x": 0.7, "y": 0.3, "size": 0.35, "spikes": 16, "jag": 0.35, "fill": "yellow", "outline": "fg",
  "drive": "none" }
```

```json
{ "type": "burst", "drive": "beat", "threshold": 0.6, "ring": true, "lines": true, "invert": true }
```

**Guarantees**:
- The irregular outline is the same on every frame for a given seed and layer.
- With `drive: "beat"`, nothing is drawn below `threshold`. Strength is `beat` if the frame has it, else `amplitude`.
- With `invert`, at most one inversion run per half second, and none when `reducedFlicker` is on.
- With `reducedFlicker`, a beat-driven burst eases in up to 60% alpha with a half-width outline; static and level-driven bursts are unchanged.

## 4. Vocabulary

- `VOCABULARY_VERSION` rises from 32 to 33.
- `golden/vocabulary.json` and `VOCABULARY.md` list `halftone`, `burst` and the profile value.
