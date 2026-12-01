# Draw your own art

When no primitive is the thing you want, draw it: a `grid` with a `pattern` is a pixel canvas. From animspec
0.13.0 it can be placed, sized, seamless and shaded with 15 colours, which is 16-bit console sprite quality,
with no image files. Check the version first: on 0.12.0 a grid fills the frame and has three colours.

## The canvas

- `pattern`: one letter per cell, rows split by `/`. At most **64 cells per side**.
- `.` see-through, `#` foreground, `a` accent, `b` second tone (`roles.fg2`), `~` lit by the spectrum.
- `colors` (0.13.0+): up to 15 role names. Digits `1`–`9` and `A`–`F` draw them in order. `bg` in the list makes a
  solid background cell, which hides what is behind it.
- `x`, `y` (centre), `width`, `height` (0.13.0+): fractions of the frame, all bindable. For square cells,
  `height = width × (frame width / frame height) × rows / columns`.
- `solid: true` with `gap: 0` (0.13.0+) is seamless pixel art and one drawing operation. The default gap reads as an
  LED wall and costs one operation per cell: avoid it for large detailed art.
- Colour needs `--creative`; without it the palette is an even grey ramp, so order `colors` dark to light.

## A shaded sprite

Selection: `selectDetailed("retro", 0.3, 0, ["grid", "rings", "emitter"])`

```json
{ "background": "black", "accent": "#d02020", "pixelMode": true,
  "roles": { "ink": "#12080c", "dark": "#4a2c2c", "mid": "#b08860", "lit": "#dcc090", "glow": "#f8ecc8", "red": "#d02020" },
  "layers": [
    { "type": "rings", "x": 0.5, "y": 0.45, "radius": 0.4, "period": 4 },
    { "type": "grid", "solid": true, "gap": 0, "colors": "ink,dark,mid,lit,glow,red", "x": 0.5, "y": 0.45, "width": 0.25, "height": 0.4444,
      "pattern": "...1111111111.../..155555544431../.15555554444331./.15554444443331./1555444444333321/1554444443333321/1541111431111321/1541661431661321/1541661331661221/1441111331111221/.14433311333221./.12333311332221./..111333332211../...1515151431.../...1414141321.../....11111111...." },
    { "type": "emitter", "source": "point", "x": 0.5, "y": 0.6, "colour": "accent", "gravity": 0.4, "size": 14 }
  ] }
```

## How 16-bit art is shaded

1. **Silhouette first.** Fill it with one colour. If you can't tell what it is, colour won't help.
2. **Ramps**: 3–5 steps per material from dark to light, shifting hue (shadows cooler, lights warmer).
3. **One light**, upper left. Planes facing it take the light steps, planes away the dark ones. Raised parts
   get a light top edge and a dark underside.
4. **Outline** the outside in the darkest colour, and separate parts that overlap.
5. **Highlights last**: a few near-white cells on metal, eyes and wet surfaces.
6. **Dither only at a band's edge**, never a whole area: full-frame checkering is also a photosensitivity risk.
7. No stray single cells. Symmetric things are symmetric by construction.

For anything over about 20 cells, write a small script: a formula giving height and material per cell, lit from the
upper left and quantised to the ramp, is more reliable than typing rows. Use the formula, never a random call.

## Motion

- **Move, pulse or slide**: `bind` `x`, `y`, `width` and `height` together. No redrawing.
- **Change the drawing** (a blink, a jaw, running blood): one sequence clip per drawing, at most 64 clips a spec.
- **Parts**: separate grids for what moves on its own. At most 12 layers, so plan them. Larger art is several
  grids side by side.
- There is no rotation: draw each angle.

## Check

Render it at delivery size and **look**. Keep cells whole: choose sizes where `width × frame width / columns` is an
integer. Nothing here checks that a drawing is good.
