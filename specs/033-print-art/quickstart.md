# Quickstart: validating print-art styles

These run from the repository root on the feature branch. "Expected" is what passes.

## 1. The whole gate

```bash
npm run verify
```

**Expected**:
- Every gate passes. The budget gate lists `halftone` and `burst` at or under 3,000 operations and 50 ms.
- Every existing golden hash is unchanged on arm64.
- The x64 set is refreshed through Docker (`npm run golden:update` per the release runbook), with only new cases added.

## 2. A pop page by hand

```bash
cat > /tmp/pop.json <<'J'
{ "profile": "pop", "background": "white", "layers": [
  { "type": "halftone", "mode": "benday", "colors": "red", "level": 0.4, "x1": 0.5, "drive": "none" },
  { "type": "halftone", "mode": "benday", "colors": "blue", "level": 0.3, "x0": 0.5, "drive": "none" },
  { "type": "burst", "x": 0.72, "y": 0.35, "size": 0.45, "fill": "yellow", "lines": true, "drive": "none" },
  { "type": "stickman", "action": "point", "x": 0.3, "colour": "fg", "style": "bold", "drive": "none" } ] }
J
npm run build && node dist-cli/animspec.js render /tmp/pop.json --signal <any .asft track> --creative --width 1200 --height 1800 --start 0 --end 1 --png /tmp/pop
```

**Expected**: an off-white page; red dots left and blue dots right, on one continuous grid where they meet; a yellow
starburst outlined in black, with speed lines; a black stick figure. Without `--creative`, the same page in black and
white.

## 3. Offset print and manga screentone

Render `mode: "offset"` twice with the same seed and compare the hashes: they are identical. With another `--seed`,
the screens shift. Render `screen-dots` and `screen-lines` at `level` 0.2, 0.4 and 0.6: the coverage measured on the
PNG is within 5% of each.

## 4. Flash safety (one-off, recorded in the PR)

```bash
npm run loops:generate      # the new halftone and burst loops
node ../animspec-skills/packages/kit/src/check-flash.mjs loops/halftone.gif
node ../animspec-skills/packages/kit/src/check-flash.mjs loops/burst.gif
```

**Expected**: both pass, with no general or red hits. The `burst` loop runs with `invert: true` over the beat-heavy
reference signal.

## 5. The comic test (SC-005)

Rebuild the comic kit's example page (animspec-skills `skills/animspec-comic/examples/comic.md`) as one animspec spec
per panel with `profile: "pop"`. Put it beside the kit's page. A reviewer judges it at least as good.
