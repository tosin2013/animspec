# Data Model: Pose Export

These are the existing types, now public. Units and conventions follow spec 030 and are restated here.

## StickAction

One of 17 names, in this order: `idle`, `walk`, `run`, `jump`, `punch`, `kick`, `hit`, `fall`, `ko`, `wave`, `dance`,
`point`, `present`, `reach`, `look`, `bow`, `spin`. Any other string passed to `stickPose` gives `idle`.

## StickPose

| Field | Type | Meaning and units |
|---|---|---|
| `A` | `[number, number]` | Arm angle for the figure's back and front arm, in degrees from straight down. It grows forwards and up; 180 is straight up. |
| `E` | `[number, number]` | Forearm bend, in degrees, added to `A`. |
| `T` | `[number, number]` | Thigh angle, in degrees from straight down, growing forwards. |
| `K` | `[number, number]` | Shin bend backwards from the thigh, in degrees. |
| `lean` | `number` | Torso tilt forwards, in degrees. |
| `tilt` | `number` | Head tilt, in degrees, on top of the lean. |
| `rot` | `number` | Whole-body turn about the feet, in degrees (`fall` and `ko` lie down at -88). |
| `dx`, `dy` | `number` | Hip offset in 120ths of the figure's height. Positive `dy` is down. |
| `scaleX` | `number?` | Horizontal scale about the figure's x, for `spin` (negative means turned round). Absent means 1. |

"Forwards" follows `face`: +1 faces right and -1 faces left.

## StickBones

| Field | Type | Meaning |
|---|---|---|
| `neck` | `Pt` | Neck, in canvas pixels. The hip is `joints[0]`. |
| `head`, `headR` | `Pt`, `number` | Head centre and radius. |
| `hands`, `feet` | `Pt[2]` | Back and front hand, back and front foot. |
| `joints` | `Pt[]` | `[hip, neck, elbow0, knee0, elbow1, knee1]`. |
| `segs` | `[Pt, Pt][]` | Torso, then per side: upper arm, forearm, thigh, shin. |

`Pt` is `[x, y]` in the caller's canvas units, with y pointing down.

Limb unit: `L = size / 6`. `size` is a nominal height: at a straight stand the head top is about 5 L above the
ground (hip 2 L, torso 1.9 L, neck gap and head about 1.1 L). Torso
1.9 L, upper arm 0.95 L, forearm 0.9 L, thigh and shin L each, head radius 0.48 L × `headScale`.

## STICK_CYCLES

`Record<StickAction, number>`: seconds per cycle at speed 1. 14 actions repeat exactly on it. `fall` plays once over
1.1 s and stays down; `ko` is listed at 1 s, but its head moves on a 2 s period; `wave` is listed at 0.625 s (its
arm), but its body bob runs at 0.6 Hz, so the whole pose repeats every 5 s.

## Relationships

`stickPose(action, t, aim)` gives a `StickPose`; `stickBones(pose, x, ground, size, face, headScale)` gives
`StickBones`. The primitive's per-figure code adds only its signal bob (drive) and crowd phase on top. Both are
outside this export.
