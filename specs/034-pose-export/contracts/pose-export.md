# Contract: the pose helpers (public surface, from 0.19.0)

```ts
import { STICK_ACTIONS, STICK_TARGET_ACTIONS, STICK_CYCLES, stickPose, stickBones } from "animspec";
import type { StickAction, StickPose, StickBones } from "animspec";

STICK_ACTIONS: readonly StickAction[]                 // frozen, 17 names, the primitive's `action` enum order
STICK_TARGET_ACTIONS: readonly StickAction[]          // frozen: ["point", "present", "reach", "look"]
STICK_CYCLES: Readonly<Record<StickAction, number>>   // frozen, seconds per cycle at speed 1

stickPose(action: string, t: number, aim: number): StickPose
stickBones(pose: StickPose, x: number, ground: number, size: number, face: number, headScale: number): StickBones
```

## Guarantees

1. **The same code**: `stickPose` and `stickBones` are the functions the `stickman` primitive draws with, not copies.
2. **Pure**: no state, clock or randomness. The same arguments give the same result. Every call returns new objects.
3. **Stable as the frames**: values change only when stickman frames change. Such a change comes with a golden update
   and a `golden/CHANGES.md` row.
4. **Unknown action**: gives the idle pose. **aim**: used only by the aimed actions, and clamped to 0–200.
5. **Inputs**: pass finite numbers. Nothing is validated, and nothing throws. `face` is +1 (right) or -1 (left);
   `headScale` is 1 for the default head.
6. **Not offered**: the stickman's renderers, its signal bob, crowd placement and `stickFigureBones`.
