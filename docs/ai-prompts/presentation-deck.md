# Live presentation builder (chat)

## Scenario

A website where someone builds a presentation by chatting. They type "a five-slide talk on our Q3
results, with the revenue table and a chart", and slides appear beside the chat as the model writes
them: a title, points that build one at a time, a code sample, a table, a chart. "Make slide 3 a
pie chart" changes only slide 3, and the preview updates in a second or two. When it looks right,
one click exports the whole deck as an MP4 and a PDF of stills.

The model never writes animspec specs. It edits a small **deck JSON** (slide kinds and their text and
numbers) through a tool call; the server validates it, maps each slide to animspec layers, renders,
and streams the result to the page. animspec draws; the model call, the chat and the storage are the
host's.

![bullet points that build](/showcase/slide-bullets.gif)

## Example prompt

```text
Build a "chat to slides" web app with animspec: server.js (Node 22+, ESM) and
index.html.

1. The deck: one JSON document per session, { title, theme: { accent },
   slides: [...] }, each slide { id, kind, seconds, ... } with kinds:
   - "title": { text }
   - "bullets": { title, items: [string] }        (at most 8 items)
   - "code": { title, code, highlight: [from, to] } (at most 24 lines)
   - "table": { title, rows: [[cell]] }           (at most 8 rows, 6 columns)
   - "bars": { title, names: [string], values: [number], highlight }
   - "pie": { title, names: [string], values: [number], highlight }
   Write a JSON schema for it and reject anything outside it.

2. The chat (server side, the caller's model): each user message goes to an
   LLM with the current deck JSON and one tool, edit_deck({ ops }), where ops
   are add_slide, update_slide (by id), remove_slide, move_slide and
   set_title. Apply the ops, validate the deck against the schema, and send
   the model's reply text plus the list of changed slide ids to the page.
   Never let the model's text reach animspec except through the deck fields.

3. Slide to animspec (server.js): import { createCanvas } from
   "@napi-rs/canvas" and { drawSpec, validateAnimSpec } from "animspec".
   For each slide build a spec { background: "black", accent, layers } with a
   type-reveal heading (mode "line", fit "shrink", y 0.14) and:
   - bullets → bullet-list (items joined with "|", marker "check", past "dim",
     framesPerItem chosen so every item lands before the slide ends)
   - code    → code-block (lines joined with the two characters \n,
     highlight / highlightTo from the slide)
   - table   → table-reveal (x 0.08, w 0.84, y 0.6, h 0.6); frame labels =
     the rows, cells joined with " | "
   - bars    → data-bars; frame coords[i].y = value / max, labels = names
   - pie     → pie with hole 0.5; coords[i].y = share, labels = names
   Validate every spec with validateAnimSpec and show result.dropped in the
   chat as a warning on that slide.

4. Rendering, fast: render a changed slide only, never the whole deck.
   - Preview: its last frame as a PNG (the finished slide) at 960x540, sent
     at once, then a 30 fps WebM or MP4 clip of the slide (ffmpeg, raw RGBA on
     stdin) when it finishes. Cache both by a hash of the slide JSON + seed,
     so an unchanged slide is never rendered again.
   - Render in a worker thread so the chat stays responsive; cancel a slide's
     render if a newer edit to it arrives.
   - Any frame renders on its own, so slides can render in parallel workers.

5. index.html: chat on the left; on the right a filmstrip of slide stills
   (click one to play its clip), each with its warnings. Push updates over a
   WebSocket or server-sent events. Buttons: "Export MP4" (concatenate the
   cached clips, render missing ones first, 1920x1080) and "Export PDF" (the
   stills, one per page).

6. Save the deck JSON with the session. The same deck JSON and seed always
   export the same video, so the JSON is the project file.

Hard rules:
- animspec runs in Node.js 22+ only (never import it in the browser).
- Always validate model/spectator input with validateAnimSpec before drawing,
  and surface result.dropped to the user.
- Deterministic: the same spec + signal + seed must give identical frames.
  Seed all randomness from the seed; never use Math.random or Date.
- Draw with the palette only (palette.bg / palette.fg / palette.accent).
- The host owns: canvas creation, audio → SignalFrame, file writing, playback.
```

Primitives used, all in the vocabulary ([VOCABULARY.md](../VOCABULARY.md)): `type-reveal`, `bullet-list`,
`code-block`, `table-reveal`, `data-bars` and `pie`, plus `caption` with `labelIndex` when a caption shares
a frame with a chart's labels. The [showcase](/showcase) has a slide of each kind, with its spec.

Narration is an optional extension: give each slide a `notes` field, voice it with a speech service on the
host, set the slide's `seconds` from the audio's length, pass the audio's loudness as `amplitude`, and mux
it into the export.

## What it yields

- `server.js`: the chat endpoint, the deck model and its schema, the slide-to-spec mapping, the render
  workers and the cache.
- `index.html`: the chat, the live filmstrip and the export buttons.
- Per session: `deck.json`, cached slide clips and stills, and the exported `deck.mp4` and `deck.pdf`.

## What to check

- The model only edits the deck JSON through the tool; nothing it writes goes into a spec unvalidated, and
  an invalid edit is refused in the chat rather than drawn.
- Editing one slide re-renders that slide only (check the cache hits), and the chat stays responsive
  during a render.
- Every bullet has appeared before its slide ends: `startFrame + framesPerItem × items` fits in the slide.
- Long titles shrink instead of running off the slide; long table cells end in an ellipsis.
- Code with a real line break was joined with the two characters `\n` (the validator turns real line
  breaks into spaces).
- Exporting the same `deck.json` twice gives byte-identical video frames.
- animspec is imported only in `server.js` and its workers, never in `index.html`.
