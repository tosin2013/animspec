# Quickstart: validating Pose Export

## Prerequisites

Node 22+, `npm ci`, on an arm64 or x64 machine with a reference set.

## Scenarios

1. **The whole chain**: `npm run verify` passes. Every golden hash is unchanged, and `git diff --stat golden/` is
   empty.
2. **Agreement**: `npm run verify:determinism` reports the pose agreement check passing:
   - identity;
   - enum order;
   - the target list;
   - 17 actions × 24 times equal to the primitive's;
   - cycles for 14 actions, and wave's 5 s repeat;
   - frozen constants.
3. **Built package**: `npm run verify:package` reports the five runtime names present in `dist/index.js`, and one
   pose equal to the source pose.
4. **The guide's example** (SC-005): copy the "Pose your own figures" example from `docs/user-guide.md` into a
   scratch file. Run it with `npx tsx`, and look at the PNG it writes: a figure mid-walk, drawn with the caller's own
   lines.
5. **Mutation** (Edge Cases): in a scratch script, `STICK_ACTIONS.push("x")` and
   `STICK_CYCLES.walk = 9` throw in strict mode (frozen). After any change to a returned pose, a new call returns the
   original values.
