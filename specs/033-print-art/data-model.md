# Data Model: Print-Art Styles

The spec format is the data model. Everything below is a spec field or a layer's params, sanitised by the registry
(Principle II). Bad values are dropped and reported (Principle IV).

## Spec field: `profile` (existing, gains a value)

| Value | Since | Honoured |
|---|---|---|
| `gameboy-dmg` | 0.10.0 | creative mode |
| `genesis` | 0.10.0 | creative mode |
| **`pop`** | this feature | creative mode |

- **Any other value** is dropped and reported: `profile dropped (must be gameboy-dmg, genesis or pop)`.
- **Resolved palette under `pop`**: see research.md R7. It is `{ bg, fg, accent, roles: { fg2, yellow, red, blue, cyan,
  magenta, ...spec roles }, profile: "pop" }`.

## Layer: `halftone`

Category `structure`, tier `contrib`. Params:

| Param | Type | Range or values | Default | Meaning |
|---|---|---|---|---|
| `mode` | enum | `benday`, `tone`, `offset`, `screen-dots`, `screen-lines` | `benday` | which screen |
| `cell` | number | 0.004–0.1 | 0.02 | dot or line spacing, as a fraction of the frame's shorter side; never under 2 px (the user guide suggests 0.012 for screentone) |
| `angle` | number | 0–180 | 45 | screen angle, in degrees (with `cell`, snapped to the nearest whole-pixel lattice: research R1); offset draws its screens at `angle` − 30, + 30, − 45 and + 0, which is 15°, 75°, 0° and 45° at the default |
| `level` | number | 0–1 | 0.35 | ink coverage (tone and graded screentone: coverage at the full end) |
| `colors` | string | 1–4 role names | empty (auto: `fg`; offset: the R5 default) | ink roles: bg, fg, accent, fg2, or a `roles` / profile name; a name no palette supplies draws in `fg` |
| `direction` | enum | `none`, `vertical`, `horizontal`, `radial` | `none` | gradient from empty to `level`: down, rightward, or outward from the region's centre; offset ignores it; tone always grades, so `none` means vertical for tone |
| `misregister` | number | 0–0.5 | 0.15 | offset only: the largest shift of a screen, in cells, seeded |
| `x0`, `y0`, `x1`, `y1` | number | 0–1 | 0, 0, 1, 1 | the region |
| `drive` | enum | `level`, `none` | `level` | level: coverage ±10% with the signal (offset ±5%, since four screens' edges move at once); none: static |

**Rules**:
- **Screentone modes** use only the first colour.
- **`benday`** uses the first colour; a second colour, if given, fills the region behind the dots (a tint on a
  colour).
- **`offset`** draws up to four screens, in order, opaque (R5).
- **The grid** is anchored at the frame origin (R2).

## Layer: `burst`

Category `motion`, tier `contrib`. Params:

| Param | Type | Range or values | Default | Meaning |
|---|---|---|---|---|
| `x`, `y` | number | 0–1 | 0.5, 0.5 | centre |
| `size` | number | 0.05–1.5 | 0.4 | outer diameter, as a fraction of the frame's shorter side |
| `spikes` | number | 6–48 | 16 | points (whole number) |
| `jag` | number | 0–0.9 | 0.35 | spike depth: inner radius = outer × (1 − jag) |
| `rotation` | number | 0–360 | 0 | degrees |
| `fill` | string | role name | `accent` | fill role (`none` for an outline only) |
| `outline` | string | role name | `fg` | outline role (`none` for no outline) |
| `outlineWidth` | number | 0–0.05 | 0.012 | as a fraction of the shorter side |
| `ring` | boolean | | false | a shockwave ring |
| `lines` | boolean | | false | radial speed lines from the burst's edge to the frame's edge |
| `drive` | enum | `level`, `beat`, `none` | `level` | R4 |
| `threshold` | number | 0.05–1 | 0.6 | beat: the strength at which it shows |
| `invert` | boolean | | false | beat: an inversion inside the burst, rate-limited (R4) |

**Reduced flicker** softens only `drive: "beat"` (the mode that pops in): it eases in up to 60% alpha with a half-width outline and never inverts. Static and level-driven bursts draw as normal, since hosts such as the CLI always render with reduced flicker on.

**Irregularity**: each spike's radius varies by up to 12%, from `mulberry32(layerSeed ?? seed)`. It is the same every
frame.

## State

None. Both primitives are pure functions of `(spec, frame, seed)`. The burst's apparent decay is the host's onset
envelope (R4).
