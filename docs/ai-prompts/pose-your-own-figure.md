# Pose your own figure

## Scenario

A team wants its own character (a mascot, a clothed cartoon, a silhouette) to walk, wave, point and bow
in a video, without drawing every frame. From 1.0.0 animspec exports the `stickman` primitive's motion:
`stickPose` gives the joint angles for an action at any time, and `stickBones` turns them into joint
positions on your canvas. The host draws the character over those joints, so it moves exactly as the
stick figure does, frame for frame. See the user guide, [Pose your own figures](../user-guide#pose-your-own-figures).

## Example prompt

```text
Build a "mascot walk" renderer with animspec 1.0.0 or later.

1. mascot.js (Node 22+, ESM): import { createCanvas } from "@napi-rs/canvas"
   and { stickPose, stickBones, STICK_ACTIONS, STICK_CYCLES } from "animspec".
   Render 3 seconds at 24 fps, 640x360, to frames/0000.png and up.
   - Time comes only from the frame index: t = i / 24. No Date, no Math.random.
   - Seconds 0-2: action "walk", the figure travelling from x 80 to x 420
     (x = 80 + 170 * t), ground line at y 330, size 220 px, facing right
     (face = 1). Seconds 2-3: action "wave" at x 420, with local time t - 2.
   - Per frame: pose = stickPose(action, localT, 90);
     bones = stickBones(pose, x, 330, 220, 1, 1.15).
   - Draw the mascot from the bones: a rounded body polygon along bones.segs[0]
     (the torso), limbs as thick round-capped strokes along the other segs, the far
     side (index 0) darker and drawn first, a head circle at bones.head with radius
     bones.headR, and two eyes offset towards the facing side. Pick one palette of
     four colours and keep it.
   - Draw the ground line, fixed, so the feet can be checked against it.
2. Encode the frames with ffmpeg (raw RGBA on stdin, or the PNGs) to mascot.mp4.
3. check.js: for frames 0, 12, 24 and 36, also stroke the bare bones (thin
   red lines along bones.segs) over a copy of the mascot frame and save
   check/NNNN.png, so a person can see the drawing follows the skeleton.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

Units, for the model and for you: angles are degrees, `face` is 1 (right) or -1 (left), `size` is the
figure's height scale in canvas pixels, and `stickBones` returns `joints`, `segs`, `neck`, `head` and
`headR` in canvas units, y down. The four aimed actions (`point`, `present`, `reach`, `look`) take the
third argument of `stickPose` as an arm angle; the user guide shows how to turn a target point into one.

## What it yields

- `mascot.js`: the frames, drawn by the host over animspec's joint positions.
- `mascot.mp4`, and `check.js`, which overlays the bare skeleton on a few frames.

## What to check

- Rendering twice gives byte-identical PNGs: all time comes from the frame index.
- The feet meet the ground line. Step through a few walking frames: the pose walks in place, and the host
  moves `x`, so if the planted foot slides along the ground, change the travel speed (170 px a second in
  the prompt) until it holds still. The right speed depends on `size`.
- The pose functions are animspec's: the code imports `stickPose` and `stickBones`, and doesn't copy or
  re-derive the joint maths.
- The action switch at 2 seconds uses local time (`t - 2`), so the wave starts at its own beginning.
- `fall` plays once and stays down, and `wave` repeats every 5 seconds; a loop that uses them is planned
  around that (see "Looping" in the user guide).
