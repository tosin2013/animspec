---
title: Gallery
---

One card per primitive, every frame drawn by the committed library from the
same fixed seed while the signal sweeps quiet to loud and back. The
[vocabulary page](/vocabulary) carries the full param tables: each card here
is a picture and a name, the vocabulary is the reference.

Vocabulary version 33 · 57 primitives ·
rendered with `npm run loops:generate`

<div class="cards">
  <figure class="card">
    <img src="/loops/grid.gif" alt="grid: matrix grid of cells lit by the frequency spectrum, or drawn from a `pattern` of rows split by / (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single cells" loading="lazy">
    <figcaption>
      <h3>grid<span class="tier">core</span></h3>
      <p>matrix grid of cells lit by the frequency spectrum, or drawn from a `pattern` of rows split by / (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single cells</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/barcode.gif" alt="barcode: dense scrolling vertical barcode of the signal" loading="lazy">
    <figcaption>
      <h3>barcode<span class="tier">core</span></h3>
      <p>dense scrolling vertical barcode of the signal</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/checker.gif" alt="checker: a checkerboard whose squares flip with the spectrum, or follow a `pattern` of rows split by / tiled across the squares (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single squares" loading="lazy">
    <figcaption>
      <h3>checker<span class="tier">core</span></h3>
      <p>a checkerboard whose squares flip with the spectrum, or follow a `pattern` of rows split by / tiled across the squares (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single squares</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/dither.gif" alt="dither: an ordered (Bayer) dither gradient through up to six palette roles in a rectangular region — dithered skies, ground, props and UI bars for DOS/VGA-style scenes; exact colours, no blending" loading="lazy">
    <figcaption>
      <h3>dither<span class="tier">contrib</span></h3>
      <p>an ordered (Bayer) dither gradient through up to six palette roles in a rectangular region — dithered skies, ground, props and UI bars for DOS/VGA-style scenes; exact colours, no blending</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/halftone.gif" alt="halftone: a print screen in a rectangular region (spec 033): Ben-Day dots (the flat comic and pop-art tint), graded halftone tone, offset colour screens at print angles with a seeded misregistration, or manga screentone dots and lines; the grid is fixed to the frame and never moves" loading="lazy">
    <figcaption>
      <h3>halftone<span class="tier">contrib</span></h3>
      <p>a print screen in a rectangular region (spec 033): Ben-Day dots (the flat comic and pop-art tint), graded halftone tone, offset colour screens at print angles with a seeded misregistration, or manga screentone dots and lines; the grid is fixed to the frame and never moves</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/image.gif" alt="image: a declared image asset (spec `assets`: id + sha256), placed, fitted, cropped, flipped, faded and optionally tiled and scrolled for backgrounds and parallax; in the art's own colours in creative mode, or mapped to the palette; nearest-sampled at whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>image<span class="tier">contrib</span></h3>
      <p>a declared image asset (spec `assets`: id + sha256), placed, fitted, cropped, flipped, faded and optionally tiled and scrolled for backgrounds and parallax; in the art's own colours in creative mode, or mapped to the palette; nearest-sampled at whole pixels in pixel mode</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/bars.gif" alt="bars: vertical magnitude-spectrum bars; whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>bars<span class="tier">core</span></h3>
      <p>vertical magnitude-spectrum bars; whole pixels in pixel mode</p>
      <p class="meta">signal-bars · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/hbars.gif" alt="hbars: horizontal magnitude bars growing from the left edge; whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>hbars<span class="tier">core</span></h3>
      <p>horizontal magnitude bars growing from the left edge; whole pixels in pixel mode</p>
      <p class="meta">signal-bars · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/versus-bars.gif" alt="versus-bars: two opposed arcade health bars with damage tails, read from the frame's coords (coords[0] left, coords[1] right: x = health, y = damage tail, 0..1); without coords they show the low and high spectrum halves; whole-pixel edges, angled ends as pixel steps" loading="lazy">
    <figcaption>
      <h3>versus-bars<span class="tier">contrib</span></h3>
      <p>two opposed arcade health bars with damage tails, read from the frame's coords (coords[0] left, coords[1] right: x = health, y = damage tail, 0..1); without coords they show the low and high spectrum halves; whole-pixel edges, angled ends as pixel steps</p>
      <p class="meta">signal-bars · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/line-chart.gif" alt="line-chart: a line chart: the frame's coords (each coord's y is a value, 0 bottom to 1 top, in order) or, without coords, the spectrum, as a polyline over two light axes, drawn left to right up to `reveal`; the newest point is an accent head that grows with the signal" loading="lazy">
    <figcaption>
      <h3>line-chart<span class="tier">contrib</span></h3>
      <p>a line chart: the frame's coords (each coord's y is a value, 0 bottom to 1 top, in order) or, without coords, the spectrum, as a polyline over two light axes, drawn left to right up to `reveal`; the newest point is an accent head that grows with the signal</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/radial.gif" alt="radial: a circular/polar spectrum radiating from the center" loading="lazy">
    <figcaption>
      <h3>radial<span class="tier">core</span></h3>
      <p>a circular/polar spectrum radiating from the center</p>
      <p class="meta">signal-bars · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/wave.gif" alt="wave: an oscilloscope/seismograph line of the signal" loading="lazy">
    <figcaption>
      <h3>wave<span class="tier">core</span></h3>
      <p>an oscilloscope/seismograph line of the signal</p>
      <p class="meta">signal-line · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/lissajous.gif" alt="lissajous: a Lissajous curve traced from the waveform" loading="lazy">
    <figcaption>
      <h3>lissajous<span class="tier">core</span></h3>
      <p>a Lissajous curve traced from the waveform</p>
      <p class="meta">signal-line · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/particles.gif" alt="particles: a rotating ring of squares sized by the spectrum; whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>particles<span class="tier">core</span></h3>
      <p>a rotating ring of squares sized by the spectrum; whole pixels in pixel mode</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/orbits.gif" alt="orbits: concentric counter-rotating rings of points" loading="lazy">
    <figcaption>
      <h3>orbits<span class="tier">core</span></h3>
      <p>concentric counter-rotating rings of points</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/dots.gif" alt="dots: a scattered star-field of points keyed to the spectrum (deterministic)" loading="lazy">
    <figcaption>
      <h3>dots<span class="tier">core</span></h3>
      <p>a scattered star-field of points keyed to the spectrum (deterministic)</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/shape.gif" alt="shape: a reactive polygon at center, radius pulsing with amplitude" loading="lazy">
    <figcaption>
      <h3>shape<span class="tier">core</span></h3>
      <p>a reactive polygon at center, radius pulsing with amplitude</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/rings.gif" alt="rings: concentric expanding circles that pulse with the beat; whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>rings<span class="tier">core</span></h3>
      <p>concentric expanding circles that pulse with the beat; whole pixels in pixel mode</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/spiral.gif" alt="spiral: a spiral of points winding out from the center" loading="lazy">
    <figcaption>
      <h3>spiral<span class="tier">core</span></h3>
      <p>a spiral of points winding out from the center</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/scan.gif" alt="scan: sweeping scanlines revealed where the signal is high" loading="lazy">
    <figcaption>
      <h3>scan<span class="tier">core</span></h3>
      <p>sweeping scanlines revealed where the signal is high</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/flash.gif" alt="flash: a full-frame flash/invert on loud moments (beat)" loading="lazy">
    <figcaption>
      <h3>flash<span class="tier">core</span></h3>
      <p>a full-frame flash/invert on loud moments (beat)</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/burst.gif" alt="burst: a jagged comic starburst (spec 033) with fill and outline roles, an optional shockwave ring and speed lines: static behind lettering, pulsing with the level, or an impact shown while the onset is strong, with a rate-limited inversion" loading="lazy">
    <figcaption>
      <h3>burst<span class="tier">contrib</span></h3>
      <p>a jagged comic starburst (spec 033) with fill and outline roles, an optional shockwave ring and speed lines: static behind lettering, pulsing with the level, or an impact shown while the onset is strong, with a rate-limited inversion</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/sweep.gif" alt="sweep: a bright vertical bar sweeping across the frame" loading="lazy">
    <figcaption>
      <h3>sweep<span class="tier">core</span></h3>
      <p>a bright vertical bar sweeping across the frame</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/noise.gif" alt="noise: deterministic seeded digital noise gated by energy" loading="lazy">
    <figcaption>
      <h3>noise<span class="tier">core</span></h3>
      <p>deterministic seeded digital noise gated by energy</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/caption.gif" alt="caption: a closed-caption box of the active text/label, with optional case, box style and position" loading="lazy">
    <figcaption>
      <h3>caption<span class="tier">core</span></h3>
      <p>a closed-caption box of the active text/label, with optional case, box style and position</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/rain.gif" alt="rain: Matrix-style digital rain of the active text characters" loading="lazy">
    <figcaption>
      <h3>rain<span class="tier">core</span></h3>
      <p>Matrix-style digital rain of the active text characters</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/text.gif" alt="text: the active label as large centered text" loading="lazy">
    <figcaption>
      <h3>text<span class="tier">core</span></h3>
      <p>the active label as large centered text</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/crosshair.gif" alt="crosshair: a coordinate crosshair + numeric read-out (data-screen)" loading="lazy">
    <figcaption>
      <h3>crosshair<span class="tier">core</span></h3>
      <p>a coordinate crosshair + numeric read-out (data-screen)</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/led.gif" alt="led: an LED dot-matrix sign: scrolling text or a named pixel icon (car, coffee, heart, home, music, ...), with an animated effect that reacts to the audio (glow/pulse/blink/equalize/sparkle/wipe)" loading="lazy">
    <figcaption>
      <h3>led<span class="tier">core</span></h3>
      <p>an LED dot-matrix sign: scrolling text or a named pixel icon (car, coffee, heart, home, music, ...), with an animated effect that reacts to the audio (glow/pulse/blink/equalize/sparkle/wipe)</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/stickman.gif" alt="stickman: animspec's default avatar: an articulated stick figure that acts (idle, walk, run, jump, punch, kick, hit, fall, ko, wave, dance), points, presents, reaches or looks at a target, speaks the frame's label in a bubble, stands where the frame's coords say, hops on the beat, and draws as one figure or a crowd of up to 12; styles classic, bold, outline, chibi, pixel and joints" loading="lazy">
    <figcaption>
      <h3>stickman<span class="tier">core</span></h3>
      <p>animspec's default avatar: an articulated stick figure that acts (idle, walk, run, jump, punch, kick, hit, fall, ko, wave, dance), points, presents, reaches or looks at a target, speaks the frame's label in a bubble, stands where the frame's coords say, hops on the beat, and draws as one figure or a crowd of up to 12; styles classic, bold, outline, chibi, pixel and joints</p>
      <p class="meta">sprite · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/sprite.gif" alt="sprite: an animated chunky-pixel character (built-in mascot/bot/ghost, or any named pixel icon) that walks/bounces/orbits, faces its direction of travel, switches to an idle/jump pose, and hops on the beat — a composable actor, quantizes with the retro palette; `hero` is a 16-bit-era character whose parts (outline, hair, hair-light, skin, eyes, gold, cloak, cloak-shade, tunic, boots) take colours from the spec's `roles` in creative mode" loading="lazy">
    <figcaption>
      <h3>sprite<span class="tier">extended</span></h3>
      <p>an animated chunky-pixel character (built-in mascot/bot/ghost, or any named pixel icon) that walks/bounces/orbits, faces its direction of travel, switches to an idle/jump pose, and hops on the beat — a composable actor, quantizes with the retro palette; `hero` is a 16-bit-era character whose parts (outline, hair, hair-light, skin, eyes, gold, cloak, cloak-shade, tunic, boots) take colours from the spec's `roles` in creative mode</p>
      <p class="meta">sprite · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/rig.gif" alt="rig: a layered cut-out character (head, eyes, mouth, torso, arms) in a built-in vector rig — host, bot or cel — posed by named scalars, with the mouth driven by the signal for talking hosts and characters" loading="lazy">
    <figcaption>
      <h3>rig<span class="tier">contrib</span></h3>
      <p>a layered cut-out character (head, eyes, mouth, torso, arms) in a built-in vector rig — host, bot or cel — posed by named scalars, with the mouth driven by the signal for talking hosts and characters</p>
      <p class="meta">sprite · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/tetris.gif" alt="tetris: a Game Boy-style tetromino playfield: a stacked block terrain and falling pieces that speed up with the beat — pairs with the gameboy-dmg profile; whole pixels in pixel mode" loading="lazy">
    <figcaption>
      <h3>tetris<span class="tier">extended</span></h3>
      <p>a Game Boy-style tetromino playfield: a stacked block terrain and falling pieces that speed up with the beat — pairs with the gameboy-dmg profile; whole pixels in pixel mode</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/mesh3d.gif" alt="mesh3d: a rotating 3D wireframe projected to the 2D canvas: a spectrum terrain (waterfall) or a point-cloud globe (uses map coords when present) — driven by the signal" loading="lazy">
    <figcaption>
      <h3>mesh3d<span class="tier">core</span></h3>
      <p>a rotating 3D wireframe projected to the 2D canvas: a spectrum terrain (waterfall) or a point-cloud globe (uses map coords when present) — driven by the signal</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/plasma.gif" alt="plasma: a flowing demoscene plasma field (grayscale; colorize with a palette such as neon or pico8)" loading="lazy">
    <figcaption>
      <h3>plasma<span class="tier">extended</span></h3>
      <p>a flowing demoscene plasma field (grayscale; colorize with a palette such as neon or pico8)</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/gridhorizon.gif" alt="gridhorizon: a Tron/synthwave perspective grid receding to a horizon with a sun — pairs with the neon palette" loading="lazy">
    <figcaption>
      <h3>gridhorizon<span class="tier">extended</span></h3>
      <p>a Tron/synthwave perspective grid receding to a horizon with a sun — pairs with the neon palette</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/tunnel.gif" alt="tunnel: a rotating demoscene tunnel: concentric rings rushing outward with rotating spokes" loading="lazy">
    <figcaption>
      <h3>tunnel<span class="tier">extended</span></h3>
      <p>a rotating demoscene tunnel: concentric rings rushing outward with rotating spokes</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/graph.gif" alt="graph: a directed network of nodes and edges with packet pulses travelling along the signal" loading="lazy">
    <figcaption>
      <h3>graph<span class="tier">contrib</span></h3>
      <p>a directed network of nodes and edges with packet pulses travelling along the signal</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/spectrum.gif" alt="spectrum: a labeled semantic axis: two pole labels, an optional title, and a marker the signal positions" loading="lazy">
    <figcaption>
      <h3>spectrum<span class="tier">contrib</span></h3>
      <p>a labeled semantic axis: two pole labels, an optional title, and a marker the signal positions</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/diagram-build.gif" alt="diagram-build: a labeled node-and-edge diagram built stepwise on a deterministic frame schedule, from frame coords/labels" loading="lazy">
    <figcaption>
      <h3>diagram-build<span class="tier">contrib</span></h3>
      <p>a labeled node-and-edge diagram built stepwise on a deterministic frame schedule, from frame coords/labels</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/chapter-card.gif" alt="chapter-card: an editorial title card — kicker, rule, title and optional subtitle — with a deterministic fade/hold rhythm" loading="lazy">
    <figcaption>
      <h3>chapter-card<span class="tier">contrib</span></h3>
      <p>an editorial title card — kicker, rule, title and optional subtitle — with a deterministic fade/hold rhythm</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/type-reveal.gif" alt="type-reveal: kinetic text reveal: the layer's own words (or lines) appear one by one on a frame schedule and then hold, with an optional accent emphasis span" loading="lazy">
    <figcaption>
      <h3>type-reveal<span class="tier">contrib</span></h3>
      <p>kinetic text reveal: the layer's own words (or lines) appear one by one on a frame schedule and then hold, with an optional accent emphasis span</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/hud-score.gif" alt="hud-score: arcade HUD read-outs from the frame's labels: shooter = 1UP score, HI-SCORE and CREDIT (labels: score, hi-score, credits); versus = a centre timer and two names (labels: timer, left, right); the emphasised item inverts on loud frames" loading="lazy">
    <figcaption>
      <h3>hud-score<span class="tier">contrib</span></h3>
      <p>arcade HUD read-outs from the frame's labels: shooter = 1UP score, HI-SCORE and CREDIT (labels: score, hi-score, credits); versus = a centre timer and two names (labels: timer, left, right); the emphasised item inverts on loud frames</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/ticker.gif" alt="ticker: a scrolling news ticker: the frame's labels joined by separators, scrolling right to left in one band; the item crossing the centre turns accent when the signal is loud (`led` scrolls dot-matrix text instead)" loading="lazy">
    <figcaption>
      <h3>ticker<span class="tier">contrib</span></h3>
      <p>a scrolling news ticker: the frame's labels joined by separators, scrolling right to left in one band; the item crossing the centre turns accent when the signal is loud (`led` scrolls dot-matrix text instead)</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/quote-card.gif" alt="quote-card: a centered quotation with an attribution line beneath it and an optional thin rule — the quote revealing word by word, the attribution appearing once it completes" loading="lazy">
    <figcaption>
      <h3>quote-card<span class="tier">contrib</span></h3>
      <p>a centered quotation with an attribution line beneath it and an optional thin rule — the quote revealing word by word, the attribution appearing once it completes</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/emitter.gif" alt="emitter: a seeded particle emitter: petals, sparks, dust, snow or embers spawn from an edge or the centre and fall, drift or burst on the signal — a stateless closed form, so any frame renders alone; opaque whole-pixel squares in pixel mode" loading="lazy">
    <figcaption>
      <h3>emitter<span class="tier">contrib</span></h3>
      <p>a seeded particle emitter: petals, sparks, dust, snow or embers spawn from an edge or the centre and fall, drift or burst on the signal — a stateless closed form, so any frame renders alone; opaque whole-pixel squares in pixel mode</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/figure.gif" alt="figure: minimal schematic human silhouettes in a row, cluster or split arrangement — stand, walk, sit, point, fallen or grouped — with a highlightable figure and staggered reveal, for thought-experiment staging" loading="lazy">
    <figcaption>
      <h3>figure<span class="tier">contrib</span></h3>
      <p>minimal schematic human silhouettes in a row, cluster or split arrangement — stand, walk, sit, point, fallen or grouped — with a highlightable figure and staggered reveal, for thought-experiment staging</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/data-bars.gif" alt="data-bars: a labelled bar chart of the caller's numbers: one bar per frame coord (its y is the value, 0..1, already scaled), named by the frame's labels in order; bars grow in on a frame schedule, staggered, then hold; one `highlight` bar in accent, a thin baseline, optional value ticks; without coords the bars show the spectrum" loading="lazy">
    <figcaption>
      <h3>data-bars<span class="tier">contrib</span></h3>
      <p>a labelled bar chart of the caller's numbers: one bar per frame coord (its y is the value, 0..1, already scaled), named by the frame's labels in order; bars grow in on a frame schedule, staggered, then hold; one `highlight` bar in accent, a thin baseline, optional value ticks; without coords the bars show the spectrum</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/hypercube.gif" alt="hypercube: the wireframe of an n-dimensional cube (dims 3-6: 2^n vertices, n·2^(n-1) edges) turning in one axis plane by frame time, projected with perspective one dimension at a time down to 2D; edges along the highest dimension can be drawn in accent to show how the shape is built" loading="lazy">
    <figcaption>
      <h3>hypercube<span class="tier">contrib</span></h3>
      <p>the wireframe of an n-dimensional cube (dims 3-6: 2^n vertices, n·2^(n-1) edges) turning in one axis plane by frame time, projected with perspective one dimension at a time down to 2D; edges along the highest dimension can be drawn in accent to show how the shape is built</p>
      <p class="meta">geometry · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/stat-callout.gif" alt="stat-callout: one big number counting up from 0 to the active label's number (the text around it, such as % or a currency sign, drawn as its unit in accent), with a small caption line from the frame's second label; the shown value steps at most 4 times a second (2 with reducedFlicker) so the large digits never strobe, then holds (`text` shows a label without counting)" loading="lazy">
    <figcaption>
      <h3>stat-callout<span class="tier">contrib</span></h3>
      <p>one big number counting up from 0 to the active label's number (the text around it, such as % or a currency sign, drawn as its unit in accent), with a small caption line from the frame's second label; the shown value steps at most 4 times a second (2 with reducedFlicker) so the large digits never strobe, then holds (`text` shows a label without counting)</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/timeline.gif" alt="timeline: a horizontal timeline: an axis with event ticks named by the frame's labels (event i at coords[i].x along the axis when given, else evenly spaced) and a playhead that advances with frame time; the elapsed part of the axis is thick, and the event the playhead passed last is drawn in accent" loading="lazy">
    <figcaption>
      <h3>timeline<span class="tier">contrib</span></h3>
      <p>a horizontal timeline: an axis with event ticks named by the frame's labels (event i at coords[i].x along the axis when given, else evenly spaced) and a playhead that advances with frame time; the elapsed part of the axis is thick, and the event the playhead passed last is drawn in accent</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/table-reveal.gif" alt="table-reveal: a small table of text: row i is the frame's labels[i] split on `|` into cells, revealed one row at a time on a schedule of frame time and then held; the newest row is the current one, drawn in accent with a marker at its left, and hairlines separate the rows" loading="lazy">
    <figcaption>
      <h3>table-reveal<span class="tier">contrib</span></h3>
      <p>a small table of text: row i is the frame's labels[i] split on `|` into cells, revealed one row at a time on a schedule of frame time and then held; the newest row is the current one, drawn in accent with a marker at its left, and hairlines separate the rows</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/lower-third.gif" alt="lower-third: a broadcast lower-third from the active label `Name | Title`: a name line over a smaller title line, sliding in from its side at frame time 0, holding, then sliding out, once; an accent rule (or a solid accent panel behind the name) marks it (`caption` is a centred subtitle box without this two-tier layout or motion)" loading="lazy">
    <figcaption>
      <h3>lower-third<span class="tier">contrib</span></h3>
      <p>a broadcast lower-third from the active label `Name | Title`: a name line over a smaller title line, sliding in from its side at frame time 0, holding, then sliding out, once; an accent rule (or a solid accent panel behind the name) marks it (`caption` is a centred subtitle box without this two-tier layout or motion)</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/speed-lines.gif" alt="speed-lines: manga speed lines: tapered lines running in from beyond the frame edge toward a focus point, leaving a clear centre (radial), or tapered parallel streaks at an angle with a clear band through the focus (parallel); the signal level sets how many lines show and how far they reach, and their length jitters every frame (held still with reducedFlicker)" loading="lazy">
    <figcaption>
      <h3>speed-lines<span class="tier">contrib</span></h3>
      <p>manga speed lines: tapered lines running in from beyond the frame edge toward a focus point, leaving a clear centre (radial), or tapered parallel streaks at an angle with a clear band through the focus (parallel); the signal level sets how many lines show and how far they reach, and their length jitters every frame (held still with reducedFlicker)</p>
      <p class="meta">motion · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/bullet-list.gif" alt="bullet-list: a slide's bullet points: the layer's `items` split on `|` (or the frame's labels when empty), each with a marker and text wrapped within a set width, fading in one at a time on a frame schedule and then held; the newest item is drawn in accent and earlier ones can dim; lines that would pass the bottom of the frame are not drawn" loading="lazy">
    <figcaption>
      <h3>bullet-list<span class="tier">contrib</span></h3>
      <p>a slide's bullet points: the layer's `items` split on `|` (or the frame's labels when empty), each with a marker and text wrapped within a set width, fading in one at a time on a frame schedule and then held; the newest item is drawn in accent and earlier ones can dim; lines that would pass the bottom of the frame are not drawn</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/code-block.gif" alt="code-block: a block of monospaced code: the layer's `code` split into lines on \n (or the frame's labels, one line each, when empty), revealed one line at a time on a frame schedule or all at once, with an optional line-number gutter and one line or a range marked by an accent bar and tint; lines never wrap: a long line is clipped with … at the block's width, and lines past the frame's bottom are not drawn" loading="lazy">
    <figcaption>
      <h3>code-block<span class="tier">contrib</span></h3>
      <p>a block of monospaced code: the layer's `code` split into lines on \n (or the frame's labels, one line each, when empty), revealed one line at a time on a frame schedule or all at once, with an optional line-number gutter and one line or a range marked by an accent bar and tint; lines never wrap: a long line is clipped with … at the block's width, and lines past the frame's bottom are not drawn</p>
      <p class="meta">text · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/loops/pie.gif" alt="pie: a pie or donut of the caller's shares: slice i's size is frame coord i's y (any non-negative numbers, divided by their total; the spectrum when the frame has no coords), named by labels[i] with its percentage; the slices sweep in clockwise from 12 o'clock over a frame schedule, foreground in alternating tints with background gaps; one `highlight` slice in accent, pulled out from the centre; a zero total draws only a faint outline" loading="lazy">
    <figcaption>
      <h3>pie<span class="tier">contrib</span></h3>
      <p>a pie or donut of the caller's shares: slice i's size is frame coord i's y (any non-negative numbers, divided by their total; the spectrum when the frame has no coords), named by labels[i] with its percentage; the slices sweep in clockwise from 12 o'clock over a frame schedule, foreground in alternating tints with background gaps; one `highlight` slice in accent, pulled out from the centre; a zero total draws only a faint outline</p>
      <p class="meta">structure · <a href="https://github.com/tosin2013/animspec/blob/main/src/primitives/registry.ts">source</a></p>
    </figcaption>
  </figure>
</div>
