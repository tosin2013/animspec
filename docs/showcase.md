---
title: Showcase
---

# Showcase

The [gallery](/gallery) draws every primitive with its default params. This page shows what
the defaults hide: params and spec options added since, each drawn by the committed library
from the spec under its picture (seed 12345). Moving examples loop one second at 30 frames
per second; transparent examples sit on a checkerboard so the alpha is visible.

Rendered with `npm run showcase:generate`

## Added in 0.18.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/pop-print.gif" alt="Pop print" loading="lazy">
    <figcaption>
      <h3>Pop print</h3>
      <p><code>profile: &quot;pop&quot;</code> with two Ben-Day <code>halftone</code> regions on one continuous grid, an offset strip, a <code>burst</code> with speed lines that pulses with the level, and a bold <code>stickman</code> pointing at it. The dots breathe within a tenth of their level; the grid never moves.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;white&quot;,
 &quot;profile&quot;: &quot;pop&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;halftone&quot;,
   &quot;colors&quot;: &quot;red&quot;,
   &quot;level&quot;: 0.4,
   &quot;x1&quot;: 0.5,
   &quot;y1&quot;: 0.75
  },
  {
   &quot;type&quot;: &quot;halftone&quot;,
   &quot;colors&quot;: &quot;blue&quot;,
   &quot;level&quot;: 0.3,
   &quot;x0&quot;: 0.5,
   &quot;y1&quot;: 0.75
  },
  {
   &quot;type&quot;: &quot;halftone&quot;,
   &quot;mode&quot;: &quot;offset&quot;,
   &quot;cell&quot;: 0.04,
   &quot;level&quot;: 0.3,
   &quot;y0&quot;: 0.75
  },
  {
   &quot;type&quot;: &quot;burst&quot;,
   &quot;x&quot;: 0.68,
   &quot;y&quot;: 0.38,
   &quot;size&quot;: 0.5,
   &quot;fill&quot;: &quot;yellow&quot;,
   &quot;lines&quot;: true,
   &quot;drive&quot;: &quot;level&quot;
  },
  {
   &quot;type&quot;: &quot;stickman&quot;,
   &quot;action&quot;: &quot;point&quot;,
   &quot;x&quot;: 0.25,
   &quot;y&quot;: 0.72,
   &quot;scale&quot;: 0.55,
   &quot;targetX&quot;: 0.6,
   &quot;targetY&quot;: 0.35,
   &quot;style&quot;: &quot;bold&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.17.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/slide-table.png" alt="A table under its heading" loading="lazy">
    <figcaption>
      <h3>A table under its heading</h3>
      <p><code>table-reveal</code> placed and sized with <code>x</code>, <code>w</code>, <code>y</code> and <code>h</code> so it sits under a <code>type-reveal</code> heading; the rows are the frame's <code>labels</code>, split on <code>|</code>. The heading is one line (<code>mode: &quot;line&quot;</code>) with <code>fit: &quot;shrink&quot;</code>, so a title too long for <code>maxWidth</code> gets a smaller font instead of running off the slide.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;type-reveal&quot;,
   &quot;text&quot;: &quot;Quarterly revenue by region, second half of the year&quot;,
   &quot;mode&quot;: &quot;line&quot;,
   &quot;framesPerUnit&quot;: 1,
   &quot;fontSize&quot;: 96,
   &quot;y&quot;: 0.14,
   &quot;maxWidth&quot;: 0.84,
   &quot;fit&quot;: &quot;shrink&quot;
  },
  {
   &quot;type&quot;: &quot;table-reveal&quot;,
   &quot;cols&quot;: 3,
   &quot;rows&quot;: 4,
   &quot;interval&quot;: 0.1,
   &quot;drive&quot;: &quot;none&quot;,
   &quot;x&quot;: 0.08,
   &quot;w&quot;: 0.84,
   &quot;y&quot;: 0.6,
   &quot;h&quot;: 0.62
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.16.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/slide-code-pie.gif" alt="Code and a donut on one slide" loading="lazy">
    <figcaption>
      <h3>Code and a donut on one slide</h3>
      <p><code>code-block</code> reveals its <code>code</code> line by line (<code>framesPerLine</code>) and tints lines 2 to 3 (<code>highlight</code>, <code>highlightTo</code>); a <code>pie</code> with a <code>hole</code> sweeps in its shares from the frame's <code>coords</code> and pulls the <code>highlight</code> slice out. <code>caption</code> with <code>labelIndex: 4</code> reads the label after the chart's four, so a caption shares a frame with label-driven data.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;code-block&quot;,
   &quot;code&quot;: &quot;const s = validateAnimSpec(raw);\\nwarn(s.dropped);\\nconst f = signal.at(i);\\ndrawSpec(ctx, dims, f, s.spec);\\nsave(ctx, i);&quot;,
   &quot;framesPerLine&quot;: 6,
   &quot;highlight&quot;: 2,
   &quot;highlightTo&quot;: 3,
   &quot;fontSize&quot;: 44,
   &quot;x&quot;: 0.04,
   &quot;y&quot;: 0.16,
   &quot;w&quot;: 0.56,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;pie&quot;,
   &quot;count&quot;: 4,
   &quot;hole&quot;: 0.5,
   &quot;highlight&quot;: 0,
   &quot;pull&quot;: 0.08,
   &quot;sweepFrames&quot;: 30,
   &quot;x&quot;: 0.78,
   &quot;y&quot;: 0.44,
   &quot;size&quot;: 0.4,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;caption&quot;,
   &quot;labelIndex&quot;: 4,
   &quot;case&quot;: &quot;asis&quot;,
   &quot;box&quot;: &quot;none&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.15.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/slide-bullets.gif" alt="Bullet points that build" loading="lazy">
    <figcaption>
      <h3>Bullet points that build</h3>
      <p><code>bullet-list</code> adds one point every 18 frames (<code>framesPerItem</code>), each fading in; the newest is in the accent colour and <code>past: &quot;dim&quot;</code> fades the earlier ones. <code>marker: &quot;check&quot;</code> draws its ticks as paths, so no font is needed for them.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;bullet-list&quot;,
   &quot;items&quot;: &quot;Same spec, same frames|Signals drive the motion|Validate what a model writes|Every pixel is reproducible&quot;,
   &quot;marker&quot;: &quot;check&quot;,
   &quot;past&quot;: &quot;dim&quot;,
   &quot;startFrame&quot;: 4,
   &quot;framesPerItem&quot;: 18,
   &quot;fontSize&quot;: 80,
   &quot;y&quot;: 0.22,
   &quot;drive&quot;: &quot;none&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.14.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/data-bars.gif" alt="A bar chart of the host's numbers" loading="lazy">
    <figcaption>
      <h3>A bar chart of the host's numbers</h3>
      <p><code>data-bars</code> draws one bar per frame coord (its <code>y</code> is the value, already scaled) named by the frame's <code>labels</code>; the bars grow in one after another (<code>framesPerBar</code>, <code>growFrames</code>), <code>highlight: 5</code> puts June in accent, and <code>values: true</code> adds the value ticks.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;data-bars&quot;,
   &quot;count&quot;: 6,
   &quot;highlight&quot;: 5,
   &quot;values&quot;: true,
   &quot;framesPerBar&quot;: 5,
   &quot;growFrames&quot;: 15,
   &quot;y&quot;: 0.52,
   &quot;h&quot;: 0.72
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/hypercube.gif" alt="A turning hypercube" loading="lazy">
    <figcaption>
      <h3>A turning hypercube</h3>
      <p><code>hypercube</code> with <code>dims: 5</code> turns in the <code>wv</code> plane and is projected with perspective to 2D; edges along the newest dimension are in accent (<code>accentNew</code>). Behind it, <code>speed-lines</code> in <code>radial</code> mode keep a clear centre with <code>inner</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;speed-lines&quot;,
   &quot;inner&quot;: 0.55,
   &quot;count&quot;: 70
  },
  {
   &quot;type&quot;: &quot;hypercube&quot;,
   &quot;dims&quot;: 5,
   &quot;plane&quot;: &quot;wv&quot;,
   &quot;speed&quot;: 1,
   &quot;size&quot;: 0.9,
   &quot;drive&quot;: &quot;none&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.13.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/pixel-sprite.png" alt="A sprite with no image file" loading="lazy">
    <figcaption>
      <h3>A sprite with no image file</h3>
      <p>A placed <code>grid</code> (<code>x</code>, <code>y</code>, <code>width</code>, <code>height</code>, <code>gap: 0</code>, <code>solid</code>) draws a 12 × 12 sprite from its <code>pattern</code>: digits <code>1</code> to <code>5</code> draw the roles named in <code>colors</code>, up to 15 of them, as a 16-bit console would. The <code>rings</code> behind it are placed with <code>x</code>, <code>y</code> and <code>radius</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;white&quot;,
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;roles&quot;: {
  &quot;p1&quot;: &quot;#120a1e&quot;,
  &quot;p2&quot;: &quot;#7fa8d8&quot;,
  &quot;p3&quot;: &quot;#e8eef8&quot;,
  &quot;p4&quot;: &quot;#ffd23f&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rings&quot;,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5,
   &quot;radius&quot;: 0.42,
   &quot;count&quot;: 4,
   &quot;period&quot;: 4
  },
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;gap&quot;: 0,
   &quot;cols&quot;: 12,
   &quot;rows&quot;: 12,
   &quot;colors&quot;: &quot;p1,p2,p3,accent,p4&quot;,
   &quot;pattern&quot;: &quot;....1111..../...122221.../..12222221../..13333331../..13433431../..13333331../..12222221../.1122222211./1.12255221.1/..12222221../..121..121../..11....11..&quot;,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5,
   &quot;width&quot;: 0.32,
   &quot;height&quot;: 0.569
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.12.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/stickman-walk-in.gif" alt="stickman: walk in, bow, spin" loading="lazy">
    <figcaption>
      <h3>stickman: walk in, bow, spin</h3>
      <p>A <code>sequence</code> of three clips. The figure walks in from off-frame: <code>x</code> now ranges from -0.5 to 1.5, and a <code>bind</code> maps the host's level (rising over the first 1.5 seconds) to <code>x</code> from -0.2 to 0.5. Then a <code>bow</code> (lean, hold, rise) and a <code>spin</code>, drawn in accent.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;sequence&quot;: [
  {
   &quot;from&quot;: 0,
   &quot;to&quot;: 45,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;walk&quot;,
     &quot;facing&quot;: &quot;right&quot;,
     &quot;scale&quot;: 0.6,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;bind&quot;: {
      &quot;x&quot;: {
       &quot;from&quot;: &quot;amplitude&quot;,
       &quot;out&quot;: [
        -0.2,
        0.5
       ]
      }
     }
    }
   ]
  },
  {
   &quot;from&quot;: 45,
   &quot;to&quot;: 66,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;bow&quot;,
     &quot;x&quot;: 0.5,
     &quot;scale&quot;: 0.6,
     &quot;style&quot;: &quot;bold&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 66,
   &quot;to&quot;: 90,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;spin&quot;,
     &quot;x&quot;: 0.5,
     &quot;scale&quot;: 0.6,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;colour&quot;: &quot;accent&quot;
    }
   ]
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.11.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/stickman-presenter.gif" alt="stickman: the presenter" loading="lazy">
    <figcaption>
      <h3>stickman: the presenter</h3>
      <p>animspec's default avatar points at a <code>line-chart</code>'s newest point (<code>action: &quot;point&quot;</code> with <code>targetX</code>/<code>targetY</code>) and speaks the frame's label in a bubble (<code>speech: true</code>). The chart and the speech both come from the host's frame data.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;line-chart&quot;,
   &quot;points&quot;: 8,
   &quot;fill&quot;: true
  },
  {
   &quot;type&quot;: &quot;stickman&quot;,
   &quot;action&quot;: &quot;point&quot;,
   &quot;x&quot;: 0.08,
   &quot;scale&quot;: 0.5,
   &quot;targetX&quot;: 0.9,
   &quot;targetY&quot;: 0.22,
   &quot;speech&quot;: true,
   &quot;colour&quot;: &quot;accent&quot;,
   &quot;style&quot;: &quot;joints&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/stickman-fight.gif" alt="stickman: a choreographed fight" loading="lazy">
    <figcaption>
      <h3>stickman: a choreographed fight</h3>
      <p>Two <code>stickman</code> layers and a <code>sequence</code> of clips: they square up, one punches as the other is hit, a kick sends the second into a <code>fall</code>, then a dance over the <code>ko</code>. Interaction is choreography: each beat is a clip, and no figure reads another.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;sequence&quot;: [
  {
   &quot;from&quot;: 0,
   &quot;to&quot;: 24,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;walk&quot;,
     &quot;x&quot;: 0.38,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;right&quot;,
     &quot;style&quot;: &quot;bold&quot;
    },
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;walk&quot;,
     &quot;x&quot;: 0.62,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;left&quot;,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;colour&quot;: &quot;accent&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 24,
   &quot;to&quot;: 44,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;punch&quot;,
     &quot;x&quot;: 0.415,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;right&quot;,
     &quot;style&quot;: &quot;bold&quot;
    },
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;hit&quot;,
     &quot;x&quot;: 0.585,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;left&quot;,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;colour&quot;: &quot;accent&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 44,
   &quot;to&quot;: 64,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;kick&quot;,
     &quot;x&quot;: 0.415,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;right&quot;,
     &quot;style&quot;: &quot;bold&quot;
    },
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;fall&quot;,
     &quot;x&quot;: 0.585,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;left&quot;,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;colour&quot;: &quot;accent&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 64,
   &quot;to&quot;: 90,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;dance&quot;,
     &quot;x&quot;: 0.38,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;right&quot;,
     &quot;style&quot;: &quot;bold&quot;
    },
    {
     &quot;type&quot;: &quot;stickman&quot;,
     &quot;action&quot;: &quot;ko&quot;,
     &quot;x&quot;: 0.62,
     &quot;scale&quot;: 0.55,
     &quot;facing&quot;: &quot;left&quot;,
     &quot;style&quot;: &quot;bold&quot;,
     &quot;colour&quot;: &quot;accent&quot;
    }
   ]
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/stickman-dance.gif" alt="stickman: a crowd on the beat" loading="lazy">
    <figcaption>
      <h3>stickman: a crowd on the beat</h3>
      <p>One layer, nine figures: <code>count: 9</code> with <code>arrangement: &quot;cluster&quot;</code> dances out of step (each figure's phase and size come from the seed) and hops on loud frames (<code>drive: &quot;beat&quot;</code>); <code>highlight: 5</code> picks the one in red.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;dots&quot;,
   &quot;count&quot;: 90
  },
  {
   &quot;type&quot;: &quot;stickman&quot;,
   &quot;action&quot;: &quot;dance&quot;,
   &quot;count&quot;: 9,
   &quot;arrangement&quot;: &quot;cluster&quot;,
   &quot;highlight&quot;: 5,
   &quot;scale&quot;: 0.36,
   &quot;y&quot;: 0.9,
   &quot;drive&quot;: &quot;beat&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.10.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/game-boy-dmg.gif" alt="Game Boy DMG profile" loading="lazy">
    <figcaption>
      <h3>Game Boy DMG profile</h3>
      <p>160 × 144 with <code>profile: &quot;gameboy-dmg&quot;</code> and <code>pixelMode</code>: the background, ink, accent, <code>fg2</code> and the hero's parts all come from the four DMG greens, so every pixel of every frame is one of them. No <code>roles</code> are written by hand.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;white&quot;,
 &quot;profile&quot;: &quot;gameboy-dmg&quot;,
 &quot;pixelMode&quot;: true,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;checker&quot;,
   &quot;pattern&quot;: &quot;b&quot;,
   &quot;size&quot;: 16
  },
  {
   &quot;type&quot;: &quot;tetris&quot;,
   &quot;cols&quot;: 8
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 1.2,
   &quot;scale&quot;: 2,
   &quot;y&quot;: 0.95,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/genesis.gif" alt="Genesis profile" loading="lazy">
    <figcaption>
      <h3>Genesis profile</h3>
      <p>320 × 224 with <code>profile: &quot;genesis&quot;</code>: four image planes scroll at their own speeds, the hero walks in front, and a <code>dither</code> band with <code>matrix: &quot;2&quot;</code> mixes two sea tones in a checkerboard. Every colour, including the art's, is snapped to the 512-colour 9-bit grid.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;profile&quot;: &quot;genesis&quot;,
 &quot;pixelMode&quot;: true,
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;,
  &quot;sea-dark&quot;: &quot;#1830a0&quot;,
  &quot;sea-light&quot;: &quot;#3878e0&quot;
 },
 &quot;assets&quot;: {
  &quot;sky&quot;: {
   &quot;sha256&quot;: &quot;48c82ff3921e8fe7a9f4e9a73d197a95784ef73fb9d4f0d5d6e5231c9f599404&quot;,
   &quot;width&quot;: 320,
   &quot;height&quot;: 180
  },
  &quot;mountains&quot;: {
   &quot;sha256&quot;: &quot;fdad037c5bea251875d3ea4632643028adce2647ccda534e0c11cc46206655b4&quot;,
   &quot;width&quot;: 320,
   &quot;height&quot;: 180
  },
  &quot;trees&quot;: {
   &quot;sha256&quot;: &quot;096f17fbeac2b3bd01762cbdc203282894dbc7474400ba7212518ea6a7f213d6&quot;,
   &quot;width&quot;: 160,
   &quot;height&quot;: 180
  },
  &quot;ground&quot;: {
   &quot;sha256&quot;: &quot;139d9d18324ee765983b674ebec862c6d85556482dff003a3cf11c5a3dca1b54&quot;,
   &quot;width&quot;: 64,
   &quot;height&quot;: 180
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;sky&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;mountains&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.05,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;trees&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.2,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;ground&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.5,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;sea-dark,sea-light&quot;,
   &quot;y0&quot;: 0.8,
   &quot;matrix&quot;: &quot;2&quot;,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;static&quot;,
   &quot;scale&quot;: 3,
   &quot;x&quot;: 0.35,
   &quot;y&quot;: 0.62,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/arcade-attract.gif" alt="Arcade attract mode (horizontal)" loading="lazy">
    <figcaption>
      <h3>Arcade attract mode (horizontal)</h3>
      <p>A MAME-era horizontal attract screen at 256 × 224 with <code>pixelMode</code>: a <code>dots</code> starfield over a <code>gridhorizon</code> floor, the player <code>sprite</code>, and <code>hud-score</code> reading 1UP, HI-SCORE and CREDIT from the frame's <code>labels</code>; 1UP flashes on the beat, and <code>INSERT COIN</code> waits. The CRT look is a finish added after animspec (Motion Studio).</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;pixelMode&quot;: true,
 &quot;accent&quot;: &quot;#f0c020&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;dots&quot;,
   &quot;count&quot;: 90
  },
  {
   &quot;type&quot;: &quot;gridhorizon&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;bot&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 1.4,
   &quot;scale&quot;: 3,
   &quot;y&quot;: 0.7,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;type-reveal&quot;,
   &quot;text&quot;: &quot;INSERT COIN&quot;,
   &quot;framesPerUnit&quot;: 1,
   &quot;fontSize&quot;: 14,
   &quot;y&quot;: 0.86
  },
  {
   &quot;type&quot;: &quot;hud-score&quot;,
   &quot;size&quot;: 0.055
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.9.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/news-ticker.gif" alt="News ticker" loading="lazy">
    <figcaption>
      <h3>News ticker</h3>
      <p><code>ticker</code> scrolls the frame's <code>labels</code> as a news band, joined by separators; the headline crossing the centre turns accent on loud frames. The bars above follow the same signal.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#e02020&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;bars&quot;,
   &quot;heightFrac&quot;: 0.6
  },
  {
   &quot;type&quot;: &quot;ticker&quot;,
   &quot;speed&quot;: 3
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/cps2-versus.gif" alt="Versus stage (CPS II profile)" loading="lazy">
    <figcaption>
      <h3>Versus stage (CPS II profile)</h3>
      <p>384 × 224 with <code>pixelMode</code>: two <code>fighter</code> sprites, the second a player-two palette swap (<code>variant: &quot;alt&quot;</code>) facing left. A <code>sequence</code> of clips stages the exchange: guard, a <code>pose: &quot;punch&quot;</code> against a <code>pose: &quot;hit&quot;</code>, then guard again. <code>versus-bars</code> reads each side's health and damage tail from the frame's <code>coords</code> (the tail drains after the hit); <code>hud-score</code> draws the timer and names from its <code>labels</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;pixelMode&quot;: true,
 &quot;accent&quot;: &quot;#e02020&quot;,
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#c03030&quot;,
  &quot;cloak&quot;: &quot;#203870&quot;,
  &quot;cloak-shade&quot;: &quot;#152650&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#202020&quot;,
  &quot;hair-light&quot;: &quot;#484848&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#101010&quot;,
  &quot;s0&quot;: &quot;#101040&quot;,
  &quot;s1&quot;: &quot;#a04050&quot;,
  &quot;d0&quot;: &quot;#6a4a28&quot;,
  &quot;cloak-alt&quot;: &quot;#a03018&quot;,
  &quot;cloak-shade-alt&quot;: &quot;#702010&quot;,
  &quot;gold-alt&quot;: &quot;#f0f0f0&quot;
 },
 &quot;sequence&quot;: [
  {
   &quot;from&quot;: 0,
   &quot;to&quot;: 10,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;s0,s1&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 0.78,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;d0&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0.78,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 1,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.36,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;pose&quot;: &quot;auto&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.64,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;faceLeft&quot;: true,
     &quot;variant&quot;: &quot;alt&quot;,
     &quot;pose&quot;: &quot;auto&quot;
    },
    {
     &quot;type&quot;: &quot;versus-bars&quot;
    },
    {
     &quot;type&quot;: &quot;hud-score&quot;,
     &quot;layout&quot;: &quot;versus&quot;,
     &quot;drive&quot;: &quot;none&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 10,
   &quot;to&quot;: 16,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;s0,s1&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 0.78,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;d0&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0.78,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 1,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.36,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;pose&quot;: &quot;punch&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.64,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;faceLeft&quot;: true,
     &quot;variant&quot;: &quot;alt&quot;,
     &quot;pose&quot;: &quot;hit&quot;
    },
    {
     &quot;type&quot;: &quot;versus-bars&quot;
    },
    {
     &quot;type&quot;: &quot;hud-score&quot;,
     &quot;layout&quot;: &quot;versus&quot;,
     &quot;drive&quot;: &quot;none&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 16,
   &quot;to&quot;: 30,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;s0,s1&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 0.78,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;d0&quot;,
     &quot;x0&quot;: 0,
     &quot;y0&quot;: 0.78,
     &quot;x1&quot;: 1,
     &quot;y1&quot;: 1,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.36,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;pose&quot;: &quot;auto&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;fighter&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;x&quot;: 0.64,
     &quot;y&quot;: 0.56,
     &quot;reactive&quot;: false,
     &quot;faceLeft&quot;: true,
     &quot;variant&quot;: &quot;alt&quot;,
     &quot;pose&quot;: &quot;auto&quot;
    },
    {
     &quot;type&quot;: &quot;versus-bars&quot;
    },
    {
     &quot;type&quot;: &quot;hud-score&quot;,
     &quot;layout&quot;: &quot;versus&quot;,
     &quot;drive&quot;: &quot;none&quot;
    }
   ]
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/tate-shooter.gif" alt="Vertical shooter (tate profile)" loading="lazy">
    <figcaption>
      <h3>Vertical shooter (tate profile)</h3>
      <p>224 × 288 portrait with <code>pixelMode</code>: the player's <code>ship</code> (a built-in sprite character, its engine flame flickering) weaves under a drifting formation of <code>alien</code> sprites over a <code>dots</code> starfield, and <code>hud-score</code> shows 1UP, HI-SCORE and CREDIT from the frame's <code>labels</code>; the score rises as the host's data changes.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;pixelMode&quot;: true,
 &quot;roles&quot;: {
  &quot;outline&quot;: &quot;#101018&quot;,
  &quot;cloak&quot;: &quot;#c8d0e0&quot;,
  &quot;cloak-shade&quot;: &quot;#6878a0&quot;,
  &quot;hair-light&quot;: &quot;#40c8f0&quot;,
  &quot;tunic&quot;: &quot;#d02020&quot;,
  &quot;gold&quot;: &quot;#f8c020&quot;,
  &quot;boots&quot;: &quot;#f03030&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;dots&quot;,
   &quot;count&quot;: 120
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;icon&quot;: &quot;alien&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 0.6,
   &quot;scale&quot;: 2,
   &quot;x&quot;: 0.395,
   &quot;y&quot;: 0.24,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;icon&quot;: &quot;alien&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 0.6,
   &quot;scale&quot;: 2,
   &quot;x&quot;: 0.465,
   &quot;y&quot;: 0.32,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;icon&quot;: &quot;alien&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 0.6,
   &quot;scale&quot;: 2,
   &quot;x&quot;: 0.535,
   &quot;y&quot;: 0.24,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;icon&quot;: &quot;alien&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 0.6,
   &quot;scale&quot;: 2,
   &quot;x&quot;: 0.605,
   &quot;y&quot;: 0.32,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;ship&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 1.2,
   &quot;scale&quot;: 2,
   &quot;y&quot;: 0.86,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;hud-score&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/print-exact.png" alt="Print-exact bars and rings" loading="lazy">
    <figcaption>
      <h3>Print-exact bars and rings</h3>
      <p><code>pixelMode: true</code> puts every bar edge and ring outline on whole pixels, so each pixel is exactly a palette colour; <code>tone2: &quot;alternate&quot;</code> draws every other bar and ring in <code>roles.fg2</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#c8963e&quot;,
 &quot;pixelMode&quot;: true,
 &quot;roles&quot;: {
  &quot;fg2&quot;: &quot;#d8c8a0&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;bars&quot;,
   &quot;tone2&quot;: &quot;alternate&quot;,
   &quot;heightFrac&quot;: 0.5
  },
  {
   &quot;type&quot;: &quot;rings&quot;,
   &quot;tone2&quot;: &quot;alternate&quot;,
   &quot;count&quot;: 6,
   &quot;thickness&quot;: 6
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.8.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/shot-list.gif" alt="Shot list" loading="lazy">
    <figcaption>
      <h3>Shot list</h3>
      <p>A <code>sequence</code> of four clips in one spec: a title, a dithered night scene (wipe in), the hero (iris in) and an end card (fade in). Each clip animates from its own first frame; any frame renders alone.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;,
  &quot;s0&quot;: &quot;#000014&quot;,
  &quot;s1&quot;: &quot;#281444&quot;,
  &quot;s2&quot;: &quot;#6c3468&quot;,
  &quot;d0&quot;: &quot;#a06438&quot;,
  &quot;d1&quot;: &quot;#d8a868&quot;
 },
 &quot;sequence&quot;: [
  {
   &quot;from&quot;: 0,
   &quot;to&quot;: 8,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;text&quot;
    }
   ]
  },
  {
   &quot;from&quot;: 8,
   &quot;to&quot;: 16,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;s0,s1,s2&quot;,
     &quot;y1&quot;: 0.7,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;d0,d1&quot;,
     &quot;y0&quot;: 0.7,
     &quot;drive&quot;: &quot;none&quot;
    }
   ],
   &quot;transition&quot;: {
    &quot;type&quot;: &quot;wipe&quot;,
    &quot;frames&quot;: 4,
    &quot;direction&quot;: &quot;left&quot;
   }
  },
  {
   &quot;from&quot;: 16,
   &quot;to&quot;: 24,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;d1,d0,s2&quot;,
     &quot;y1&quot;: 0.7,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;dither&quot;,
     &quot;colors&quot;: &quot;s1,s0&quot;,
     &quot;y0&quot;: 0.7,
     &quot;drive&quot;: &quot;none&quot;
    },
    {
     &quot;type&quot;: &quot;sprite&quot;,
     &quot;character&quot;: &quot;hero&quot;,
     &quot;motion&quot;: &quot;static&quot;,
     &quot;scale&quot;: 4,
     &quot;y&quot;: 0.6,
     &quot;reactive&quot;: false
    }
   ],
   &quot;transition&quot;: {
    &quot;type&quot;: &quot;iris&quot;,
    &quot;frames&quot;: 4
   }
  },
  {
   &quot;from&quot;: 24,
   &quot;to&quot;: 30,
   &quot;layers&quot;: [
    {
     &quot;type&quot;: &quot;caption&quot;,
     &quot;box&quot;: &quot;outline&quot;,
     &quot;position&quot;: &quot;center&quot;
    }
   ],
   &quot;transition&quot;: {
    &quot;type&quot;: &quot;fade&quot;,
    &quot;frames&quot;: 4
   }
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/sheet-walk.gif" alt="Sprite sheet walk" loading="lazy">
    <figcaption>
      <h3>Sprite sheet walk</h3>
      <p>An 8-frame walk-cycle sheet played by <code>image</code> with <code>sheetCols: 8</code> and <code>fps: 8</code>: the frame is a closed form of time, so any frame renders alone. The ground scrolls beneath.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;roles&quot;: {
  &quot;soil&quot;: &quot;#6a4a2a&quot;,
  &quot;grass&quot;: &quot;#3a8a2a&quot;
 },
 &quot;assets&quot;: {
  &quot;walk&quot;: {
   &quot;sha256&quot;: &quot;9c29d0267a97a9b0fde7e4437e6249643f98e64cdf77fec0d63bcd551b3ee0d5&quot;,
   &quot;width&quot;: 256,
   &quot;height&quot;: 40
  },
  &quot;ground&quot;: {
   &quot;sha256&quot;: &quot;139d9d18324ee765983b674ebec862c6d85556482dff003a3cf11c5a3dca1b54&quot;,
   &quot;width&quot;: 64,
   &quot;height&quot;: 180
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;grass,soil&quot;,
   &quot;y0&quot;: 0.78,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;ground&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.2,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;walk&quot;,
   &quot;sheetCols&quot;: 8,
   &quot;fps&quot;: 8,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;scale&quot;: 3,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.86,
   &quot;anchor&quot;: &quot;bottom&quot;,
   &quot;drive&quot;: &quot;none&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/parallax-forest.gif" alt="Parallax forest" loading="lazy">
    <figcaption>
      <h3>Parallax forest</h3>
      <p>Four declared image assets (<code>assets</code>, pinned by sha256) wrap and scroll at four speeds with <code>wrap</code> and <code>scrollX</code>; the hero walks in front. The art keeps its own colours in creative mode.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;
 },
 &quot;assets&quot;: {
  &quot;sky&quot;: {
   &quot;sha256&quot;: &quot;48c82ff3921e8fe7a9f4e9a73d197a95784ef73fb9d4f0d5d6e5231c9f599404&quot;,
   &quot;width&quot;: 320,
   &quot;height&quot;: 180
  },
  &quot;mountains&quot;: {
   &quot;sha256&quot;: &quot;fdad037c5bea251875d3ea4632643028adce2647ccda534e0c11cc46206655b4&quot;,
   &quot;width&quot;: 320,
   &quot;height&quot;: 180
  },
  &quot;trees&quot;: {
   &quot;sha256&quot;: &quot;096f17fbeac2b3bd01762cbdc203282894dbc7474400ba7212518ea6a7f213d6&quot;,
   &quot;width&quot;: 160,
   &quot;height&quot;: 180
  },
  &quot;ground&quot;: {
   &quot;sha256&quot;: &quot;139d9d18324ee765983b674ebec862c6d85556482dff003a3cf11c5a3dca1b54&quot;,
   &quot;width&quot;: 64,
   &quot;height&quot;: 180
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;sky&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;mountains&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.05,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;trees&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.2,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;image&quot;,
   &quot;asset&quot;: &quot;ground&quot;,
   &quot;fit&quot;: &quot;none&quot;,
   &quot;x&quot;: 0,
   &quot;y&quot;: 0,
   &quot;anchor&quot;: &quot;top-left&quot;,
   &quot;wrap&quot;: &quot;x&quot;,
   &quot;scrollX&quot;: 0.5,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;static&quot;,
   &quot;scale&quot;: 3,
   &quot;x&quot;: 0.35,
   &quot;y&quot;: 0.62,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.7.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/dos-adventure.gif" alt="DOS adventure" loading="lazy">
    <figcaption>
      <h3>DOS adventure</h3>
      <p>Ordered Bayer <code>dither</code> bands for the sky, sand, props and the UI bar; the hero walks; the verb and parser line sit in the bar with <code>caption.margin</code>. <code>pixelAspect: 1.2</code> records the Mode 13h pixel shape.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;pixelAspect&quot;: 1.2,
 &quot;accent&quot;: &quot;#0000a8&quot;,
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;,
  &quot;s0&quot;: &quot;#000014&quot;,
  &quot;s1&quot;: &quot;#281444&quot;,
  &quot;s2&quot;: &quot;#6c3468&quot;,
  &quot;d0&quot;: &quot;#a06438&quot;,
  &quot;d1&quot;: &quot;#d8a868&quot;,
  &quot;glow&quot;: &quot;#38fc38&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;s0,s1,s2&quot;,
   &quot;x0&quot;: 0,
   &quot;y0&quot;: 0,
   &quot;x1&quot;: 1,
   &quot;y1&quot;: 0.556,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;d0,d1&quot;,
   &quot;x0&quot;: 0,
   &quot;y0&quot;: 0.556,
   &quot;x1&quot;: 1,
   &quot;y1&quot;: 0.7,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;accent&quot;,
   &quot;x0&quot;: 0,
   &quot;y0&quot;: 0.7,
   &quot;x1&quot;: 1,
   &quot;y1&quot;: 1,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;outline&quot;,
   &quot;x0&quot;: 0.694,
   &quot;y0&quot;: 0.244,
   &quot;x1&quot;: 0.763,
   &quot;y1&quot;: 0.611,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;cloak-shade&quot;,
   &quot;x0&quot;: 0.694,
   &quot;y0&quot;: 0.244,
   &quot;x1&quot;: 0.713,
   &quot;y1&quot;: 0.611,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;cloak&quot;,
   &quot;x0&quot;: 0.1875,
   &quot;y0&quot;: 0.511,
   &quot;x1&quot;: 0.269,
   &quot;y1&quot;: 0.644,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;bg&quot;,
   &quot;x0&quot;: 0.197,
   &quot;y0&quot;: 0.528,
   &quot;x1&quot;: 0.259,
   &quot;y1&quot;: 0.6,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;glow&quot;,
   &quot;x0&quot;: 0.203,
   &quot;y0&quot;: 0.544,
   &quot;x1&quot;: 0.231,
   &quot;y1&quot;: 0.55,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;dither&quot;,
   &quot;colors&quot;: &quot;glow&quot;,
   &quot;x0&quot;: 0.203,
   &quot;y0&quot;: 0.561,
   &quot;x1&quot;: 0.244,
   &quot;y1&quot;: 0.567,
   &quot;drive&quot;: &quot;none&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 3.141592653589793,
   &quot;scale&quot;: 3,
   &quot;y&quot;: 0.66,
   &quot;reactive&quot;: false
  },
  {
   &quot;type&quot;: &quot;caption&quot;,
   &quot;box&quot;: &quot;none&quot;,
   &quot;margin&quot;: 0,
   &quot;maxLines&quot;: 2
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/game-boy.gif" alt="Game Boy level" loading="lazy">
    <figcaption>
      <h3>Game Boy level</h3>
      <p>The four DMG greens from palette roles alone: the sky is a <code>b</code>-filled checker in <code>roles.fg2</code>, the bricks are accent cells, and the hero's parts take the darker greens.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;white&quot;,
 &quot;accent&quot;: &quot;#306230&quot;,
 &quot;roles&quot;: {
  &quot;fg2&quot;: &quot;#9bbc0c&quot;,
  &quot;outline&quot;: &quot;#0f380f&quot;,
  &quot;hair&quot;: &quot;#306230&quot;,
  &quot;hair-light&quot;: &quot;#8bac0f&quot;,
  &quot;skin&quot;: &quot;#8bac0f&quot;,
  &quot;eyes&quot;: &quot;#0f380f&quot;,
  &quot;gold&quot;: &quot;#8bac0f&quot;,
  &quot;cloak&quot;: &quot;#306230&quot;,
  &quot;cloak-shade&quot;: &quot;#0f380f&quot;,
  &quot;tunic&quot;: &quot;#306230&quot;,
  &quot;boots&quot;: &quot;#0f380f&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;checker&quot;,
   &quot;pattern&quot;: &quot;b&quot;,
   &quot;size&quot;: 40
  },
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;pattern&quot;: &quot;................/................/................/................/................/.........aaa..../................/................/aaaaaaaaaaaaaaaa/aaaaaaaaaaaaaaaa&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 3.141592653589793,
   &quot;scale&quot;: 5,
   &quot;y&quot;: 0.8,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/snes.gif" alt="SNES level" loading="lazy">
    <figcaption>
      <h3>SNES level</h3>
      <p>The same level in 16-bit colour: a sky-blue <code>roles.fg2</code>, brick accent cells, white clouds from <code>#</code> cells, and the hero in full <code>roles</code> colour.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;black&quot;,
 &quot;accent&quot;: &quot;#c84c0c&quot;,
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;,
  &quot;fg2&quot;: &quot;#5c94fc&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;checker&quot;,
   &quot;pattern&quot;: &quot;b&quot;,
   &quot;size&quot;: 40
  },
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;pattern&quot;: &quot;................/..##........##../.####......####./................/................/.........aaa..../................/................/aaaaaaaaaaaaaaaa/aaaaaaaaaaaaaaaa&quot;
  },
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;bounce&quot;,
   &quot;speed&quot;: 3.141592653589793,
   &quot;scale&quot;: 5,
   &quot;y&quot;: 0.8,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/two-tone-quilt.png" alt="Two-tone quilt" loading="lazy">
    <figcaption>
      <h3>Two-tone quilt</h3>
      <p><code>b</code> cells take the second tone, <code>roles.fg2</code>, next to <code>#</code> and the accent; in monochrome they draw mid grey.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#c8963e&quot;,
 &quot;roles&quot;: {
  &quot;fg2&quot;: &quot;#d8c8a0&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;pattern&quot;: &quot;##.a.##/#b...b#/..###../#b...b#/##.a.##&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/hero-roles.gif" alt="hero: palette roles" loading="lazy">
    <figcaption>
      <h3>hero: palette roles</h3>
      <p>The v2 <code>hero</code> walking, each part in the colour the spec's <code>roles</code> map gives it (creative mode).</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;scale&quot;: 6,
   &quot;speed&quot;: 1.4,
   &quot;reactive&quot;: false
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/hero-mono.png" alt="hero: monochrome" loading="lazy">
    <figcaption>
      <h3>hero: monochrome</h3>
      <p>Without creative mode the same character falls back to the legacy greys and reads in pure black and white.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;roles&quot;: {
  &quot;boots&quot;: &quot;#5a3418&quot;,
  &quot;cloak&quot;: &quot;#2d4a8c&quot;,
  &quot;cloak-shade&quot;: &quot;#1a2c55&quot;,
  &quot;eyes&quot;: &quot;#1e6b3a&quot;,
  &quot;gold&quot;: &quot;#e0b030&quot;,
  &quot;hair&quot;: &quot;#8a4a20&quot;,
  &quot;hair-light&quot;: &quot;#d08850&quot;,
  &quot;outline&quot;: &quot;#201010&quot;,
  &quot;skin&quot;: &quot;#f0c8a0&quot;,
  &quot;tunic&quot;: &quot;#a02828&quot;
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;sprite&quot;,
   &quot;character&quot;: &quot;hero&quot;,
   &quot;motion&quot;: &quot;static&quot;,
   &quot;scale&quot;: 6,
   &quot;y&quot;: 0.55
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.6.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/quilt-pattern.png" alt="Quilt pattern" loading="lazy">
    <figcaption>
      <h3>Quilt pattern</h3>
      <p><code>pattern</code> draws exactly the authored cells: <code>.</code> empty, <code>#</code> foreground, <code>a</code> accent. With <code>solid</code>, every pixel is one of the three.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#c8963e&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;pattern&quot;: &quot;##.a.##/#.....#/..###../#.....#/##.a.##&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/break-it-once.png" alt="Break it once" loading="lazy">
    <figcaption>
      <h3>Break it once</h3>
      <p><code>breaks: &quot;3,2 r15&quot;</code> turns one block about its centre; every other cell stays put.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#c8963e&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true,
   &quot;pattern&quot;: &quot;##.a.##/#.....#/..###../#.....#/##.a.##&quot;,
   &quot;breaks&quot;: &quot;3,2 r15&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/checker-pattern.gif" alt="Patterned checker" loading="lazy">
    <figcaption>
      <h3>Patterned checker</h3>
      <p>A checker <code>pattern</code> tiles from the top-left; <code>~</code> squares still flip with the signal.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;accent&quot;: &quot;#c8963e&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;checker&quot;,
   &quot;size&quot;: 30,
   &quot;pattern&quot;: &quot;#.~/.a./~.#&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.5.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/camera-shake.gif" alt="Camera shake" loading="lazy">
    <figcaption>
      <h3>Camera shake</h3>
      <p>A seeded tremble on a static camera: <code>shake: { amp: 0.03, freq: 4 }</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;camera&quot;: {
  &quot;move&quot;: &quot;static&quot;,
  &quot;from&quot;: {
   &quot;frame&quot;: 0,
   &quot;zoom&quot;: 1,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5
  },
  &quot;shake&quot;: {
   &quot;amp&quot;: 0.03,
   &quot;freq&quot;: 4
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;
  },
  {
   &quot;type&quot;: &quot;wave&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/camera-shake-parallax.gif" alt="Shake under parallax" loading="lazy">
    <figcaption>
      <h3>Shake under parallax</h3>
      <p>Each layer shakes by its depth: the horizon at depth 0 stays still, the figures at depth 1 shake fully.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;camera&quot;: {
  &quot;move&quot;: &quot;parallax&quot;,
  &quot;from&quot;: {
   &quot;frame&quot;: 0,
   &quot;zoom&quot;: 1,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5
  },
  &quot;to&quot;: {
   &quot;frame&quot;: 29,
   &quot;zoom&quot;: 1,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5
  },
  &quot;shake&quot;: {
   &quot;amp&quot;: 0.04,
   &quot;freq&quot;: 3
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;gridhorizon&quot;,
   &quot;depth&quot;: 0
  },
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 3,
   &quot;depth&quot;: 1
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/camera-pan-wide.gif" alt="Wide pan" loading="lazy">
    <figcaption>
      <h3>Wide pan</h3>
      <p>A pan from <code>x: 0.5</code> to <code>x: 1.5</code>, past the old 0..1 range, over parallax layers.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;camera&quot;: {
  &quot;move&quot;: &quot;parallax&quot;,
  &quot;from&quot;: {
   &quot;frame&quot;: 0,
   &quot;zoom&quot;: 1,
   &quot;x&quot;: 0.5,
   &quot;y&quot;: 0.5
  },
  &quot;to&quot;: {
   &quot;frame&quot;: 29,
   &quot;zoom&quot;: 1,
   &quot;x&quot;: 1.5,
   &quot;y&quot;: 0.5
  }
 },
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;gridhorizon&quot;,
   &quot;depth&quot;: 0.3
  },
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 3,
   &quot;depth&quot;: 1
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card transparent">
    <img src="/showcase/transparent-light.png" alt="Transparent, light ink" loading="lazy">
    <figcaption>
      <h3>Transparent, light ink</h3>
      <p><code>background: &quot;transparent&quot;</code>: the black lifted out to alpha, shown over a checkerboard.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;transparent&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;
  },
  {
   &quot;type&quot;: &quot;wave&quot;
  },
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 3
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card transparent">
    <img src="/showcase/transparent-dark.png" alt="Transparent, dark ink" loading="lazy">
    <figcaption>
      <h3>Transparent, dark ink</h3>
      <p><code>ink: &quot;dark&quot;</code>: drawn as on white with the white lifted out, for print over light paper.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;transparent&quot;,
 &quot;ink&quot;: &quot;dark&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;
  },
  {
   &quot;type&quot;: &quot;wave&quot;
  },
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 3
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card transparent">
    <img src="/showcase/transparent-accent.png" alt="Transparent with an accent" loading="lazy">
    <figcaption>
      <h3>Transparent with an accent</h3>
      <p>An accent colour in creative mode on a transparent background.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;background&quot;: &quot;transparent&quot;,
 &quot;accent&quot;: &quot;#ff2d2d&quot;,
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rings&quot;
  },
  {
   &quot;type&quot;: &quot;wave&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>

## Added in 0.4.0

<div class="cards">
  <figure class="card">
    <img src="/showcase/grid-solid.png" alt="grid: solid" loading="lazy">
    <figcaption>
      <h3>grid: solid</h3>
      <p><code>solid: true</code> lights cells at full opacity on whole pixels, so every pixel is exactly bg, fg or accent.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;grid&quot;,
   &quot;solid&quot;: true
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/thickness.png" alt="Line thickness" loading="lazy">
    <figcaption>
      <h3>Line thickness</h3>
      <p><code>thickness</code> in pixels: <code>rings</code> at 8 and <code>wave</code> at 20.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rings&quot;,
   &quot;thickness&quot;: 8
  },
  {
   &quot;type&quot;: &quot;wave&quot;,
   &quot;thickness&quot;: 20
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/figure-stances.png" alt="figure: wave and cheer" loading="lazy">
    <figcaption>
      <h3>figure: wave and cheer</h3>
      <p>The <code>wave</code> stance in a row, and <code>cheer</code> in an outlined cluster placed with <code>x</code>, <code>y</code> and <code>scale</code>.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 2,
   &quot;stance&quot;: &quot;wave&quot;,
   &quot;x&quot;: 0.3,
   &quot;y&quot;: 0.55,
   &quot;scale&quot;: 0.45
  },
  {
   &quot;type&quot;: &quot;figure&quot;,
   &quot;count&quot;: 3,
   &quot;stance&quot;: &quot;cheer&quot;,
   &quot;arrangement&quot;: &quot;cluster&quot;,
   &quot;style&quot;: &quot;outline&quot;,
   &quot;x&quot;: 0.75,
   &quot;y&quot;: 0.6,
   &quot;scale&quot;: 0.4
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/rig-wave.png" alt="rig: wave" loading="lazy">
    <figcaption>
      <h3>rig: wave</h3>
      <p>The host rig's <code>wave</code> pose.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rig&quot;,
   &quot;pose&quot;: &quot;wave&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/rig-present.png" alt="rig: present" loading="lazy">
    <figcaption>
      <h3>rig: present</h3>
      <p>The host rig's <code>present</code> pose.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rig&quot;,
   &quot;pose&quot;: &quot;present&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
  <figure class="card">
    <img src="/showcase/rig-reach.png" alt="rig: reach" loading="lazy">
    <figcaption>
      <h3>rig: reach</h3>
      <p>The bot rig's <code>reach</code> pose.</p>
      <details><summary>Spec</summary><pre v-pre>{
 &quot;layers&quot;: [
  {
   &quot;type&quot;: &quot;rig&quot;,
   &quot;rig&quot;: &quot;bot&quot;,
   &quot;pose&quot;: &quot;reach&quot;
  }
 ]
}</pre></details>
    </figcaption>
  </figure>
</div>
