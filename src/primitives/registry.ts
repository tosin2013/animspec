import { createCanvas, type Canvas, type CanvasRenderingContext2D } from "@napi-rs/canvas";
import { mulberry32, mixSeed } from "../rng.js";
import { FONTS } from "../fonts/index.js";
import { getIconBitmap } from "./icons.js";
import { CHARACTERS, SHADE, type Character } from "./sprites.js";
import { STICK_ACTIONS, drawStickBubble, drawStickLines, drawStickPixels, stickFigureBones, stickPlace, type StickParams } from "./stickman.js";
import type { SignalFrame } from "../types.js";
import type { AssetImage } from "../assets.js";

/**
 * Primitive registry (ADR 0018) — the SINGLE source of truth for the AnimSpec
 * vocabulary. Each primitive declares its params + a draw function. The LLM
 * prompt, the JSON schema, the validator, and the interpreter dispatch are all
 * GENERATED from this file, so adding a primitive is one entry (no hand-sync).
 */

export interface Dimensions {
  width: number;
  height: number;
}
export interface Palette {
  bg: string;
  fg: string;
  accent: string;
  /** Named palette roles (spec 020); present only in creative mode. */
  roles?: Readonly<Record<string, string>>;
  /** Spec 028: the palette profile that produced this palette, if any. */
  profile?: ProfileName;
}

/** The palette roles every spec has (spec 020); a `roles` map may not redefine them. */
export const BUILTIN_ROLES = ["bg", "fg", "accent"] as const;
/** A named role: lowercase letters, digits and `-`, starting with a letter, at most 16 long. */
export const ROLE_NAME = /^[a-z][a-z0-9-]{0,15}$/;
const MAX_ROLES = 16;
const HEX_COLOUR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Read a spec's `roles` map (spec 020). Pure and shared: the validator reports
 * `problems`, the interpreter ignores them, so a raw spec renders exactly like
 * its validated form. Keys are read in sorted order, so key order cannot
 * matter; the first 16 valid entries are kept.
 */
export function sanitizeRoles(raw: unknown): { roles: Record<string, string>; problems: string[] } {
  const roles: Record<string, string> = {};
  const problems: string[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { roles, problems: ["roles dropped (not an object)"] };
  const obj = raw as Record<string, unknown>;
  let kept = 0;
  for (const name of Object.keys(obj).sort()) {
    const value = obj[name];
    if (!ROLE_NAME.test(name)) problems.push(`roles: ${name} dropped (invalid name)`);
    else if ((BUILTIN_ROLES as readonly string[]).includes(name)) problems.push(`roles: ${name} dropped (shadows a built-in role)`);
    else if (typeof value !== "string" || !HEX_COLOUR.test(value)) problems.push(`roles: ${name} dropped (not a valid hex color)`);
    else if (kept >= MAX_ROLES) problems.push(`roles: ${name} dropped (more than ${MAX_ROLES} roles)`);
    else { roles[name] = value; kept++; }
  }
  return { roles, problems };
}

/** The second tone (spec 019): a role read by `b` pattern cells on grid and checker. */
export const FG2_ROLE = "fg2";
/** The second tone's monochrome value: an even bg–fg mix, the same on black and white (spec 019). */
export const FG2_MONO = "#808080";
/** Named roles read by primitives rather than characters. */
export const PRIMITIVE_ROLES: readonly string[] = [FG2_ROLE];
/** The second tone's colour: `roles.fg2` in creative mode, else the mid grey. */
export const secondTone = (p: Palette): string => p.roles?.[FG2_ROLE] ?? FG2_MONO;
export interface DrawContext {
  reducedFlicker: boolean;
  seed: number;
  text?: string;
  font: string;
  /** Spec 022: creative mode, for image colour. */
  creative?: boolean;
  /** Spec 022: host-supplied decoded bitmaps, keyed by asset id. */
  assets?: Readonly<Record<string, AssetImage>>;
  /**
   * Spec 024: a per-layer seed, `mixSeed(seed, layerIndex)`, so repeated layers
   * of one primitive don't share randomness. Core primitives read `seed`.
   */
  layerSeed?: number;
  /**
   * Spec 026: the spec asked for pixel mode. Primitives that honour it draw on
   * whole pixels in palette colours only; the rest ignore it.
   */
  pixel?: boolean;
  /** Spec 028: the palette profile in effect (creative mode only); `image` reads it for genesis snapping. */
  profile?: ProfileName;
}
type Layer = Record<string, unknown>;

export type ParamSpec =
  | { type: "number"; min: number; max: number; default: number; desc?: string }
  | { type: "boolean"; default: boolean; desc?: string }
  | { type: "enum"; values: readonly string[]; default: string; desc?: string }
  // `example`: a valid sample value the gates probe instead of icon names (spec 018).
  | { type: "string"; default: string; maxLen: number; desc?: string; example?: string };

export type Category = "structure" | "signal-line" | "signal-bars" | "geometry" | "motion" | "text" | "sprite";

export const TIERS = ["core", "extended", "contrib", "legacy", "external"] as const;
export type Tier = (typeof TIERS)[number];

export interface PrimitiveDef {
  type: string;
  category: Category;
  description: string;
  tier: Tier;
  /** The replacement's type; required when `tier` is `legacy`, absent otherwise. */
  replacedBy?: string;
  params: Record<string, ParamSpec>;
  draw: (ctx: CanvasRenderingContext2D, d: Dimensions, f: SignalFrame, l: Layer, p: Palette, x: DrawContext) => void;
}

// ---- helpers -------------------------------------------------------------
const num = (l: Layer, k: string, d: number) => (typeof l[k] === "number" && Number.isFinite(l[k] as number) ? (l[k] as number) : d);
const bool = (l: Layer, k: string) => !!l[k];
const str = (l: Layer, k: string, d: string) => (typeof l[k] === "string" ? (l[k] as string) : d);

// ---- designed grid patterns (spec 018) --------------------------------------

/** Largest pattern, in cells per side. */
// ---- dither helpers (spec 021) ---------------------------------------------

/** Standard recursive Bayer threshold matrices (values 0..N²-1). */
export const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
export const BAYER8 = [
  [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
];
/** Spec 028: the 2 × 2 Bayer matrix; its half level is a checkerboard. */
export const BAYER2 = [[0, 2], [3, 1]];
/** Most stops a dither band takes. */
export const DITHER_MAX_STOPS = 6;

/** A palette colour (`black`, `white`, `#rgb` or `#rrggbb`) as RGB. */
export function rgbOfColour(c: string): [number, number, number] {
  if (c === "black") return [0, 0, 0];
  if (c === "white") return [255, 255, 255];
  const h = c.replace("#", "");
  const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const hexOf = (c: readonly number[]): string => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

// ---- palette profiles (spec 028) -------------------------------------------

/** The named palette profiles a spec may select; honoured only in creative mode. */
export const PROFILE_NAMES = ["gameboy-dmg", "genesis", "pop"] as const;
export type ProfileName = (typeof PROFILE_NAMES)[number];
/** The four Game Boy (DMG) greens, darkest to lightest. */
export const DMG_TONES = ["#0f380f", "#306230", "#8bac0f", "#9bbc0c"] as const;
/** gameboy-dmg: light on a white background, inverted on black. */
export function gameboyTones(light: boolean): { bg: string; fg: string; accent: string; fg2: string } {
  const [darkest, dark, lighter, lightest] = DMG_TONES;
  return light ? { bg: lightest, fg: darkest, accent: dark, fg2: lighter } : { bg: darkest, fg: lightest, accent: lighter, fg2: dark };
}
/** gameboy-dmg: which tone each part of the `hero` character takes. */
export const GAMEBOY_HERO_ROLES: Readonly<Record<string, "fg" | "accent" | "fg2">> = {
  outline: "fg", eyes: "fg", boots: "fg", "cloak-shade": "fg",
  hair: "accent", cloak: "accent", tunic: "accent",
  "hair-light": "fg2", skin: "fg2", gold: "fg2",
};
/** genesis: one channel to the nearest of the eight 9-bit levels, round(k·255/7). */
export const snap9 = (v: number): number => Math.round((Math.round((v * 7) / 255) * 255) / 7);
/** genesis: a colour on the 512-colour grid. */
export const snapColour9 = (c: string): string => hexOf(rgbOfColour(c).map(snap9));

/**
 * pop (spec 033): flat process inks on paper, close to four-colour comic print.
 * Light on a white background (paper bg, ink fg), inverted on black; the accent
 * and named colours are the same in both.
 */
export const POP = { paper: "#fff8e7", ink: "#111111", red: "#e4202a", blue: "#1f5fd1", yellow: "#ffd400", cyan: "#00a0e0", magenta: "#e0157a" } as const;
/** pop: the named roles it supplies (the spec's own roles win). */
export const POP_ROLES: Readonly<Record<string, string>> = { [FG2_ROLE]: POP.blue, yellow: POP.yellow, red: POP.red, blue: POP.blue, cyan: POP.cyan, magenta: POP.magenta };

/**
 * The palette under a profile (spec 028), resolved once per frame in creative
 * mode. gameboy-dmg: bg, fg, accent, fg2 and the hero's roles from the DMG
 * greens (light on a white background, inverted on black); a transparent
 * background keeps its black and white for the lift. genesis: bg and fg as
 * they are (both on the grid), the accent and roles snapped to it. The spec's
 * own accent and roles win.
 */
export function profilePalette(name: ProfileName, bg: string, fg: string, transparent: boolean, accent: string | undefined, roles: Readonly<Record<string, string>>): Palette {
  if (name === "gameboy-dmg") {
    const t = gameboyTones(bg === "white");
    const tone = { fg: t.fg, accent: t.accent, fg2: t.fg2 };
    const heroRoles = Object.fromEntries(Object.entries(GAMEBOY_HERO_ROLES).map(([k, v]) => [k, tone[v]]));
    return { bg: transparent ? bg : t.bg, fg: transparent ? fg : t.fg, accent: accent ?? t.accent, roles: { [FG2_ROLE]: t.fg2, ...heroRoles, ...roles }, profile: name };
  }
  if (name === "pop") {
    const light = bg === "white";
    return { bg: transparent ? bg : light ? POP.paper : POP.ink, fg: transparent ? fg : light ? POP.ink : POP.paper, accent: accent ?? POP.red, roles: { ...POP_ROLES, ...roles }, profile: name };
  }
  // The second tone's mid grey is off the grid, so genesis carries a snapped one.
  const snapped = Object.fromEntries(Object.entries({ [FG2_ROLE]: FG2_MONO, ...roles }).map(([k, v]) => [k, snapColour9(v)]));
  return { bg, fg, accent: snapColour9(accent ?? fg), roles: snapped, profile: name };
}

/**
 * A fixed grey from a primitive (spec 028): the literal for a black or a white
 * background, exactly as before; under a profile, the background–foreground mix
 * at `t`, snapped to the nearest palette colour (bg, fg, accent, then roles by
 * name, as `paletteMapped` breaks ties), so a profile's solid draws stay on its
 * colours.
 */
export function shade(p: Palette, onBlack: string, onWhite: string, t: number): string {
  if (p.bg === "black" || p.bg === "white") return grey(p, p.bg === "black" ? onBlack : onWhite);
  return hexOf(nearestPaletteRgb(p, mixRgb(rgbOfColour(p.bg), rgbOfColour(p.fg), t)));
}
/** A fixed grey on a black or white background: as written, or on the 9-bit grid under genesis. */
export const grey = (p: Palette, literal: string): string => (p.profile === "genesis" ? snapColour9(literal) : literal);
/**
 * A fixed shade drawn by luminance (the legacy sprite greys): as written on a
 * black or white background (snapped under genesis), else the palette colour
 * whose luminance is nearest, as the DMG quantizer maps greys to its greens.
 */
export function lumShade(p: Palette, literal: string): string {
  if (p.bg === "black" || p.bg === "white") return grey(p, literal);
  const lum = (c: readonly number[]) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const target = lum(rgbOfColour(literal));
  let best = p.bg, bestD = Infinity;
  for (const col of [p.bg, p.fg, p.accent, ...Object.keys(p.roles ?? {}).sort().map((k) => p.roles![k])]) {
    const dd = Math.abs(lum(rgbOfColour(col)) - target);
    if (dd < bestD) { bestD = dd; best = col; }
  }
  return best;
}
const mixRgb = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** The palette colour nearest to `c` (squared RGB distance; ties to bg, fg, accent, roles by name). */
export function nearestPaletteRgb(p: Palette, c: readonly number[]): [number, number, number] {
  let best: [number, number, number] = rgbOfColour(p.bg), bestD = Infinity;
  for (const col of [p.bg, p.fg, p.accent, ...Object.keys(p.roles ?? {}).sort().map((k) => p.roles![k])]) {
    const q = rgbOfColour(col), d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2;
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

/**
 * Read a dither `colors` string (spec 021): comma-separated role names, the
 * first six used. Pure: draw and the validator read it the same way.
 */
export function parseDitherColors(s: string): { names: string[]; problems: string[] } {
  return parseRoleList(s, DITHER_MAX_STOPS);
}

/** Most colours a grid's `colors` names: one per pattern digit 1-9 and A-F (spec 032). */
export const GRID_MAX_COLORS = 15;

/** Comma-separated role names, at most `max`; problems are reported, never thrown. */
export function parseRoleList(s: string, max: number): { names: string[]; problems: string[] } {
  const problems: string[] = [];
  let names = s.split(",").map((x) => x.trim()).filter((x) => x !== "");
  if (names.length === 0) problems.push("colors: empty; nothing drawn");
  if (names.length > max) { problems.push(`colors: only the first ${max} are used`); names = names.slice(0, max); }
  for (const n of names) {
    if (!(BUILTIN_ROLES as readonly string[]).includes(n) && !ROLE_NAME.test(n)) problems.push(`colors: "${n}" is not a role name; drawn as its grey`);
  }
  return { names, problems };
}

// ---- image helpers (spec 022) ---------------------------------------------

/** Most tiles a wrapping image layer draws. */
export const IMAGE_MAX_TILES = 64;

/**
 * Palette-mapped copies of image source rects, memoised by asset and by the
 * palette candidates and rect. A pure function of its key, so the cache can
 * never change a frame; it only spares re-mapping every frame.
 */
const PALETTE_MAPS = new WeakMap<object, Map<string, unknown>>();

/**
 * Spec 026: whole-pixel ring outlines. Each ring has a whole-pixel radius; a
 * pixel is in a ring when its centre lies within half the thickness of that
 * radius. Spans are computed per row and written as exact palette RGBA into
 * one off-screen bitmap (later rings over earlier ones), drawn with a single
 * unsmoothed `drawImage` at a whole-pixel position, so the camera transform
 * still applies and no pixel blends.
 */
export function drawRingRaster(ctx: CanvasRenderingContext2D, cx: number, cy: number, rings: ReadonlyArray<{ r: number; colour: string }>, thickness: number): void {
  const h = thickness / 2;
  const outer = Math.ceil(Math.max(0, ...rings.map((g) => Math.round(g.r))) + h) + 1;
  const size = outer * 2;
  if (size <= 0) return;
  const off = createCanvas(size, size);
  const octx = off.getContext("2d");
  const img = octx.createImageData(size, size);
  const px = img.data;
  for (const g of rings) {
    const R = Math.round(g.r), lo = Math.max(0, R - h), hi = R + h;
    if (hi <= 0) continue;
    const [cr, cg, cb] = rgbOfColour(g.colour);
    const lo2 = lo * lo, hi2 = hi * hi;
    for (let row = 0; row < size; row++) {
      const dy = row + 0.5 - outer, dy2 = dy * dy;
      if (dy2 > hi2) continue;
      // Columns whose centre distance lies in [lo, hi]: |dx| in [sqrt(lo² − dy²), sqrt(hi² − dy²)].
      const dxHi = Math.sqrt(hi2 - dy2), dxLo = dy2 < lo2 ? Math.sqrt(lo2 - dy2) : 0;
      for (const sgn of [-1, 1]) {
        const a = sgn < 0 ? outer - dxHi : outer + dxLo, b = sgn < 0 ? outer - dxLo : outer + dxHi;
        const c0 = Math.max(0, Math.ceil(a - 0.5)), c1 = Math.min(size - 1, Math.floor(b - 0.5));
        for (let col = c0; col <= c1; col++) {
          const i = (row * size + col) * 4;
          px[i] = cr; px[i + 1] = cg; px[i + 2] = cb; px[i + 3] = 255;
        }
      }
    }
  }
  octx.putImageData(img, 0, 0);
  const smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  (ctx as unknown as { drawImage: (img: unknown, x: number, y: number) => void }).drawImage(off, cx - outer, cy - outer);
  ctx.imageSmoothingEnabled = smoothing;
}

/**
 * The source rect of an asset scaled to `dw` × `dh` (with or without
 * smoothing) and then every pixel mapped to the nearest palette colour (bg,
 * fg, accent, then the roles by name; that order breaks ties), alpha kept.
 * Mapping after scaling keeps every pixel an exact palette colour, so a
 * smoothed edge never blends two palette colours. Returns an off-screen
 * canvas of `dw` × `dh`.
 */
export function paletteMapped(asset: AssetImage, sx: number, sy: number, sw: number, sh: number, dw: number, dh: number, smooth: boolean, p: Palette): unknown {
  const candidates: Array<[number, number, number]> = [];
  const seen = new Set<string>();
  for (const c of [p.bg, p.fg, p.accent, ...Object.keys(p.roles ?? {}).sort().map((k) => p.roles![k])]) {
    const rgb = rgbOfColour(c), key = rgb.join(",");
    if (!seen.has(key)) { seen.add(key); candidates.push(rgb); }
  }
  const key = `${candidates.map((c) => c.join(",")).join("|")}@${sx},${sy},${sw},${sh}>${dw},${dh},${smooth ? 1 : 0}`;
  let byKey = PALETTE_MAPS.get(asset as object);
  if (!byKey) { byKey = new Map(); PALETTE_MAPS.set(asset as object, byKey); }
  const hit = byKey.get(key);
  if (hit) return hit;
  const off = createCanvas(dw, dh);
  const octx = off.getContext("2d");
  octx.imageSmoothingEnabled = smooth;
  (octx as unknown as { drawImage: (img: unknown, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => void }).drawImage(asset, sx, sy, sw, sh, 0, 0, dw, dh);
  const img = octx.getImageData(0, 0, dw, dh);
  const px = img.data;
  for (let i = 0; i < px.length; i += 4) {
    let best = 0, bestD = Infinity;
    for (let c = 0; c < candidates.length; c++) {
      const q = candidates[c], dr = px[i] - q[0], dg = px[i + 1] - q[1], db = px[i + 2] - q[2];
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestD) { bestD = dist; best = c; }
    }
    const q = candidates[best];
    px[i] = q[0]; px[i + 1] = q[1]; px[i + 2] = q[2];
  }
  octx.putImageData(img, 0, 0);
  byKey.set(key, off);
  return off;
}

/**
 * Spec 028 (genesis): the source rect of an asset scaled to `dw` × `dh`, every
 * pixel's channels snapped to the 9-bit grid and its alpha to 0 or 255. Cached like
 * `paletteMapped`; the cache never changes a frame.
 */
export function gridSnapped(asset: AssetImage, sx: number, sy: number, sw: number, sh: number, dw: number, dh: number, smooth: boolean): unknown {
  const key = `grid9@${sx},${sy},${sw},${sh}>${dw},${dh},${smooth ? 1 : 0}`;
  let byKey = PALETTE_MAPS.get(asset as object);
  if (!byKey) { byKey = new Map(); PALETTE_MAPS.set(asset as object, byKey); }
  const hit = byKey.get(key);
  if (hit) return hit;
  const off = createCanvas(dw, dh);
  const octx = off.getContext("2d");
  octx.imageSmoothingEnabled = smooth;
  (octx as unknown as { drawImage: (img: unknown, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => void }).drawImage(asset, sx, sy, sw, sh, 0, 0, dw, dh);
  const img = octx.getImageData(0, 0, dw, dh);
  const px = img.data;
  // Channels to the grid, and transparency to on or off (the hardware has no partial alpha),
  // so overlapping planes never blend off the grid.
  for (let i = 0; i < px.length; i += 4) { px[i] = snap9(px[i]); px[i + 1] = snap9(px[i + 1]); px[i + 2] = snap9(px[i + 2]); px[i + 3] = px[i + 3] >= 128 ? 255 : 0; }
  octx.putImageData(img, 0, 0);
  byKey.set(key, off);
  return off;
}

export const PATTERN_MAX = 64;
/** Most breaks applied to one layer. */
export const BREAKS_MAX = 16;

/**
 * Read a `pattern` string: rows split by `/`, one letter per cell (`.` off,
 * `#` fg, `a` accent, `b` second tone (spec 019), `~` spectrum). Spaces are
 * ignored. With `palette` (a grid that sets `colors`, spec 032) the digits 1-9
 * and A-F are cells too. Unknown letters read as `.`, short rows are padded with `.`, and
 * anything past 64 x 64 is cut; each is reported in `problems`. Pure: `draw`
 * and the validator read the same string the same way.
 */
export function parsePattern(s: string, palette = false): { cols: number; rows: number; cells: string[]; problems: string[] } {
  const problems: string[] = [];
  const text = s.replace(/\s+/g, "");
  if (text === "") return { cols: 0, rows: 0, cells: [], problems };
  let raw = text.split("/");
  let cut = raw.length > PATTERN_MAX;
  raw = raw.slice(0, PATTERN_MAX);
  const unknown = new Set<string>();
  const rowsIn = raw.map((r) => {
    if (r.length > PATTERN_MAX) cut = true;
    let out = "";
    for (const ch of r.slice(0, PATTERN_MAX)) {
      if (ch === "." || ch === "#" || ch === "a" || ch === "b" || ch === "~" || (palette && /[1-9A-F]/.test(ch))) out += ch;
      else { unknown.add(ch); out += "."; }
    }
    return out;
  });
  const cols = Math.max(...rowsIn.map((r) => r.length));
  if (cols === 0) return { cols: 0, rows: 0, cells: [], problems };
  const padded = rowsIn.some((r) => r.length < cols);
  const cells = rowsIn.map((r) => r.padEnd(cols, "."));
  if (cut) problems.push(`pattern: cut to ${PATTERN_MAX} × ${PATTERN_MAX}`);
  for (const ch of unknown) problems.push(`pattern: unknown letter "${ch}" read as off`);
  if (padded) problems.push(`pattern: rows padded to ${cols} columns`);
  return { cols, rows: cells.length, cells, problems };
}

export interface CellBreak { r: number; dx: number; dy: number }

/**
 * Read a `breaks` string: entries split by `;`, each `col,row` then one or more
 * of `r<degrees>`, `dx<cells>`, `dy<cells>`. A cell named more than once adds
 * its values; sums clamp to -45..45 degrees and -1..1 cells. At most 16 entries
 * are kept. With `cols`/`rows` given, cells outside the grid are ignored and
 * reported; pass null when the grid size is not known (checker in the
 * validator). Keyed by cell, so entry order cannot change the result.
 */
export function parseBreaks(s: string, cols: number | null, rows: number | null): { cells: Map<string, CellBreak>; problems: string[] } {
  const problems: string[] = [];
  const cells = new Map<string, CellBreak>();
  const entries = s.split(";").map((e) => e.trim()).filter((e) => e !== "");
  let kept = 0, excess = 0;
  for (const e of entries) {
    const m = /^(\d+)\s*,\s*(\d+)((?:\s+(?:r|dx|dy)-?\d+(?:\.\d+)?)+)$/.exec(e);
    if (!m) { problems.push(`breaks: entry "${e}" dropped (malformed)`); continue; }
    if (kept >= BREAKS_MAX) { excess++; continue; }
    kept++;
    const c = Number(m[1]), r = Number(m[2]);
    if ((cols !== null && c >= cols) || (rows !== null && r >= rows)) { problems.push(`breaks: cell ${c},${r} is outside the grid; ignored`); continue; }
    const b = cells.get(`${c},${r}`) ?? { r: 0, dx: 0, dy: 0 };
    for (const op of m[3].trim().split(/\s+/)) {
      const k = op.startsWith("dx") ? "dx" : op.startsWith("dy") ? "dy" : "r";
      b[k] += Number(op.slice(k.length));
    }
    cells.set(`${c},${r}`, b);
  }
  if (excess > 0) problems.push(`breaks: ${excess} entries dropped (at most ${BREAKS_MAX})`);
  for (const b of cells.values()) {
    b.r = Math.min(45, Math.max(-45, b.r));
    b.dx = Math.min(1, Math.max(-1, b.dx));
    b.dy = Math.min(1, Math.max(-1, b.dy));
  }
  return { cells, problems };
}
const TAU = Math.PI * 2;

/**
 * Deterministic fade/hold alpha for a title card, a pure function of the frame
 * index. `fadeFrames === 0` → always visible. `holdFrames === 0` → fade in then
 * hold forever. Otherwise fade in, hold, fade out, repeat (a self-contained
 * loop). Uses the cycle `fadeFrames + holdFrames + fadeFrames`.
 */
function fadeAlpha(index: number, fadeFrames: number, holdFrames: number): number {
  if (fadeFrames <= 0) return 1;
  if (holdFrames <= 0) return Math.min(1, index / fadeFrames);
  const total = fadeFrames + holdFrames + fadeFrames;
  const p = ((index % total) + total) % total;
  if (p < fadeFrames) return p / fadeFrames;
  if (p < fadeFrames + holdFrames) return 1;
  return Math.max(0, (total - 1 - p) / fadeFrames);
}

/**
 * Fill a w x h rectangle centred on (cx, cy), turned by `rad`, with whole
 * pixels only: each pixel row gets one span covering the pixels whose centres
 * fall inside the rectangle, so no edge blends (grid `solid`, spec 018).
 */
function fillRotatedRectSolid(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, rad: number): void {
  if (rad === 0) { ctx.fillRect(cx - w / 2, cy - h / 2, w, h); return; }
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const ext = (Math.abs(w * sin) + Math.abs(h * cos)) / 2;
  for (let y = Math.floor(cy - ext); y <= Math.ceil(cy + ext); y++) {
    const v = y + 0.5 - cy;
    // |u cos + v sin| <= w/2 (cos > 0 within +-45 degrees) and |v cos - u sin| <= h/2.
    let lo = (-w / 2 - v * sin) / cos, hi = (w / 2 - v * sin) / cos;
    if (sin !== 0) {
      const a = (v * cos - h / 2) / sin, b = (v * cos + h / 2) / sin;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    } else if (Math.abs(v) > h / 2) continue;
    const xs = Math.ceil(cx + lo - 0.5), xe = Math.floor(cx + hi - 0.5) + 1;
    if (xe > xs) ctx.fillRect(xs, y, xe - xs, 1);
  }
}

// ---- the registry --------------------------------------------------------
/**
 * The current vocabulary version: a whole number. First value: 1, the vocabulary
 * as it stands when this feature ships. It rises by one when a primitive is
 * added; a param or allowed value is added, removed or changed; or a primitive
 * changes tier or replacement (see
 * specs/003-vocab-version-tiers/contracts/vocabulary-version.md).
 */
export const VOCABULARY_VERSION: number = 33;

// ---- print art (spec 033) -----------------------------------------------------

/** Most screens a halftone `colors` names (offset stacks up to four). */
export const HALFTONE_MAX_COLORS = 4;
/** Offset screen angles, relative to `angle`: 15°, 75°, 0° and 45° at the default 45°. */
export const OFFSET_ANGLES = [-30, 30, -45, 0] as const;

/**
 * One palette role by name (spec 033): bg, fg, accent, fg2 (the second tone),
 * a spec or profile role; `none` is null. A name no palette supplies draws in
 * the foreground, so a pop colour outside creative mode reads as ink.
 */
export function inkOf(p: Palette, name: string): string | null {
  const n = name.trim();
  if (n === "none" || n === "") return null;
  if (n === "bg" || n === "fg" || n === "accent") return p[n];
  return p.roles?.[n] ?? (n === FG2_ROLE ? secondTone(p) : p.fg);
}

/** Area of a circle of radius r centred in a square of side s, clipped to it. */
function dotArea(r: number, s: number): number {
  const a = s / 2;
  if (r <= a) return Math.PI * r * r;
  if (r >= a * Math.SQRT2) return s * s;
  return Math.PI * r * r - 4 * (r * r * Math.acos(a / r) - a * Math.sqrt(r * r - a * a));
}
/** The dot radius that covers `c` (0..1) of a cell of side s (bisection; dots merge past π/4). */
export function dotRadius(c: number, s: number): number {
  if (c <= 0) return 0;
  if (c >= 1) return s * Math.SQRT1_2;
  let lo = 0, hi = s * Math.SQRT1_2;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (dotArea(m, s) / (s * s) < c) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** One halftone screen (spec 033): its angle, seeded shift, ink and coverage (per cell when graded). */
interface Screen { deg: number; dx: number; dy: number; rgb: [number, number, number]; coverage: number; cos?: number; sin?: number }

/** Largest repeating tile, in pixels per side, that halftone draws as a pattern. */
const HALFTONE_MAX_TILE = 1024;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * A screen's lattice snapped to whole pixels (spec 033): basis vectors (a, b) and (−b, a) with
 * integer a, b near cell·(cos, sin) of the angle. The pattern then repeats exactly every `period`
 * pixels across and down, so it is drawn as one tile repeated. Of the vectors within two pixels,
 * the closest in spacing plus arc (angle error × cell) wins, unless one with a tile at most
 * HALFTONE_MAX_TILE is within 0.75 px of it. Spacing stays within about half a pixel, except near
 * the 2 px minimum, which no snapped vector goes under.
 */
export function snapLattice(deg: number, cellPx: number): { cos: number; sin: number; cell: number; period: number } {
  const t = (deg * Math.PI) / 180, A = Math.round(cellPx * Math.cos(t)), B = Math.round(cellPx * Math.sin(t));
  type Cand = { a: number; b: number; err: number; period: number };
  let best: Cand | null = null, bestTile: Cand | null = null;
  for (let a = A - 2; a <= A + 2; a++) for (let b = B - 2; b <= B + 2; b++) {
    const len = Math.hypot(a, b);
    if (len < 2) continue; // the 2 px minimum spacing holds after snapping
    const da = Math.atan2(b, a) - t, dt = Math.atan2(Math.sin(da), Math.cos(da));
    const err = Math.abs(len - cellPx) + Math.abs(dt) * cellPx, period = (a * a + b * b) / gcd(Math.abs(a), Math.abs(b));
    const c = { a, b, err, period };
    if (!best || err < best.err) best = c;
    if (period <= HALFTONE_MAX_TILE && (!bestTile || err < bestTile.err)) bestTile = c;
  }
  const pick = bestTile && best && bestTile.err <= best.err + 0.75 ? bestTile : best!;
  const len = Math.hypot(pick.a, pick.b);
  return { cos: pick.a / len, sin: pick.b / len, cell: len, period: pick.period };
}

/**
 * One uniform screen drawn from a repeating tile (spec 033). The tile is computed for frame
 * coordinates 0..period, then laid out by copying: each of the first `period` rows is its tile row
 * repeated across (copyWithin doubling), and every later row copies the row `period` above, since
 * the lattice repeats there. The result goes in with one putImageData and one drawImage, as
 * `dither` does. Pixels without ink stay transparent, so screens drawn in turn stack with the
 * topmost on top (R5).
 */
function drawTile(
  ctx: CanvasRenderingContext2D, rx0: number, ry0: number, rw: number, rh: number, sc: Screen,
  snap: { cos: number; sin: number; cell: number; period: number }, lines: boolean, hard: boolean,
): void {
  const P = snap.period, r0 = lines ? Math.min(1, Math.max(0, sc.coverage)) * snap.cell : dotRadius(sc.coverage, snap.cell);
  const tile = new Uint32Array(P * P);
  const pack = (al: number) => new Uint32Array(Uint8Array.from([sc.rgb[0], sc.rgb[1], sc.rgb[2], al]).buffer)[0];
  const L = Uint32Array.from({ length: 256 }, (_, al) => pack(al));
  screenFrame(tile, P, P, 0, 0, sc.dx, sc.dy, snap.cos, snap.sin, snap.cell, r0, lines, hard, L, 0, null);
  const off = createCanvas(rw, rh), octx = off.getContext("2d"), img = octx.createImageData(rw, rh);
  const words = new Uint32Array(img.data.buffer, img.data.byteOffset, rw * rh);
  const ox = ((rx0 % P) + P) % P;
  for (let y = 0; y < rh; y++) {
    const row = y * rw;
    if (y >= P) { words.copyWithin(row, row - P * rw, row - P * rw + rw); continue; }
    const t = (((ry0 + y) % P) + P) % P * P;
    const first = Math.min(rw, P - ox);
    words.set(tile.subarray(t + ox, t + ox + first), row);
    let filled = first;
    if (filled < rw) { const n = Math.min(rw - filled, ox); words.set(tile.subarray(t, t + n), row + filled); filled += n; }
    while (filled < rw) { const n = Math.min(filled, rw - filled); words.copyWithin(row + filled, row, row + n); filled += n; }
  }
  octx.putImageData(img, 0, 0);
  (ctx as unknown as { drawImage: (img: unknown, x: number, y: number) => void }).drawImage(off, rx0, ry0);
}

/**
 * A single screen over the whole buffer (spec 033), for drawScreens: the common case, in its own
 * function with both loops so V8 optimises it within the first frame. Each row's lattice
 * coordinates start exactly as drawScreens computes them. Most dot pixels are settled by
 * squared-distance bounds a relative 1e-9 inside the exact thresholds; the pixels between take
 * the exact root, so every pixel matches computing the root for all of them. `cellR` gives a
 * graded screen's size for a cell (null: uniform, `r0`).
 */
function screenFrame(
  words: Uint32Array, rw: number, rh: number, rx0: number, ry0: number, dx: number, dy: number, cos: number, sin: number,
  cellPx: number, r0: number, lines: boolean, hard: boolean, L: Uint32Array, tintWord: number,
  cellR: ((iu: number, iv: number) => number) | null,
): void {
  const half = cellPx / 2, full = L[255], su = cos / cellPx, sv = -sin / cellPx, qx = rx0 + 0.5 - dx;
  const lo = hard ? 0 : -0.5, hi = hard ? 0 : 0.5;
  let r = r0, inQ = -1, outQ = -1, cu0 = NaN, cv0 = NaN;
  if (!lines) { inQ = r + lo > 0 ? (r + lo) * (r + lo) * (1 - 1e-9) : -1; outQ = r + hi > 0 ? (r + hi) * (r + hi) * (1 + 1e-9) : -1; }
  if (cellR === null && !lines && !hard) {
    // The default: uniform round dots with smooth edges. A tight loop with a root per pixel:
    // branch-free selects beat skipping the root, as the in/out pattern is irregular.
    for (let y = 0; y < rh; y++) {
      const qy = ry0 + y + 0.5 - dy, row = y * rw;
      let u = (qx * cos + qy * sin) / cellPx, v = (-qx * sin + qy * cos) / cellPx;
      for (let x = 0; x < rw; x++, u += su, v += sv) {
        const iu = Math.floor(u), iv = Math.floor(v), du = (u - iu) * cellPx - half, dv = (v - iv) * cellPx - half;
        const edge = r - Math.sqrt(du * du + dv * dv);
        words[row + x] = r <= 0 ? tintWord : edge >= 0.5 ? full : edge <= -0.5 ? tintWord : L[((edge + 0.5) * 255 + 0.5) | 0];
      }
    }
    return;
  }
  for (let y = 0; y < rh; y++) {
    const qy = ry0 + y + 0.5 - dy, row = y * rw;
    let u = (qx * cos + qy * sin) / cellPx, v = (-qx * sin + qy * cos) / cellPx;
    for (let x = 0; x < rw; x++, u += su, v += sv) {
      const iu = Math.floor(u), iv = Math.floor(v);
      if (cellR !== null && (iu !== cu0 || iv !== cv0)) {
        r = cellR(iu, iv); cu0 = iu; cv0 = iv;
        if (!lines) { inQ = r + lo > 0 ? (r + lo) * (r + lo) * (1 - 1e-9) : -1; outQ = r + hi > 0 ? (r + hi) * (r + hi) * (1 + 1e-9) : -1; }
      }
      const dv = (v - iv) * cellPx - half;
      let word = tintWord;
      if (r > 0) {
        if (lines) {
          const edge = r / 2 - (dv < 0 ? -dv : dv);
          word = hard ? (edge >= 0 ? full : tintWord) : edge >= 0.5 ? full : edge <= -0.5 ? tintWord : L[((edge + 0.5) * 255 + 0.5) | 0];
        } else {
          const du = (u - iu) * cellPx - half, q = du * du + dv * dv;
          if (q < inQ) word = full;
          else if (q <= outQ) {
            const edge = r - Math.sqrt(q);
            word = hard ? (edge >= 0 ? full : tintWord) : edge >= 0.5 ? full : edge <= -0.5 ? tintWord : L[((edge + 0.5) * 255 + 0.5) | 0];
          }
        }
      }
      words[row + x] = word;
    }
  }
}

/**
 * Draw halftone screens into a region in one pass (spec 033, research R1–R2).
 * Each pixel finds its cell on each screen's lattice (anchored at the frame
 * origin, shifted by the screen's seeded offset, rotated by its angle) and its
 * distance to the cell's dot centre, or to the line's centre line. Smooth
 * edges are an analytic one-pixel ramp; with `hard`, a pixel is in or out, so
 * where screens overlap (offset, a tint behind the dots) or in pixel mode every
 * pixel is exactly one palette colour. The topmost screen covering a pixel
 * wins; screens never blend (R5). `grade` maps a frame point to 0..1, read at
 * each cell's centre (null: uniform). The buffer is copied in with one
 * unscaled drawImage, as `dither` does.
 */
function drawScreens(
  ctx: CanvasRenderingContext2D, rx0: number, ry0: number, rw: number, rh: number, cellPx: number, screens: readonly Screen[],
  lines: boolean, hard: boolean, tint: [number, number, number] | null, grade: ((x: number, y: number) => number) | null,
): void {
  // Coverage to radius (or band width), tabulated once per draw.
  const N = 1024, size = Float64Array.from({ length: N + 1 }, (_, q) => (lines ? (q / N) * cellPx : dotRadius(q / N, cellPx)));
  const sizeOf = (c: number) => size[Math.round(Math.min(1, Math.max(0, c)) * N)];
  const geo = screens.map((sc) => {
    const rad = (sc.deg * Math.PI) / 180;
    return { cos: sc.cos ?? Math.cos(rad), sin: sc.sin ?? Math.sin(rad), r0: sizeOf(sc.coverage) };
  });
  const off = createCanvas(rw, rh), octx = off.getContext("2d"), img = octx.createImageData(rw, rh), data = img.data;
  const lastU = new Float64Array(screens.length), lastV = new Float64Array(screens.length), lastR = new Float64Array(screens.length);
  lastU.fill(NaN);
  // One 32-bit word per pixel, packed through bytes so it is right on any byte
  // order: per screen, its ink at each of the 256 alpha levels.
  const words = new Uint32Array(data.buffer, data.byteOffset, rw * rh);
  const pack = (c: readonly number[], al: number) => new Uint32Array(Uint8Array.from([c[0], c[1], c[2], al]).buffer)[0];
  const lut = screens.map((sc) => Uint32Array.from({ length: 256 }, (_, al) => pack(sc.rgb, al)));
  const tintWord = tint ? pack(tint, 255) : 0;
  // Lattice coordinates step by a constant per pixel along a row.
  const n = screens.length, U = new Float64Array(n), V = new Float64Array(n);
  const stepU = geo.map((g) => g.cos / cellPx), stepV = geo.map((g) => -g.sin / cellPx);
  const half = cellPx / 2;
  if (n === 1) {
    const g = geo[0], sc = screens[0];
    const cellR = grade ? (iu: number, iv: number) => {
      const cu = (iu + 0.5) * cellPx, cv = (iv + 0.5) * cellPx;
      return sizeOf(sc.coverage * Math.max(0, Math.min(1, grade(sc.dx + cu * g.cos - cv * g.sin, sc.dy + cu * g.sin + cv * g.cos))));
    } : null;
    screenFrame(words, rw, rh, rx0, ry0, sc.dx, sc.dy, g.cos, g.sin, cellPx, g.r0, lines, hard, lut[0], tintWord, cellR);
  } else for (let y = 0; y < rh; y++) {
    const py = ry0 + y + 0.5;
    for (let k = 0; k < n; k++) {
      const qx = rx0 + 0.5 - screens[k].dx, qy = py - screens[k].dy, g = geo[k];
      U[k] = (qx * g.cos + qy * g.sin) / cellPx; V[k] = (-qx * g.sin + qy * g.cos) / cellPx;
    }
    const row = y * rw;
    for (let x = 0; x < rw; x++) {
      let word = tintWord;
      for (let k = n - 1; k >= 0; k--) {
        const u = U[k], v = V[k], iu = Math.floor(u), iv = Math.floor(v);
        let r = geo[k].r0;
        if (grade) {
          if (iu !== lastU[k] || iv !== lastV[k]) {
            // The cell centre back in frame space, for the gradient.
            const g = geo[k], sc = screens[k], cu = (iu + 0.5) * cellPx, cv = (iv + 0.5) * cellPx;
            lastR[k] = sizeOf(sc.coverage * Math.max(0, Math.min(1, grade(sc.dx + cu * g.cos - cv * g.sin, sc.dy + cu * g.sin + cv * g.cos))));
            lastU[k] = iu; lastV[k] = iv;
          }
          r = lastR[k];
        }
        if (r <= 0) continue;
        const dv = (v - iv) * cellPx - half;
        let edge: number;
        if (lines) edge = r / 2 - (dv < 0 ? -dv : dv);
        else { const du = (u - iu) * cellPx - half; edge = r - Math.sqrt(du * du + dv * dv); }
        if (hard ? edge >= 0 : edge > -0.5) { word = lut[k][hard || edge >= 0.5 ? 255 : ((edge + 0.5) * 255 + 0.5) | 0]; break; }
      }
      for (let k = 0; k < n; k++) { U[k] += stepU[k]; V[k] += stepV[k]; }
      words[row + x] = word;
    }
  }
  octx.putImageData(img, 0, 0);
  (ctx as unknown as { drawImage: (img: unknown, x: number, y: number) => void }).drawImage(off, rx0, ry0);
}

/** The burst's star outline (spec 033): `spikes` points, each outer radius varied ±12% by the layer's seed. */
function burstPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, spikes: number, jag: number, rotDeg: number, seed: number): void {
  const rng = mulberry32(seed), n = spikes * 2, rot = (rotDeg * Math.PI) / 180 - Math.PI / 2;
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const vary = 1 + 0.12 * (2 * rng() - 1);
    const rr = (k % 2 === 0 ? r : r * (1 - jag)) * vary, a = rot + (k / n) * Math.PI * 2;
    if (k === 0) ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); else ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
}

export const PRIMITIVES: PrimitiveDef[] = [
  // ===== structure =====
  {
    type: "grid",
    tier: "core",
    category: "structure",
    description: "matrix grid of cells lit by the frequency spectrum, or drawn from a `pattern` of rows split by / (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single cells",
    params: {
      cols: { type: "number", min: 2, max: 200, default: 32 },
      rows: { type: "number", min: 2, max: 200, default: 18 },
      threshold: { type: "number", min: 0, max: 1, default: 0.15 },
      gridlines: { type: "boolean", default: false },
      solid: { type: "boolean", default: false, desc: "lit cells at full opacity on whole pixels, for print and other hard-alpha targets" },
      pattern: { type: "string", default: "", maxLen: 4159, example: "##.a.##/#b...b#/..###../#b...b#/##.a.##", desc: "one letter per cell, rows split by /: . off, # fg, a accent, b second tone (roles.fg2 in creative mode, else mid grey), ~ spectrum; sets the grid size, at most 64 x 64 cells (64 x 36 fills a 16:9 frame with square cells, 36 x 64 a 9:16 one; with `colors`, 1-9 and A-F are palette colours; spaces count toward the length)" },
      breaks: { type: "string", default: "", maxLen: 512, example: "3,2 r15; 0,4 dx0.25", desc: "cells to turn or shift, e.g. '3,2 r15; 5,1 dx0.5 dy-0.25' (col,row from 0; r degrees -45..45; dx/dy cells -1..1)" },
      x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      width: { type: "number", min: 0.01, max: 2, default: 1, desc: "width of the grid as a fraction of the frame width; for square cells, height = width x (frame width / frame height) x rows / cols" },
      height: { type: "number", min: 0.01, max: 2, default: 1, desc: "height of the grid as a fraction of the frame height" },
      colors: { type: "string", default: "", maxLen: 400, example: "bg,fg2,accent,fg", desc: "comma-separated role names (bg, fg, accent or a `roles` name), up to 15: the pattern digits 1-9 and A-F draw them in order, for 16-bit style shaded art; bg is a solid background cell; digits read as off when empty" },
      gap: { type: "number", min: 0, max: 16, default: 1, desc: "empty pixels left on each side of every cell; 0 makes solid, seamless pixel art" },
    },
    draw(ctx, d, f, l, p) {
      // A `pattern` (spec 018) sets the grid size and each cell's role; without
      // one every cell is a spectrum cell, exactly as before.
      const colors = str(l, "colors", "").trim();
      const pat = parsePattern(str(l, "pattern", ""), colors !== "");
      // Spec 032: the digit k draws the k-th name in `colors`; like a dither stop, a
      // name with no creative colour is an even bg-fg grey.
      const names = colors === "" ? [] : parseRoleList(colors, GRID_MAX_COLORS).names;
      const inks = names.map((name, i): string => {
        if (name === "bg" || name === "fg" || name === "accent") return p[name];
        const c = p.roles?.[name];
        if (c) return c;
        const k = names.length === 1 ? 0 : i / (names.length - 1);
        if (p.bg !== "black" && p.bg !== "white") return hexOf(nearestPaletteRgb(p, mixRgb(rgbOfColour(p.bg), rgbOfColour(p.fg), k)));
        const g = Math.round(255 * k), v = p.bg === "white" ? 255 - g : g, q = p.profile === "genesis" ? snap9(v) : v;
        return hexOf([q, q, q]);
      });
      const cols = pat.rows > 0 ? pat.cols : num(l, "cols", 32), rows = pat.rows > 0 ? pat.rows : num(l, "rows", 18);
      // Spec 032: the grid's rectangle. The defaults give exactly (0, 0, d.width, d.height).
      const gw = num(l, "width", 1) * d.width, gh = num(l, "height", 1) * d.height;
      const gx0 = num(l, "x", 0.5) * d.width - gw / 2, gy0 = num(l, "y", 0.5) * d.height - gh / 2, gap = Math.round(num(l, "gap", 1));
      const cw = gw / cols, ch = gh / rows, spec = f.spectrum, th = num(l, "threshold", 0.15);
      const broken = parseBreaks(str(l, "breaks", ""), cols, rows).cells;
      // What a cell draws: a colour and (outside solid) an alpha, or nothing.
      const paint = (c: number, r: number): { style: string; alpha: number } | null => {
        const letter = pat.rows > 0 ? pat.cells[r][c] : "~";
        if (letter === "#") return { style: p.fg, alpha: 1 };
        if (letter === "a") return { style: p.accent, alpha: 1 };
        if (letter === "b") return { style: secondTone(p), alpha: 1 };
        if (/[1-9A-F]/.test(letter)) { const style = inks[parseInt(letter, 16) - 1]; return style ? { style, alpha: 1 } : null; }
        if (letter !== "~") return null;
        const rf = rows <= 1 ? 1 : 1 - r / rows;
        const inten = (spec[Math.floor((c / cols) * spec.length)] || 0) * (0.4 + 0.6 * rf);
        return inten > th ? { style: inten > 0.75 ? p.accent : p.fg, alpha: 0.3 + 0.45 * Math.min(1, inten) } : null;
      };
      if (bool(l, "solid")) {
        // Solid: every lit pixel is exactly fg or accent over bg. Cells snap to
        // whole pixels so no anti-aliased edge mixes colours; the faint
        // gridlines are left out unless asked for.
        ctx.save();
        if (bool(l, "gridlines")) {
          ctx.strokeStyle = shade(p, "#333", "#ccc", 0.2);
          ctx.lineWidth = 1;
          for (let i = 0; i <= cols; i++) { const gx = Math.round(gx0 + i * cw) + 0.5; ctx.beginPath(); ctx.moveTo(gx, gy0); ctx.lineTo(gx, gy0 + gh); ctx.stroke(); }
          for (let i = 0; i <= rows; i++) { const gy = Math.round(gy0 + i * ch) + 0.5; ctx.beginPath(); ctx.moveTo(gx0, gy); ctx.lineTo(gx0 + gw, gy); ctx.stroke(); }
        }
        ctx.globalAlpha = 1;
        // Spec 032: seamless pattern art is built once off-screen, one colour per
        // pixel, and copied in with one unsmoothed operation.
        if (gap === 0 && pat.rows > 0 && broken.size === 0) {
          const ax = Math.max(0, Math.round(gx0)), ay = Math.max(0, Math.round(gy0));
          const w = Math.min(d.width, Math.round(gx0 + gw)) - ax, h = Math.min(d.height, Math.round(gy0 + gh)) - ay;
          if (w > 0 && h > 0) {
            const off = createCanvas(w, h), octx = off.getContext("2d"), img = octx.createImageData(w, h), px = img.data;
            // Packed through bytes so a word is right on any byte order. Each cell row is
            // written once and repeated down its height.
            const words = new Uint32Array(px.buffer, px.byteOffset, w * h), one = new Uint8ClampedArray(4), word = new Uint32Array(one.buffer);
            for (let r = 0; r < rows; r++) {
              const y0 = Math.max(0, Math.round(gy0 + r * ch) - ay), y1 = Math.min(h, Math.round(gy0 + (r + 1) * ch) - ay);
              if (y1 <= y0) continue;
              for (let c = 0; c < cols; c++) {
                const cell = paint(c, r);
                if (!cell) continue;
                const x0 = Math.max(0, Math.round(gx0 + c * cw) - ax), x1 = Math.min(w, Math.round(gx0 + (c + 1) * cw) - ax);
                if (x1 <= x0) continue;
                const [cr, cg, cb] = rgbOfColour(cell.style);
                one[0] = cr; one[1] = cg; one[2] = cb; one[3] = 255;
                words.fill(word[0], y0 * w + x0, y0 * w + x1);
              }
              for (let y = y0 + 1; y < y1; y++) words.copyWithin(y * w, y0 * w, (y0 + 1) * w);
            }
            octx.putImageData(img, 0, 0);
            ctx.imageSmoothingEnabled = false;
            (ctx as any).drawImage(off, ax, ay);
          }
          ctx.restore();
          return;
        }
        const box = (c: number, r: number) => ({ x0: Math.round(gx0 + c * cw) + gap, x1: Math.round(gx0 + (c + 1) * cw) - gap, y0: Math.round(gy0 + r * ch) + gap, y1: Math.round(gy0 + (r + 1) * ch) - gap });
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (broken.has(`${c},${r}`)) continue;
            const cell = paint(c, r);
            if (cell) {
              const { x0, x1, y0, y1 } = box(c, r);
              if (x1 > x0 && y1 > y0) {
                ctx.fillStyle = cell.style;
                ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
              }
            }
          }
        }
        // Broken cells (spec 018) last, in row-major order, filled pixel row by
        // pixel row so a turned cell still has no blended edge.
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const b = broken.get(`${c},${r}`), cell = b ? paint(c, r) : null;
          if (!b || !cell) continue;
          const { x0, x1, y0, y1 } = box(c, r);
          if (x1 <= x0 || y1 <= y0) continue;
          ctx.fillStyle = cell.style;
          fillRotatedRectSolid(ctx, (x0 + x1) / 2 + Math.round(b.dx * cw), (y0 + y1) / 2 + Math.round(b.dy * ch), x1 - x0, y1 - y0, (b.r * Math.PI) / 180);
        }
        ctx.restore();
        return;
      }
      ctx.save();
      // Faint gridlines ALWAYS, so the grid reads as a background texture rather
      // than a solid fill that buries the layers drawn over it. `gridlines: true`
      // makes them bolder.
      ctx.strokeStyle = bool(l, "gridlines") ? shade(p, "#333", "#ccc", 0.2)
        : p.bg === "black" ? "rgba(255,255,255,0.08)" : p.bg === "white" ? "rgba(0,0,0,0.08)" : `rgba(${rgbOfColour(p.fg).join(",")},0.08)`;
      ctx.lineWidth = 1;
      for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(gx0 + i * cw, gy0); ctx.lineTo(gx0 + i * cw, gy0 + gh); ctx.stroke(); }
      for (let i = 0; i <= rows; i++) { ctx.beginPath(); ctx.moveTo(gx0, gy0 + i * ch); ctx.lineTo(gx0 + gw, gy0 + i * ch); ctx.stroke(); }
      // Lit cells are translucent (bars/waves/etc. show through); only the
      // strongest read solid, and the very strongest take the accent. Designed
      // cells (`#`, `a`, `b`) are opaque.
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (broken.has(`${c},${r}`)) continue;
          const cell = paint(c, r);
          if (cell) {
            ctx.globalAlpha = cell.alpha;
            ctx.fillStyle = cell.style;
            if (cw > 2 * gap && ch > 2 * gap) ctx.fillRect(gx0 + c * cw + gap, gy0 + r * ch + gap, cw - 2 * gap, ch - 2 * gap);
          }
        }
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const b = broken.get(`${c},${r}`), cell = b ? paint(c, r) : null;
        if (!b || !cell) continue;
        ctx.save();
        ctx.globalAlpha = cell.alpha;
        ctx.fillStyle = cell.style;
        ctx.translate(gx0 + (c + 0.5 + b.dx) * cw, gy0 + (r + 0.5 + b.dy) * ch);
        ctx.rotate((b.r * Math.PI) / 180);
        if (cw > 2 * gap && ch > 2 * gap) ctx.fillRect(-(cw - 2 * gap) / 2, -(ch - 2 * gap) / 2, cw - 2 * gap, ch - 2 * gap);
        ctx.restore();
      }
      ctx.restore();
    },
  },
  {
    type: "barcode",
    tier: "core",
    category: "structure",
    description: "dense scrolling vertical barcode of the signal",
    params: {
      colW: { type: "number", min: 1, max: 20, default: 3 },
      threshold: { type: "number", min: 0, max: 1, default: 0.5 },
      scroll: { type: "number", min: 0, max: 10, default: 0 },
    },
    draw(ctx, d, f, l, p, x) {
      const colW = num(l, "colW", 3), cols = Math.floor(d.width / colW), v = f.values;
      const scroll = Math.floor(f.index * (num(l, "scroll", 0) || (x.reducedFlicker ? 1 : 2)));
      const th = num(l, "threshold", 0.5) - f.amplitude * 0.3;
      ctx.fillStyle = p.fg;
      for (let c = 0; c < cols; c++) if (v[(c + scroll) % v.length] > th) ctx.fillRect(c * colW, 0, colW - 1, d.height);
    },
  },
  {
    type: "checker",
    tier: "core",
    category: "structure",
    description: "a checkerboard whose squares flip with the spectrum, or follow a `pattern` of rows split by / tiled across the squares (. off, # fg, a accent, ~ spectrum); `breaks` like '3,2 r15; 5,1 dx0.5' rotate or shift single squares",
    params: {
      size: { type: "number", min: 8, max: 120, default: 40 },
      threshold: { type: "number", min: 0, max: 1, default: 0.4 },
      pattern: { type: "string", default: "", maxLen: 4159, example: "#a/~b", desc: "one letter per square, at most 64 x 64, rows split by /, tiled from the top-left: . off, # fg, a accent, b second tone (roles.fg2 in creative mode, else mid grey), ~ spectrum (spaces count toward the length)" },
      breaks: { type: "string", default: "", maxLen: 512, example: "1,1 r15; 2,0 dx0.25", desc: "squares to turn or shift, e.g. '3,2 r15; 5,1 dx0.5 dy-0.25' (col,row from 0; r degrees -45..45; dx/dy cells -1..1)" },
    },
    draw(ctx, d, f, l, p) {
      const s = num(l, "size", 40), cols = Math.ceil(d.width / s), rows = Math.ceil(d.height / s), spec = f.spectrum, th = num(l, "threshold", 0.4);
      // A `pattern` (spec 018) tiles across the squares from the top-left; `~`
      // squares, and every square without a pattern, flip with the spectrum.
      const pat = parsePattern(str(l, "pattern", ""));
      const broken = parseBreaks(str(l, "breaks", ""), cols, rows).cells;
      const paint = (c: number, r: number): string | null => {
        const letter = pat.rows > 0 ? pat.cells[r % pat.rows][c % pat.cols] : "~";
        if (letter === "#") return p.fg;
        if (letter === "a") return p.accent;
        if (letter === "b") return secondTone(p);
        if (letter !== "~") return null;
        const on = (r + c) % 2 === 0;
        const lit = (spec[Math.floor((c / cols) * spec.length)] || 0) > th;
        return on !== lit ? p.fg : null;
      };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (broken.has(`${c},${r}`)) continue;
        const style = paint(c, r);
        if (style) { ctx.fillStyle = style; ctx.fillRect(c * s, r * s, s, s); }
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const b = broken.get(`${c},${r}`), style = b ? paint(c, r) : null;
        if (!b || !style) continue;
        ctx.save();
        ctx.fillStyle = style;
        ctx.translate((c + 0.5 + b.dx) * s, (r + 0.5 + b.dy) * s);
        ctx.rotate((b.r * Math.PI) / 180);
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      }
    },
  },
  {
    type: "dither",
    tier: "contrib",
    category: "structure",
    description:
      "an ordered (Bayer) dither gradient through up to six palette roles in a rectangular region — dithered skies, ground, props and UI bars for DOS/VGA-style scenes; exact colours, no blending",
    params: {
      colors: { type: "string", default: "bg,fg", maxLen: 120, example: "bg,fg2,accent,fg", desc: "comma-separated role names (bg, fg, accent or a `roles` name), 1–6 stops" },
      x0: { type: "number", min: 0, max: 1, default: 0, desc: "region left, 0..1" },
      y0: { type: "number", min: 0, max: 1, default: 0, desc: "region top, 0..1" },
      x1: { type: "number", min: 0, max: 1, default: 1, desc: "region right, 0..1" },
      y1: { type: "number", min: 0, max: 1, default: 1, desc: "region bottom, 0..1" },
      matrix: { type: "enum", values: ["8", "4", "2"], default: "8", desc: "Bayer matrix size (2: a checkerboard at the half level, the Genesis colour mix)" },
      direction: { type: "enum", values: ["vertical", "horizontal"], default: "vertical", desc: "gradient axis" },
      chunk: { type: "number", min: 1, max: 8, default: 1, desc: "dither cell size in pixels" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: stop boundaries shimmer with the signal (up to a quarter stop); none: static scenery" },
    },
    draw(ctx, d, f, l, p) {
      // Region in whole pixels; zero area draws nothing.
      const ax = num(l, "x0", 0), bx = num(l, "x1", 1), ay = num(l, "y0", 0), by = num(l, "y1", 1);
      const rx0 = Math.round(Math.min(ax, bx) * d.width), rx1 = Math.round(Math.max(ax, bx) * d.width);
      const ry0 = Math.round(Math.min(ay, by) * d.height), ry1 = Math.round(Math.max(ay, by) * d.height);
      const rw = rx1 - rx0, rh = ry1 - ry0;
      const { names } = parseDitherColors(str(l, "colors", "bg,fg"));
      if (rw <= 0 || rh <= 0 || names.length === 0) return;
      // Stops: built-ins are the palette; a named role is its creative colour,
      // else an even bg–fg grey (the background when there is one stop).
      const n = names.length;
      const stops = names.map((name, i) => {
        if (name === "bg" || name === "fg" || name === "accent") return rgbOfColour(p[name]);
        const c = p.roles?.[name];
        if (c) return rgbOfColour(c);
        if (n === 1) return rgbOfColour(p.bg);
        if (p.bg !== "black" && p.bg !== "white") return nearestPaletteRgb(p, mixRgb(rgbOfColour(p.bg), rgbOfColour(p.fg), i / (n - 1)));
        const g = Math.round((255 * i) / (n - 1));
        const v = p.profile === "genesis" ? snap9(p.bg === "white" ? 255 - g : g) : p.bg === "white" ? 255 - g : g;
        return [v, v, v] as [number, number, number];
      });
      const mx = str(l, "matrix", "8"), m = mx === "4" ? BAYER4 : mx === "2" ? BAYER2 : BAYER8, N = m.length;
      const cell = Math.max(1, Math.round(num(l, "chunk", 1)));
      const vertical = str(l, "direction", "vertical") !== "horizontal";
      const shift = str(l, "drive", "level") === "level" ? (f.amplitude - 0.5) * 0.5 : 0;
      // Build the band off-screen, one stop colour per cell (matrix indexed
      // from the frame origin so adjacent bands share one pattern), then copy
      // it in with one unsmoothed drawImage: exact colours, one operation.
      const off = createCanvas(rw, rh);
      const octx = off.getContext("2d");
      const img = octx.createImageData(rw, rh);
      // One 32-bit word per pixel, packed through bytes so it is right on any
      // byte order. Every value below is the same expression as a per-pixel
      // loop would compute, hoisted to the row, column or matrix cell it
      // depends on, so the bytes are unchanged; only the work is.
      const words = new Uint32Array(img.data.buffer, img.data.byteOffset, rw * rh);
      const packed = stops.map((c) => new Uint32Array(Uint8Array.from([c[0], c[1], c[2], 255]).buffer)[0]);
      if (n === 1) words.fill(packed[0]);
      else {
        // Gradient step (stop index i and fraction) for one cell coordinate on the gradient axis.
        const step = (c0: number, r0: number, span: number): [number, number] => {
          const t = ((Math.max(c0, r0) - r0) / Math.max(1, span - 1)) * (n - 1) + shift;
          const i = Math.min(n - 2, Math.max(0, Math.floor(t)));
          return [i, t - i];
        };
        const thr = m.map((row) => row.map((v) => (v + 0.5) / (N * N)));
        const colCell = new Int32Array(rw), colI = new Int32Array(rw), colFrac = new Float64Array(rw);
        for (let x = 0; x < rw; x++) {
          const cxi = Math.floor((rx0 + x) / cell);
          colCell[x] = cxi % N;
          if (!vertical) [colI[x], colFrac[x]] = step(cxi * cell, rx0, rw);
        }
        let prevCyi = -1;
        for (let y = 0; y < rh; y++) {
          const cyi = Math.floor((ry0 + y) / cell), row = y * rw;
          // Rows inside one cell repeat the cell's first row.
          if (cyi === prevCyi) { words.copyWithin(row, row - rw, row); continue; }
          prevCyi = cyi;
          const t = thr[cyi % N];
          if (vertical) {
            const [i, frac] = step(cyi * cell, ry0, rh);
            const lo = packed[i], hi = packed[i + 1];
            for (let x = 0; x < rw; x++) words[row + x] = frac > t[colCell[x]] ? hi : lo;
          } else {
            for (let x = 0; x < rw; x++) { const i = colI[x]; words[row + x] = colFrac[x] > t[colCell[x]] ? packed[i + 1] : packed[i]; }
          }
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      (ctx as unknown as { drawImage: (img: unknown, x: number, y: number) => void }).drawImage(off, rx0, ry0);
      ctx.restore();
    },
  },

  {
    type: "halftone",
    tier: "contrib",
    category: "structure",
    description:
      "a print screen in a rectangular region (spec 033): Ben-Day dots (the flat comic and pop-art tint), graded halftone tone, offset colour screens at print angles with a seeded misregistration, or manga screentone dots and lines; the grid is fixed to the frame and never moves",
    params: {
      mode: { type: "enum", values: ["benday", "tone", "offset", "screen-dots", "screen-lines"], default: "benday", desc: "benday: uniform dots; tone: dots grow along direction; offset: up to four colour screens at print angles; screen-dots / screen-lines: one-ink manga screentone" },
      cell: { type: "number", min: 0.004, max: 0.1, default: 0.02, desc: "dot or line spacing, a fraction of the frame's shorter side; never under 2 px (0.012 suits screentone)" },
      angle: { type: "number", min: 0, max: 180, default: 45, desc: "screen angle in degrees; offset draws its screens at angle −30, +30, −45 and +0" },
      level: { type: "number", min: 0, max: 1, default: 0.35, desc: "ink coverage (graded: the coverage at the full end)" },
      colors: { type: "string", default: "", maxLen: 80, example: "fg", desc: "1–4 role names (bg, fg, accent, fg2 or a `roles` / profile name); empty: fg, or for offset cyan,magenta,yellow,fg when the palette has them, else accent,fg2,fg. benday: a second role fills behind the dots; screentone: one ink" },
      direction: { type: "enum", values: ["none", "vertical", "horizontal", "radial"], default: "none", desc: "grade from empty to level: down, rightward, or outward from the region's centre (tone treats none as vertical; offset ignores it)" },
      misregister: { type: "number", min: 0, max: 0.5, default: 0.15, desc: "offset only: the largest shift of each screen, in cells, from the seed" },
      x0: { type: "number", min: 0, max: 1, default: 0, desc: "region left, 0..1" },
      y0: { type: "number", min: 0, max: 1, default: 0, desc: "region top, 0..1" },
      x1: { type: "number", min: 0, max: 1, default: 1, desc: "region right, 0..1" },
      y1: { type: "number", min: 0, max: 1, default: 1, desc: "region bottom, 0..1" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: coverage breathes within a tenth of level with the signal, the grid fixed; none: static" },
    },
    draw(ctx, d, f, l, p, x) {
      const ax = num(l, "x0", 0), bx = num(l, "x1", 1), ay = num(l, "y0", 0), by = num(l, "y1", 1);
      const region = { x0: Math.round(Math.min(ax, bx) * d.width), x1: Math.round(Math.max(ax, bx) * d.width), y0: Math.round(Math.min(ay, by) * d.height), y1: Math.round(Math.max(ay, by) * d.height) };
      const rw = region.x1 - region.x0, rh = region.y1 - region.y0;
      if (rw <= 0 || rh <= 0) return;
      const mode = str(l, "mode", "benday");
      const cellPx = Math.max(2, Math.round(Math.min(1, Math.max(0, num(l, "cell", 0.02))) * Math.min(d.width, d.height)));
      const angle = num(l, "angle", 45);
      // Research R3: the signal moves coverage within ±10% of level, never the grid.
      const level = Math.min(1, Math.max(0, num(l, "level", 0.35)));
      // Offset stacks four screens whose edges all move, so it breathes half as much.
      const breathe = mode === "offset" ? 0.1 : 0.2;
      const coverage = Math.min(1, str(l, "drive", "level") === "level" ? level * (1 + breathe * (f.amplitude - 0.5)) : level);
      const raw = str(l, "colors", "").trim();
      const auto = mode === "offset" ? (p.roles?.cyan && p.roles?.magenta && p.roles?.yellow ? "cyan,magenta,yellow,fg" : "accent,fg2,fg") : "fg";
      const names = parseRoleList(raw === "" ? auto : raw, HALFTONE_MAX_COLORS).names;
      const inks = names.map((n) => inkOf(p, n));
      if (inks.length === 0) return;
      const dir = str(l, "direction", "none"), graded = mode === "tone" || ((mode === "screen-dots" || mode === "screen-lines") && dir !== "none");
      const gdir = mode === "tone" && dir === "none" ? "vertical" : dir;
      const cx = (region.x0 + region.x1) / 2, cy = (region.y0 + region.y1) / 2, half = Math.hypot(rw, rh) / 2;
      const grade = !graded ? null
        : gdir === "horizontal" ? (gx: number) => (gx - region.x0) / rw
        : gdir === "radial" ? (gx: number, gy: number) => Math.hypot(gx - cx, gy - cy) / half
        : (_gx: number, gy: number) => (gy - region.y0) / rh;
      const rgbs = inks.map((c) => (c ? rgbOfColour(c) : null));
      // Each screen on its lattice snapped to whole pixels: uniform screens as a repeating tile,
      // graded ones (and tiles bigger than the region) pixel by pixel on the same lattice.
      const paint = (sc: Screen, lines: boolean, hard: boolean, tint: [number, number, number] | null, g: typeof grade) => {
        const snap = snapLattice(sc.deg, cellPx), on: Screen = { ...sc, cos: snap.cos, sin: snap.sin };
        if (g === null && snap.period <= HALFTONE_MAX_TILE && snap.period * snap.period < rw * rh) {
          if (tint) { ctx.fillStyle = `rgb(${tint.join(",")})`; ctx.fillRect(region.x0, region.y0, rw, rh); }
          drawTile(ctx, region.x0, region.y0, rw, rh, on, snap, lines, hard);
        } else drawScreens(ctx, region.x0, region.y0, rw, rh, snap.cell, [on], lines, hard, tint, g);
      };
      if (mode === "offset") {
        // Research R5: opaque screens in order, each shifted by its own seeded offset.
        const seed = x.layerSeed ?? x.seed, mis = Math.min(0.5, Math.max(0, num(l, "misregister", 0.15))) * cellPx;
        const screens: Screen[] = [];
        rgbs.forEach((rgb, k) => {
          const rng = mulberry32(mixSeed(seed, k)), sx = mis * (rng() - 0.5) * 2, sy = mis * (rng() - 0.5) * 2;
          if (rgb) screens.push({ deg: angle + OFFSET_ANGLES[k], dx: sx, dy: sy, rgb, coverage });
        });
        for (const sc of screens) paint(sc, false, screens.length > 1 || x.pixel === true, null, null);
      } else {
        const tint = mode === "benday" && rgbs.length > 1 ? rgbs[1] : null;
        if (rgbs[0]) paint({ deg: angle, dx: 0, dy: 0, rgb: rgbs[0], coverage }, mode === "screen-lines", tint !== null || x.pixel === true, tint, grade);
        else if (tint) { ctx.fillStyle = `rgb(${tint.join(",")})`; ctx.fillRect(region.x0, region.y0, rw, rh); }
      }
    },
  },
  {
    type: "image",
    tier: "contrib",
    category: "structure",
    description:
      "a declared image asset (spec `assets`: id + sha256), placed, fitted, cropped, flipped, faded and optionally tiled and scrolled for backgrounds and parallax; in the art's own colours in creative mode, or mapped to the palette; nearest-sampled at whole pixels in pixel mode",
    params: {
      asset: { type: "string", default: "main", maxLen: 16, example: "main", desc: "the id of an asset declared in the spec's `assets`" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "anchor position X, 0..1" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "anchor position Y, 0..1" },
      anchor: { type: "enum", values: ["center", "top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right"], default: "center", desc: "which point of the image sits at x, y" },
      fit: { type: "enum", values: ["contain", "cover", "stretch", "none"], default: "contain", desc: "contain inside the frame, cover it, stretch to it, or keep the asset's size" },
      scale: { type: "number", min: 0.05, max: 8, default: 1, desc: "size multiplier after the fit" },
      srcX: { type: "number", min: 0, max: 1, default: 0, desc: "source rect left, fraction of the asset" },
      srcY: { type: "number", min: 0, max: 1, default: 0, desc: "source rect top, fraction of the asset" },
      srcW: { type: "number", min: 0, max: 1, default: 1, desc: "source rect width, fraction of the asset" },
      srcH: { type: "number", min: 0, max: 1, default: 1, desc: "source rect height, fraction of the asset" },
      sheetCols: { type: "number", min: 1, max: 64, default: 1, desc: "sprite sheet columns" },
      sheetRows: { type: "number", min: 1, max: 64, default: 1, desc: "sprite sheet rows" },
      frames: { type: "number", min: 0, max: 4096, default: 0, desc: "frames used, in reading order; 0 = every cell" },
      fps: { type: "number", min: 0, max: 60, default: 8, desc: "sheet playback rate; 0 holds frameStart" },
      frameStart: { type: "number", min: 0, max: 4095, default: 0, desc: "first frame of the cycle" },
      loop: { type: "enum", values: ["repeat", "once", "pingpong"], default: "repeat", desc: "repeat: the cells cycle forever; once: they play through and hold the last cell (a one-shot: a stamp, a slam, a door opening); pingpong: forward, then back, then forward again. Time is the clip's own, so a one-shot starts when its clip does" },
      flip: { type: "enum", values: ["none", "x", "y", "xy"], default: "none", desc: "mirror the image" },
      opacity: { type: "number", min: 0, max: 1, default: 1, desc: "image opacity" },
      smoothing: { type: "enum", values: ["nearest", "smooth"], default: "nearest", desc: "nearest keeps pixel art crisp; smooth filters when scaling" },
      colour: { type: "enum", values: ["asset", "palette"], default: "asset", desc: "asset: the art's own colours (creative mode only); palette: each pixel mapped to the nearest palette colour" },
      wrap: { type: "enum", values: ["none", "x", "xy"], default: "none", desc: "tile the image across the frame" },
      scrollX: { type: "number", min: -4, max: 4, default: 0, desc: "scroll speed, frame widths per second" },
      scrollY: { type: "number", min: -4, max: 4, default: 0, desc: "scroll speed, frame heights per second" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: a small size pulse with the signal; none: static" },
    },
    draw(ctx, d, f, l, p, x) {
      const asset = x.assets?.[str(l, "asset", "main")];
      if (!asset || !(asset.width > 0) || !(asset.height > 0)) return;
      // Sprite sheet (spec 023): the current cell, a closed form of the frame
      // time, in reading order. The defaults (1 × 1, every cell) make the cell
      // the whole asset at offset 0, so the source rect below reduces exactly
      // to the pre-023 expressions.
      const cols = Math.max(1, Math.min(64, Math.round(num(l, "sheetCols", 1))));
      const rows = Math.max(1, Math.min(64, Math.round(num(l, "sheetRows", 1))));
      const cellW = Math.floor(asset.width / cols), cellH = Math.floor(asset.height / rows);
      if (cellW < 1 || cellH < 1) return;
      const cells = cols * rows, want = Math.round(num(l, "frames", 0));
      const count = want > 0 ? Math.min(want, cells) : cells;
      const fps = num(l, "fps", 8), start = Math.round(num(l, "frameStart", 0));
      const step = fps > 0 ? start + Math.floor(f.t * fps) : start;
      const loop = str(l, "loop", "repeat");
      // Every mode is a closed form of the step, so any frame still renders alone.
      const bounce = 2 * count - 2, bk = bounce > 0 ? ((step % bounce) + bounce) % bounce : 0;
      const cell = loop === "once" ? Math.max(0, Math.min(count - 1, step))
        : loop === "pingpong" && count > 1 ? (bk < count ? bk : bounce - bk)
        : ((step % count) + count) % count;
      const cx = (cell % cols) * cellW, cy = Math.floor(cell / cols) * cellH;
      // Source rect in asset pixels, within the cell; zero area draws nothing.
      const sx = cx + Math.round(num(l, "srcX", 0) * cellW), sy = cy + Math.round(num(l, "srcY", 0) * cellH);
      const sw = Math.min(cellW - (sx - cx), Math.round(num(l, "srcW", 1) * cellW));
      const sh = Math.min(cellH - (sy - cy), Math.round(num(l, "srcH", 1) * cellH));
      if (sw <= 0 || sh <= 0) return;
      // Colour (spec 022): the art's own colours only for colour=asset in
      // creative mode; otherwise a palette-mapped copy of the source rect.
      const own = str(l, "colour", "asset") === "asset" && x.creative === true;
      // Size: the fit, times scale, times the drive pulse.
      const fit = str(l, "fit", "contain");
      let kx = 1, ky = 1;
      if (fit === "contain") kx = ky = Math.min(d.width / sw, d.height / sh);
      else if (fit === "cover") kx = ky = Math.max(d.width / sw, d.height / sh);
      else if (fit === "stretch") { kx = d.width / sw; ky = d.height / sh; }
      const pulse = str(l, "drive", "level") === "level" ? 1 + (f.amplitude - 0.5) * 0.04 : 1;
      const k = num(l, "scale", 1) * pulse;
      // Palette mode draws a pre-scaled, palette-mapped copy at whole-pixel
      // size and position, so its pixels stay exact palette colours.
      const smooth = str(l, "smoothing", "nearest") === "smooth" && !x.pixel;
      // Spec 026: pixel mode takes the exact (whole-pixel) path for the art's own colours too.
      // Spec 028: under genesis the art's own colours are snapped to the 9-bit grid, at whole pixels.
      const grid9 = own && x.profile === "genesis";
      const exact = !own || x.pixel === true || grid9;
      const w = exact ? Math.max(1, Math.round(sw * kx * k)) : sw * kx * k, h = exact ? Math.max(1, Math.round(sh * ky * k)) : sh * ky * k;
      const src = grid9 ? gridSnapped(asset, sx, sy, sw, sh, w, h, smooth) : own ? asset : paletteMapped(asset, sx, sy, sw, sh, w, h, smooth, p);
      const [ox, oy, ow, oh] = own && !grid9 ? [sx, sy, sw, sh] : [0, 0, w, h];
      // Anchor: which point of the image sits at (x, y).
      const a = str(l, "anchor", "center");
      const ax = a.endsWith("left") ? 0 : a.endsWith("right") ? 1 : 0.5;
      const ay = a.startsWith("top") ? 0 : a.startsWith("bottom") ? 1 : 0.5;
      let px = num(l, "x", 0.5) * d.width - ax * w, py = num(l, "y", 0.5) * d.height - ay * h;
      // Scrolling is a closed form of time, so any frame renders alone.
      const wrap = str(l, "wrap", "none");
      const dx = num(l, "scrollX", 0) * d.width * f.t, dy = num(l, "scrollY", 0) * d.height * f.t;
      const flip = str(l, "flip", "none");
      const fx = flip === "x" || flip === "xy", fy = flip === "y" || flip === "xy";
      const tiles: Array<[number, number]> = [];
      const snap = (v: number) => (exact ? Math.round(v) : v);
      if (wrap === "none") tiles.push([px + dx, py + dy]);
      else {
        const offX = (((px + dx) % w) + w) % w;
        const offY = wrap === "xy" ? (((py + dy) % h) + h) % h : py + dy;
        const ys = wrap === "xy" ? Array.from({ length: Math.ceil(d.height / h) + 1 }, (_, i) => offY - h + i * h) : [offY];
        for (const ty of ys) for (let tx = offX - w; tx < d.width; tx += w) tiles.push([tx, ty]);
      }
      const draw = (ctx as unknown as { drawImage: (img: unknown, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => void }).drawImage.bind(ctx);
      ctx.save();
      ctx.globalAlpha = num(l, "opacity", 1);
      ctx.imageSmoothingEnabled = own && smooth;
      for (const [tx, ty] of tiles.slice(0, IMAGE_MAX_TILES)) {
        ctx.save();
        ctx.translate(snap(tx) + (fx ? w : 0), snap(ty) + (fy ? h : 0));
        ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
        draw(src, ox, oy, ow, oh, 0, 0, w, h);
        ctx.restore();
      }
      ctx.restore();
    },
  },

  // ===== signal as bars =====
  {
    type: "bars",
    tier: "core",
    category: "signal-bars",
    description: "vertical magnitude-spectrum bars; whole pixels in pixel mode",
    params: {
      baseline: { type: "enum", values: ["bottom", "middle"], default: "bottom" },
      heightFrac: { type: "number", min: 0.05, max: 1, default: 0.7 },
      tone2: { type: "enum", values: ["none", "alternate", "peak"], default: "none", desc: "second tone (roles.fg2 in creative mode, else mid grey): alternate = odd bars, peak = the loudest bar instead of the accent" },
    },
    draw(ctx, d, f, l, p, x) {
      const spec = f.spectrum, n = spec.length, bw = d.width / n, maxH = d.height * num(l, "heightFrac", 0.7), base = str(l, "baseline", "bottom");
      const tone2 = str(l, "tone2", "none");
      let peak = 0, max = -1; for (let i = 0; i < n; i++) if (spec[i] > max) { max = spec[i]; peak = i; }
      const colour = (i: number): string =>
        i === peak ? (tone2 === "peak" ? secondTone(p) : p.accent) : tone2 === "alternate" && i % 2 === 1 ? secondTone(p) : p.fg;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = colour(i);
        if (x.pixel) {
          // Spec 026: cumulative rounding, so edges are whole pixels and the bars still fill the width.
          const x0 = Math.round((i * d.width) / n), x1 = Math.round(((i + 1) * d.width) / n), h = Math.max(Math.round(spec[i] * maxH), 1);
          ctx.fillRect(x0, base === "middle" ? Math.round(d.height / 2 - h / 2) : d.height - h, Math.max(x1 - x0 - 1, 1), h);
          continue;
        }
        const h = Math.max(spec[i] * maxH, 1), xx = i * bw;
        if (base === "middle") ctx.fillRect(xx, d.height / 2 - h / 2, Math.max(bw - 1, 1), h);
        else ctx.fillRect(xx, d.height - h, Math.max(bw - 1, 1), h);
      }
    },
  },
  {
    type: "hbars",
    tier: "core",
    category: "signal-bars",
    description: "horizontal magnitude bars growing from the left edge; whole pixels in pixel mode",
    params: { heightFrac: { type: "number", min: 0.2, max: 1, default: 0.9 } },
    draw(ctx, d, f, l, p, x) {
      const spec = f.spectrum, n = spec.length, bh = d.height / n, maxW = d.width * num(l, "heightFrac", 0.9);
      if (x.pixel) {
        // Spec 026: the bars rule on the other axis.
        ctx.fillStyle = p.fg;
        for (let i = 0; i < n; i++) {
          const y0 = Math.round((i * d.height) / n), y1 = Math.round(((i + 1) * d.height) / n);
          ctx.fillRect(0, y0, Math.max(Math.round(spec[i] * maxW), 1), Math.max(y1 - y0 - 1, 1));
        }
        return;
      }
      for (let i = 0; i < n; i++) { const w = Math.max(spec[i] * maxW, 1); ctx.fillStyle = p.fg; ctx.fillRect(0, i * bh, w, Math.max(bh - 1, 1)); }
    },
  },
  {
    type: "versus-bars",
    tier: "contrib",
    category: "signal-bars",
    description:
      "two opposed arcade health bars with damage tails, read from the frame's coords (coords[0] left, coords[1] right: x = health, y = damage tail, 0..1); without coords they show the low and high spectrum halves; whole-pixel edges, angled ends as pixel steps",
    params: {
      y: { type: "number", min: 0, max: 0.9, default: 0.06, desc: "top of the bars, fraction of height" },
      height: { type: "number", min: 0.01, max: 0.2, default: 0.045, desc: "bar thickness, fraction of height" },
      gap: { type: "number", min: 0, max: 0.5, default: 0.12, desc: "centre gap between the bars (room for a timer), fraction of width" },
      angle: { type: "number", min: 0, max: 45, default: 8, desc: "slant of the outer ends in degrees, drawn as whole-pixel steps (0 = square)" },
      tail: { type: "boolean", default: true, desc: "draw the damage tail (from health up to the tail value)" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the damage tail flashes to the foreground on loud frames (a hit); none: static" },
    },
    draw(ctx, d, f, l, p) {
      // Spec 027: data only from the frame (no state across frames), every
      // edge a whole-pixel fillRect so no pixel blends.
      const W = d.width, H = d.height;
      const clamp = (v: unknown, dflt: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : dflt);
      const spec = f.spectrum, half = Math.floor(spec.length / 2);
      const mean = (a: number, b: number) => { let t = 0; for (let i = a; i < b; i++) t += spec[i]; return b > a ? Math.min(1, Math.max(0, t / (b - a))) : 0; };
      const side = (k: number): [number, number] => {
        if (!f.coords || f.coords.length === 0) { const v = k === 0 ? mean(0, half) : mean(half, spec.length); return [v, v]; }
        const c = f.coords[k];
        if (!c) return [1, 1];
        const fill = clamp(c.x, 1);
        return [fill, Math.max(fill, clamp(c.y, fill))];
      };
      const bh = Math.max(3, Math.round(num(l, "height", 0.045) * H)), top = Math.round(num(l, "y", 0.06) * H);
      const outer = Math.round(0.04 * W), inner = Math.round(W / 2 - (num(l, "gap", 0.12) * W) / 2);
      const slope = Math.tan((Math.min(45, Math.max(0, num(l, "angle", 8))) * Math.PI) / 180);
      const showTail = l.tail !== false;
      const hit = str(l, "drive", "level") === "level" && f.energy >= 0.7;
      const tailColour = hit ? p.fg : p.accent !== p.fg ? p.accent : FG2_MONO;
      // One bar in left-bar coordinates (u from the outer edge); mirror flips it for the right.
      const bar = (fill: number, tail: number, mirror: boolean) => {
        const rect = (u0: number, row: number, w: number) => { if (w > 0) ctx.fillRect(mirror ? W - u0 - w : u0, top + row, w, 1); };
        for (let r = 0; r < bh; r++) {
          const a = outer + Math.round((bh - 1 - r) * slope), b = inner;
          if (b - a < 2) continue;
          ctx.fillStyle = p.fg;
          if (r === 0 || r === bh - 1) { rect(a, r, b - a); continue; }
          rect(a, r, 1); rect(b - 1, r, 1);
          const i0 = a + 1, len = b - 1 - i0;
          const fillEnd = i0 + Math.round(fill * len), tailEnd = i0 + Math.round(tail * len);
          rect(i0, r, fillEnd - i0);
          if (showTail && tailEnd > fillEnd) { ctx.fillStyle = tailColour; rect(fillEnd, r, tailEnd - fillEnd); }
        }
      };
      const [lf, lt] = side(0), [rf, rt] = side(1);
      bar(lf, lt, false);
      bar(rf, rt, true);
    },
  },
  {
    type: "line-chart",
    tier: "contrib",
    category: "structure",
    description:
      "a line chart: the frame's coords (each coord's y is a value, 0 bottom to 1 top, in order) or, without coords, the spectrum, as a polyline over two light axes, drawn left to right up to `reveal`; the newest point is an accent head that grows with the signal",
    params: {
      points: { type: "number", min: 2, max: 64, default: 16, desc: "points sampled from the coords or the spectrum" },
      reveal: { type: "number", min: 0, max: 1, default: 1, desc: "fraction of the line drawn, left to right (bind it to animate the reveal)" },
      axes: { type: "boolean", default: true, desc: "draw the two light axes (faint foreground)" },
      fill: { type: "boolean", default: false, desc: "fill the area under the drawn line (faint foreground)" },
      thickness: { type: "number", min: 1, max: 8, default: 2, desc: "line width in pixels" },
    },
    draw(ctx, d, f, l, p) {
      // Values from the frame only: coords' y in order, else the spectrum.
      const n = Math.max(2, Math.min(64, Math.round(num(l, "points", 16))));
      const src = f.coords && f.coords.length >= 2 ? f.coords.map((c) => c.y) : Array.from(f.spectrum);
      if (src.length === 0) return;
      const values = Array.from({ length: n }, (_, k) => {
        const v = src[Math.min(src.length - 1, Math.round((k * (src.length - 1)) / (n - 1)))];
        return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
      });
      const thick = num(l, "thickness", 2), headMax = thick * 3.5;
      // Axes at the plot's left and bottom; the data sit inset from them by the
      // largest head, so the head never lands on an axis.
      const ax = Math.round(d.width * 0.1), ay = Math.round(d.height * 0.85), inset = Math.ceil(headMax) + 2;
      const x0 = ax + inset, x1 = Math.round(d.width * 0.9), y0 = Math.round(d.height * 0.15), y1 = ay - inset;
      const px = (k: number) => x0 + ((x1 - x0) * k) / (n - 1), py = (v: number) => y1 - (y1 - y0) * v;
      if (l.axes !== false) {
        const a = Math.max(1, Math.round(thick / 2));
        ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = p.fg;
        ctx.fillRect(ax - a, y0, a, ay - y0 + a);
        ctx.fillRect(ax - a, ay, x1 - ax + a, a);
        ctx.restore();
      }
      // The reveal head: `reveal` of the n − 1 segments, the last one partly drawn.
      const reach = Math.min(1, Math.max(0, num(l, "reveal", 1))) * (n - 1);
      const whole = Math.floor(reach), part = reach - whole;
      const pts: Array<[number, number]> = [];
      for (let k = 0; k <= whole; k++) pts.push([px(k), py(values[k])]);
      if (part > 0 && whole < n - 1) pts.push([px(whole) + (px(whole + 1) - px(whole)) * part, py(values[whole] + (values[whole + 1] - values[whole]) * part)]);
      if (pts.length >= 2) {
        if (l.fill === true) {
          ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = p.fg;
          ctx.beginPath(); ctx.moveTo(pts[0][0], y1);
          for (const [x, y] of pts) ctx.lineTo(x, y);
          ctx.lineTo(pts[pts.length - 1][0], y1); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = p.fg; ctx.lineWidth = thick; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
        ctx.lineJoin = "miter";
      }
      const [hx, hy] = pts[pts.length - 1];
      const r = thick * (1.5 + 2 * Math.min(1, Math.max(0, f.amplitude))); // at most headMax
      ctx.fillStyle = p.accent;
      ctx.beginPath(); ctx.arc(hx, hy, r, 0, TAU); ctx.fill();
    },
  },
  {
    type: "radial",
    tier: "core",
    category: "signal-bars",
    description: "a circular/polar spectrum radiating from the center",
    params: { inner: { type: "number", min: 0.05, max: 0.4, default: 0.12 }, len: { type: "number", min: 0.1, max: 0.5, default: 0.3 }, thickness: { type: "number", min: 1, max: 32, default: 2, desc: "line width in pixels" } },
    draw(ctx, d, f, l, p) {
      const spec = f.spectrum, n = spec.length, cx = d.width / 2, cy = d.height / 2, minD = Math.min(d.width, d.height);
      const r0 = minD * num(l, "inner", 0.12), rl = minD * num(l, "len", 0.3);
      ctx.strokeStyle = p.accent; ctx.lineWidth = num(l, "thickness", 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU - Math.PI / 2, r1 = r0 + spec[i] * rl;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    },
  },

  // ===== signal as line =====
  {
    type: "wave",
    tier: "core",
    category: "signal-line",
    description: "an oscilloscope/seismograph line of the signal",
    params: { amp: { type: "number", min: 0.05, max: 1, default: 0.6 }, thickness: { type: "number", min: 1, max: 32, default: 2 }, fill: { type: "boolean", default: false } },
    draw(ctx, d, f, l, p) {
      const v = f.values, amp = num(l, "amp", 0.6), cy = d.height / 2;
      ctx.strokeStyle = p.accent; ctx.fillStyle = p.accent; ctx.lineWidth = num(l, "thickness", 2); ctx.beginPath();
      for (let i = 0; i < v.length; i++) { const xx = (i / (v.length - 1)) * d.width, yy = cy + (v[i] - 0.5) * d.height * amp; if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      if (bool(l, "fill")) { ctx.lineTo(d.width, d.height); ctx.lineTo(0, d.height); ctx.closePath(); ctx.fill(); } else ctx.stroke();
    },
  },
  {
    type: "lissajous",
    tier: "core",
    category: "signal-line",
    description: "a Lissajous curve traced from the waveform",
    params: { scale: { type: "number", min: 0.2, max: 0.9, default: 0.7 }, thickness: { type: "number", min: 1, max: 32, default: 2, desc: "line width in pixels" } },
    draw(ctx, d, f, l, p) {
      const v = f.values, cx = d.width / 2, cy = d.height / 2, s = Math.min(d.width, d.height) * 0.5 * num(l, "scale", 0.7);
      ctx.strokeStyle = p.accent; ctx.lineWidth = num(l, "thickness", 2); ctx.beginPath();
      for (let i = 0; i < v.length; i++) {
        const a = (i / v.length) * TAU, r = 0.4 + v[i] * 0.6;
        const xx = cx + Math.cos(a * 3 + f.t) * s * r, yy = cy + Math.sin(a * 2 + f.t) * s * r;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    },
  },

  // ===== geometry / objects =====
  {
    type: "particles",
    tier: "core",
    category: "geometry",
    description: "a rotating ring of squares sized by the spectrum; whole pixels in pixel mode",
    params: { count: { type: "number", min: 1, max: 500, default: 96 }, x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" }, y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" } },
    draw(ctx, d, f, l, p, x) {
      const count = num(l, "count", 96), spec = f.spectrum, cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height, minD = Math.min(d.width, d.height), baseR = minD * 0.12;
      ctx.fillStyle = p.accent;
      for (let i = 0; i < count; i++) {
        const s = spec[Math.floor((i / count) * spec.length)] || 0, a = (i / count) * TAU + f.t * 0.5, r = baseR + s * minD * 0.36;
        const size = 2 + s * 9;
        if (x.pixel) { const q = Math.max(1, Math.round(size)); ctx.fillRect(Math.round(cx + Math.cos(a) * r - q / 2), Math.round(cy + Math.sin(a) * r - q / 2), q, q); }
        else ctx.fillRect(cx + Math.cos(a) * r - size / 2, cy + Math.sin(a) * r - size / 2, size, size);
      }
    },
  },
  {
    type: "orbits",
    tier: "core",
    category: "geometry",
    description: "concentric counter-rotating rings of points",
    params: { rings: { type: "number", min: 1, max: 12, default: 5 }, x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" }, y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" } },
    draw(ctx, d, f, l, p) {
      const rings = num(l, "rings", 5), cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height, maxR = Math.min(d.width, d.height) * 0.42 * (0.8 + 0.2 * f.amplitude), spec = f.spectrum;
      ctx.fillStyle = p.accent;
      for (let ring = 1; ring <= rings; ring++) {
        const rr = (ring / rings) * maxR, pts = 8 + ring * 4, speed = (ring % 2 === 0 ? 1 : -1) * (0.2 + ring * 0.1);
        for (let j = 0; j < pts; j++) { const a = (j / pts) * TAU + f.t * speed, size = 2 + (spec[(j * ring) % spec.length] || 0) * 7; ctx.fillRect(cx + Math.cos(a) * rr - size / 2, cy + Math.sin(a) * rr - size / 2, size, size); }
      }
    },
  },
  {
    type: "dots",
    tier: "core",
    category: "geometry",
    description: "a scattered star-field of points keyed to the spectrum (deterministic)",
    params: { count: { type: "number", min: 10, max: 800, default: 240 } },
    draw(ctx, d, f, l, p, x) {
      const count = num(l, "count", 240), rng = mulberry32(mixSeed(x.seed, 1)), spec = f.spectrum;
      ctx.fillStyle = p.fg;
      for (let i = 0; i < count; i++) {
        const px = rng() * d.width, py = rng() * d.height, s = spec[Math.floor(rng() * spec.length)] || 0;
        if (s > 0.1 || rng() > 0.5) { const size = 1 + s * 5; ctx.fillRect(px, py, size, size); }
      }
    },
  },
  {
    type: "shape",
    tier: "core",
    category: "geometry",
    description: "a reactive polygon at center, radius pulsing with amplitude",
    params: { sides: { type: "number", min: 3, max: 12, default: 6 }, size: { type: "number", min: 0.1, max: 0.5, default: 0.3 }, thickness: { type: "number", min: 1, max: 32, default: 3, desc: "line width in pixels" }, x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" }, y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" } },
    draw(ctx, d, f, l, p) {
      const sides = Math.round(num(l, "sides", 6)), cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height, r = Math.min(d.width, d.height) * num(l, "size", 0.3) * (0.5 + 0.5 * f.amplitude);
      ctx.strokeStyle = p.accent; ctx.lineWidth = num(l, "thickness", 3); ctx.beginPath();
      for (let i = 0; i <= sides; i++) { const a = (i / sides) * TAU + f.t * 0.3; const xx = cx + Math.cos(a) * r, yy = cy + Math.sin(a) * r; if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      ctx.stroke();
    },
  },
  {
    type: "rings",
    tier: "core",
    category: "geometry",
    description: "concentric expanding circles that pulse with the beat; whole pixels in pixel mode",
    params: {
      count: { type: "number", min: 1, max: 12, default: 5 },
      thickness: { type: "number", min: 1, max: 32, default: 2, desc: "line width in pixels" },
      tone2: { type: "enum", values: ["none", "alternate"], default: "none", desc: "second tone (roles.fg2 in creative mode, else mid grey) on even rings, counted from 1" },
      x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      radius: { type: "number", min: 0.02, max: 1, default: 0.45, desc: "largest ring radius, as a fraction of the shorter frame side" },
      period: { type: "number", min: 0.5, max: 60, default: 10, desc: "seconds for a ring to grow from the centre to the edge and repeat; a clip of this length loops cleanly" },
    },
    draw(ctx, d, f, l, p, x) {
      const count = num(l, "count", 5), cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height, maxR = Math.min(d.width, d.height) * num(l, "radius", 0.45);
      const thickness = num(l, "thickness", 2), alternate = str(l, "tone2", "none") === "alternate";
      // The default period keeps its original expression, so saved specs draw the same bits.
      const period = num(l, "period", 10), turn = period === 10 ? f.t * 0.1 : f.t / period;
      const radius = (i: number) => ((i / count + turn) % 1) * maxR * (0.6 + 0.4 * f.amplitude);
      const colour = (i: number) => (alternate && i % 2 === 0 ? secondTone(p) : p.accent);
      if (x.pixel) {
        const rings = Array.from({ length: count }, (_, k) => ({ r: radius(k + 1), colour: colour(k + 1) }));
        drawRingRaster(ctx, Math.round(cx), Math.round(cy), rings, thickness);
        return;
      }
      ctx.strokeStyle = p.accent; ctx.lineWidth = thickness;
      for (let i = 1; i <= count; i++) {
        if (alternate) ctx.strokeStyle = colour(i);
        ctx.beginPath(); ctx.arc(cx, cy, radius(i), 0, TAU); ctx.stroke();
      }
    },
  },
  {
    type: "spiral",
    tier: "core",
    category: "geometry",
    description: "a spiral of points winding out from the center",
    params: { points: { type: "number", min: 20, max: 600, default: 200 }, turns: { type: "number", min: 1, max: 12, default: 5 }, x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" }, y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" } },
    draw(ctx, d, f, l, p) {
      const pts = num(l, "points", 200), turns = num(l, "turns", 5), cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height, maxR = Math.min(d.width, d.height) * 0.45;
      ctx.fillStyle = p.fg;
      for (let i = 0; i < pts; i++) { const t = i / pts, a = t * TAU * turns + f.t * 0.5, r = t * maxR; const size = 1 + f.spectrum[Math.floor(t * f.spectrum.length)] * 5; ctx.fillRect(cx + Math.cos(a) * r - size / 2, cy + Math.sin(a) * r - size / 2, size, size); }
    },
  },

  // ===== motion =====
  {
    type: "scan",
    tier: "core",
    category: "motion",
    description: "sweeping scanlines revealed where the signal is high",
    params: { axis: { type: "enum", values: ["h", "v"], default: "h" }, speed: { type: "number", min: 0, max: 10, default: 2 }, threshold: { type: "number", min: 0, max: 1, default: 0.6 } },
    draw(ctx, d, f, l, p, x) {
      const axis = str(l, "axis", "h"), speed = num(l, "speed", 2) || (x.reducedFlicker ? 1 : 2), scroll = Math.floor(f.index * speed), v = f.values, th = num(l, "threshold", 0.6);
      ctx.fillStyle = p.accent;
      if (axis === "h") { for (let y = 0; y < d.height; y += 4) if (v[(Math.floor(y / 4) + scroll) % v.length] > th) ctx.fillRect(0, y, d.width, 1); }
      else { for (let xx = 0; xx < d.width; xx += 4) if (v[(Math.floor(xx / 4) + scroll) % v.length] > th) ctx.fillRect(xx, 0, 1, d.height); }
    },
  },
  {
    type: "flash",
    tier: "core",
    category: "motion",
    description: "a full-frame flash/invert on loud moments (beat)",
    params: { threshold: { type: "number", min: 0.1, max: 1, default: 0.6 } },
    draw(ctx, d, f, l, p, x) {
      if (f.amplitude <= num(l, "threshold", 0.6)) return;
      // On loud moments, in one of three ways per research.md R4:
      // - reducedFlicker on: a soft foreground wash (constitution Principle III —
      //   no strobing; the wash stays on palette in every mode);
      // - reducedFlicker off, monochrome (accent === fg): the full-strength
      //   inversion, byte-identical to the pre-gate behaviour (flash:full pins it);
      // - reducedFlicker off, accent colour: a strong foreground wash instead —
      //   inversion's difference blend produced the accent's complement, which
      //   leaves the palette triangle (the palette gate rejects that).
      if (x.reducedFlicker) {
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = p.fg;
        ctx.fillRect(0, 0, d.width, d.height); ctx.restore();
      } else if (p.accent === p.fg) {
        ctx.globalCompositeOperation = "difference"; ctx.fillStyle = "white";
        ctx.fillRect(0, 0, d.width, d.height);
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = p.fg;
        ctx.fillRect(0, 0, d.width, d.height); ctx.restore();
      }
    },
  },
  {
    type: "burst",
    tier: "contrib",
    category: "motion",
    description:
      "a jagged comic starburst (spec 033) with fill and outline roles, an optional shockwave ring and speed lines: static behind lettering, pulsing with the level, or an impact shown while the onset is strong, with a rate-limited inversion",
    params: {
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "centre x, 0..1" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "centre y, 0..1" },
      size: { type: "number", min: 0.05, max: 1.5, default: 0.4, desc: "outer diameter, a fraction of the frame's shorter side" },
      spikes: { type: "number", min: 6, max: 48, default: 16, desc: "points (whole number)" },
      jag: { type: "number", min: 0, max: 0.9, default: 0.35, desc: "spike depth: inner radius = outer × (1 − jag)" },
      rotation: { type: "number", min: 0, max: 360, default: 0, desc: "degrees" },
      fill: { type: "string", default: "accent", maxLen: 16, example: "accent", desc: "fill role (bg, fg, accent, fg2 or a `roles` / profile name), or none" },
      outline: { type: "string", default: "fg", maxLen: 16, example: "fg", desc: "outline role, or none" },
      outlineWidth: { type: "number", min: 0, max: 0.05, default: 0.012, desc: "outline width, a fraction of the shorter side" },
      ring: { type: "boolean", default: false, desc: "a shockwave ring (with drive beat it expands as the onset falls)" },
      lines: { type: "boolean", default: false, desc: "radial speed lines from the burst's edge to the frame's edge" },
      drive: { type: "enum", values: ["level", "beat", "none"], default: "level", desc: "level: always drawn, size 0.85–1 with the signal; beat: drawn while the onset strength (beat, else amplitude) is at or above threshold, sized by it; none: static" },
      threshold: { type: "number", min: 0.05, max: 1, default: 0.6, desc: "beat: the strength at which it shows" },
      invert: { type: "boolean", default: false, desc: "beat: invert inside the burst on a hit, only in the first 40 ms of each half second; never with reduced flicker" },
    },
    draw(ctx, d, f, l, p, x) {
      const S = Math.min(d.width, d.height), drive = str(l, "drive", "level");
      const strength = f.beat ?? f.amplitude, threshold = num(l, "threshold", 0.6);
      if (drive === "beat" && strength < threshold) return;
      const scale = drive === "level" ? 0.85 + 0.15 * f.amplitude : drive === "beat" ? Math.min(1, strength) : 1;
      const r0 = (num(l, "size", 0.4) * S) / 2, r = r0 * scale;
      const cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height;
      const spikes = Math.round(Math.min(48, Math.max(6, num(l, "spikes", 16)))), jag = Math.min(0.9, Math.max(0, num(l, "jag", 0.35)));
      const fill = inkOf(p, str(l, "fill", "accent")), outline = inkOf(p, str(l, "outline", "fg"));
      // Reduced flicker softens only what pops in (drive beat): it eases in up to
      // 60% alpha with a half-width outline, and never inverts.
      const soft = x.reducedFlicker && drive === "beat";
      const lw = num(l, "outlineWidth", 0.012) * S * (soft ? 0.5 : 1);
      const seed = x.layerSeed ?? x.seed;
      const invert = bool(l, "invert") && drive === "beat" && !x.reducedFlicker && f.t * 2 - Math.floor(f.t * 2) < 0.04;
      ctx.save();
      if (soft) ctx.globalAlpha = 0.6 * Math.min(1, (strength - threshold) / 0.15 + 0.25);
      const lineInk = outline ?? p.fg;
      if (bool(l, "lines")) {
        // One path of speed lines, between the spikes, from the edge to past the frame.
        const far = Math.hypot(d.width, d.height), rot = (num(l, "rotation", 0) * Math.PI) / 180 - Math.PI / 2;
        ctx.beginPath();
        for (let k = 0; k < spikes; k++) {
          const a = rot + ((k + 0.5) / spikes) * Math.PI * 2;
          ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
          ctx.lineTo(cx + far * Math.cos(a), cy + far * Math.sin(a));
        }
        ctx.strokeStyle = lineInk; ctx.lineWidth = Math.max(1, lw * 0.6); ctx.stroke();
      }
      if (bool(l, "ring")) {
        const rr = drive === "beat" ? r0 * (1 + (1 - Math.min(1, strength))) : r0 * 1.15;
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = lineInk; ctx.lineWidth = Math.max(1, lw); ctx.stroke();
      }
      burstPath(ctx, cx, cy, r, spikes, jag, num(l, "rotation", 0), seed);
      if (invert) {
        // As flash: a difference inversion in monochrome, a strong foreground
        // wash when an accent colour would leave the palette triangle.
        ctx.save(); ctx.clip();
        if (p.accent === p.fg) { ctx.globalCompositeOperation = "difference"; ctx.fillStyle = "white"; }
        else { ctx.globalAlpha = 0.85; ctx.fillStyle = p.fg; }
        ctx.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4);
        ctx.restore();
      } else if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (outline && lw > 0) { ctx.strokeStyle = outline; ctx.lineWidth = lw; ctx.lineJoin = "miter"; ctx.stroke(); }
      ctx.restore();
    },
  },
  {
    type: "sweep",
    tier: "core",
    category: "motion",
    description: "a bright vertical bar sweeping across the frame",
    params: { speed: { type: "number", min: 0.2, max: 6, default: 1.5 }, width: { type: "number", min: 1, max: 30, default: 4 } },
    draw(ctx, d, f, l, p) {
      // The bar's position follows the clock; its width follows loudness, so the
      // primitive responds to the signal and not only to time.
      const w = num(l, "width", 4) * (0.5 + f.amplitude), x = ((f.t * num(l, "speed", 1.5) * 0.25) % 1) * d.width; ctx.fillStyle = p.accent; ctx.fillRect(x, 0, w, d.height);
    },
  },
  {
    type: "noise",
    tier: "core",
    category: "motion",
    description: "deterministic seeded digital noise gated by energy",
    params: { density: { type: "number", min: 0, max: 1, default: 0.4 } },
    draw(ctx, d, f, l, p, x) {
      const rng = mulberry32(mixSeed(x.seed, f.index)), count = Math.floor(f.energy * 800 * num(l, "density", 0.4) * (x.reducedFlicker ? 0.4 : 1));
      for (let i = 0; i < count; i++) { ctx.fillStyle = rng() > 0.5 ? p.fg : p.bg; const s = rng() * 3 + 1; ctx.fillRect(rng() * d.width, rng() * d.height, s, s); }
    },
  },

  // ===== text =====
  {
    type: "caption",
    tier: "core",
    category: "text",
    description: "a closed-caption box of the active text/label, with optional case, box style and position",
    params: {
      case: { type: "enum", values: ["upper", "asis"], default: "upper", desc: "letter case of the caption text" },
      box: { type: "enum", values: ["solid", "none", "outline"], default: "solid", desc: "treatment of the box behind the text" },
      position: { type: "enum", values: ["bottom", "top", "center"], default: "bottom", desc: "where the caption block sits" },
      maxLines: { type: "number", min: 1, max: 3, default: 3, desc: "most lines to show" },
      margin: { type: "number", min: 0, max: 4, default: 1, desc: "distance of the text from the top or bottom edge, in font-heights (no effect at center)" },
      labelIndex: { type: "number", min: -1, max: 31, default: -1, desc: "-1: the active text/label; 0 or more: the frame's labels[labelIndex] (nothing when it is missing), so a caption can share a frame with label-driven data" },
    },
    draw(ctx, d, f, l, p, x) {
      // labelIndex -1 is the original source (the active caption or label), so
      // every existing caption renders exactly as before.
      const li = Math.round(num(l, "labelIndex", -1));
      const chosen = li < 0 ? x.text : f.labels?.[li];
      const raw = (typeof chosen === "string" ? chosen : "").replace(/\s+/g, " ").trim();
      if (!raw) return;
      const text = str(l, "case", "upper") === "asis" ? raw : raw.toUpperCase();
      const box = str(l, "box", "solid");
      const position = str(l, "position", "bottom");
      const maxLines = Math.max(1, Math.min(3, Math.round(num(l, "maxLines", 3))));
      const margin = num(l, "margin", 1);

      const fs = Math.max(18, Math.round(d.height / 26));
      ctx.font = `${fs}px ${x.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxW = d.width * 0.8;
      const words = text.split(" ");
      const lines: string[] = [];
      let cur = "";
      for (const w of words) {
        const t = cur ? `${cur} ${w}` : w;
        if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
      }
      if (cur) lines.push(cur);

      const shown = lines.slice(-maxLines);
      const lineH = Math.round(fs * 1.5);
      const padX = fs * 0.5;
      const cx = d.width / 2;
      const blockH = shown.length * lineH;
      const blockTop = position === "top" ? fs * margin : position === "center" ? (d.height - blockH) / 2 : d.height - fs * margin - blockH;

      for (let i = 0; i < shown.length; i++) {
        const line = shown[i];
        const cy = blockTop + i * lineH + lineH / 2;
        const w = ctx.measureText(line).width;
        const bx = cx - (w + padX * 2) / 2;
        const by = cy - lineH / 2;
        if (box === "solid") {
          ctx.fillStyle = p.bg;
          ctx.fillRect(bx, by, w + padX * 2, lineH);
        } else if (box === "outline") {
          ctx.strokeStyle = p.fg;
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, w + padX * 2, lineH);
        }
        ctx.fillStyle = p.fg;
        ctx.fillText(line, cx, cy);
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "rain",
    tier: "core",
    category: "text",
    description: "Matrix-style digital rain of the active text characters",
    params: {},
    draw(ctx, d, f, _l, p, x) {
      const label = (x.text ?? "").replace(/\s+/g, " ").trim(); if (!label) return;
      const fgRGB = p.bg === "black" ? "255,255,255" : p.bg === "white" ? "0,0,0" : rgbOfColour(p.fg).join(","), fs = 20, colW = 14, rowH = 22, cols = Math.floor(d.width / colW), rows = Math.ceil(d.height / rowH) + 1, trail = 14, len = label.length;
      ctx.font = `${fs}px ${x.font}`; ctx.textAlign = "center";
      for (let c = 0; c < cols; c++) { const head = (f.index * (0.25 + ((c * 13) % 7) * 0.05) + ((c * 7) % (rows + trail))) % (rows + trail);
        for (let r = 0; r < rows; r++) { const dist = head - r; if (dist < 0 || dist > trail) continue; const ch = label.charAt(((c * 7 + r * 3 + Math.floor(f.index / 15)) % len + len) % len); if (ch === " ") continue; ctx.fillStyle = `rgba(${fgRGB},${(1 - dist / trail).toFixed(3)})`; ctx.fillText(ch, c * colW + colW / 2, r * rowH + fs); } }
      ctx.textAlign = "left";
    },
  },
  {
    type: "text",
    tier: "core",
    category: "text",
    description: "the active label as large centered text",
    params: { pos: { type: "enum", values: ["center", "top", "bottom"], default: "center" } },
    draw(ctx, d, _f, l, p, x) {
      const t = (x.text ?? "").replace(/\s+/g, " ").trim().toUpperCase(); if (!t) return;
      const fs = Math.max(22, Math.round(d.height / 16)); ctx.font = `${fs}px ${x.font}`; ctx.fillStyle = p.accent; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const pos = str(l, "pos", "center"), y = pos === "top" ? d.height * 0.18 : pos === "bottom" ? d.height * 0.82 : d.height / 2;
      ctx.fillText(t.slice(0, 40), d.width / 2, y); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "crosshair",
    tier: "core",
    category: "text",
    description: "a coordinate crosshair + numeric read-out (data-screen)",
    params: {},
    draw(ctx, d, f, _l, p, x) {
      const cx = f.amplitude * d.width, cy = (1 - f.energy) * d.height; ctx.strokeStyle = p.fg; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, d.height); ctx.moveTo(0, cy); ctx.lineTo(d.width, cy); ctx.stroke();
      ctx.fillStyle = p.fg; ctx.font = `12px ${x.font}`; ctx.fillText(`x:${f.amplitude.toFixed(3)} y:${f.energy.toFixed(3)} t:${f.t.toFixed(2)}`, cx + 6, cy - 6);
    },
  },
  {
    type: "led",
    tier: "core",
    category: "text",
    description:
      "an LED dot-matrix sign: scrolling text or a named pixel icon (car, coffee, heart, home, music, ...), with an animated effect that reacts to the audio (glow/pulse/blink/equalize/sparkle/wipe)",
    params: {
      text: { type: "string", default: "", maxLen: 40, desc: "message to scroll; uses the active caption if empty" },
      icon: { type: "string", default: "", maxLen: 24, desc: "a pixel-icon name (pixelarticons), e.g. car, coffee, heart, home, music" },
      scroll: { type: "boolean", default: true, desc: "scroll the text horizontally" },
      effect: {
        type: "enum",
        values: ["glow", "pulse", "blink", "equalize", "sparkle", "wipe", "static"],
        default: "glow",
        desc: "animation: glow=breathe with level, pulse=whole-sign pulse, blink=beat blink, equalize=spectrum VU bars, sparkle=twinkle, wipe=reveal sweep, static=off",
      },
      reactive: { type: "boolean", default: true, desc: "modulate brightness by the audio (off = constant)" },
      sensitivity: { type: "number", min: 0, max: 1, default: 0.6, desc: "how hard the effect reacts to level" },
      x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical centre, as a fraction of the frame; below 0 or above 1 is off-frame" },
      width: { type: "number", min: 0.02, max: 1, default: 1, desc: "width of the sign as a fraction of the frame width" },
      size: { type: "number", min: 0, max: 1, default: 0, desc: "height of the sign (11 dot rows) as a fraction of the frame height; 0 = automatic, about 65% of the height" },
    },
    draw(ctx, d, f, l, p, x) {
      const rows = 11;
      const size = num(l, "size", 0);
      const cell = size > 0 ? Math.max(3, Math.floor((size * d.height) / rows)) : Math.max(4, Math.floor(d.height / (rows + 6)));
      const gridCols = Math.max(1, Math.floor((num(l, "width", 1) * d.width) / cell));
      const iconName = str(l, "icon", "").trim();
      const effect = str(l, "effect", "glow");
      const reactive = l.reactive === undefined ? true : bool(l, "reactive");
      const sens = num(l, "sensitivity", 0.6);
      const amp = f.amplitude, energy = f.energy, spec = f.spectrum;

      // The text/icon mask: which dots are "on" from the content.
      let mask: (r: number, c: number) => boolean;
      const iconBmp = iconName ? getIconBitmap(iconName, rows) : null;
      if (iconBmp) {
        const ih = iconBmp.length, iw = iconBmp[0].length;
        const offR = Math.floor((rows - ih) / 2), offC = Math.floor((gridCols - iw) / 2);
        mask = (r, c) => {
          const ir = r - offR, ic = c - offC;
          return ir >= 0 && ir < ih && ic >= 0 && ic < iw && iconBmp[ir][ic];
        };
      } else {
        // The dataset's live value/caption wins over any authored/LLM text, so a
        // data-driven sign shows a real read-out (e.g. a magnitude or PPM), not
        // invented words. The `text` param still drives the LED_SIGN feature when
        // no data label is present.
        const content = ((x.text ?? "").trim() || str(l, "text", "") || iconName || "LED").toUpperCase();
        const off = createCanvas(gridCols, rows);
        const octx = off.getContext("2d");
        octx.fillStyle = "black"; octx.fillRect(0, 0, gridCols, rows);
        octx.fillStyle = "white"; octx.font = `${rows}px ${x.font}`; octx.textBaseline = "top";
        const textW = octx.measureText(content).width;
        const sx = bool(l, "scroll") ? gridCols - ((f.index * 0.5) % (textW + gridCols)) : (gridCols - textW) / 2;
        octx.fillText(content, sx, 0);
        const data = octx.getImageData(0, 0, gridCols, rows).data;
        mask = (r, c) => data[(r * gridCols + c) * 4] > 128;
      }

      // Per-dot brightness 0..1 from the signal, per effect. Deterministic:
      // pure functions of (f, x.seed) — no Math.random / Date.now.
      const wipeX = (f.t * 0.6) % 1; // sweep position 0..1 over time
      const lo = x.reducedFlicker ? 0.45 : 0.2; // photosensitivity floor for strobing effects
      const litFor = (r: number, c: number): number => {
        if (effect === "equalize") {
          // The matrix becomes a spectrum VU display; the mask is ignored.
          const bin = Math.floor((c / gridCols) * spec.length);
          return rows - r <= spec[bin] * rows ? 1 : 0;
        }
        if (effect === "sparkle") {
          if (!mask(r, c)) return 0;
          const rr = mulberry32(mixSeed(mixSeed(x.seed, f.index), r * gridCols + c))();
          return rr < 0.3 + (0.7 * energy + 0.3 * amp) * sens ? 1 : lo * 0.6;
        }
        if (!mask(r, c)) return 0;
        if (!reactive) return 1;
        switch (effect) {
          case "pulse": return 0.35 + 0.65 * energy;
          case "blink": return amp > 1 - sens ? 1 : lo;
          case "wipe": return Math.abs(c / gridCols - wipeX) < 0.12 ? 1 : 0.3;
          case "static": return 1;
          case "glow":
          default: return 0.5 + 0.5 * amp;
        }
      };

      // Blend offColor -> lit color by brightness (accent is a hex in creative,
      // else "white"/"black" in mono — so brightness, not hue, carries the animation).
      const toRgb = (col: string): [number, number, number] => {
        if (col === "white") return [255, 255, 255];
        if (col === "black") return [0, 0, 0];
        const n = parseInt(col.replace("#", ""), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      const ox = num(l, "x", 0.5) * d.width - (gridCols * cell) / 2, oy = num(l, "y", 0.5) * d.height - (rows * cell) / 2, dot = cell - 2;
      const offColor = shade(p, "#141414", "#ececec", 0.08);
      const [o0, o1, o2] = toRgb(offColor), [l0, l1, l2] = toRgb(p.accent);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < gridCols; c++) {
          const b = Math.max(0, Math.min(1, litFor(r, c)));
          ctx.fillStyle = `rgb(${Math.round(o0 + (l0 - o0) * b)},${Math.round(o1 + (l1 - o1) * b)},${Math.round(o2 + (l2 - o2) * b)})`;
          ctx.fillRect(ox + c * cell + 1, oy + r * cell + 1, dot, dot);
        }
    },
  },

  // ===== sprite =====
  {
    type: "stickman",
    tier: "core",
    category: "sprite",
    description:
      "animspec's default avatar: an articulated stick figure that acts (idle, walk, run, jump, punch, kick, hit, fall, ko, wave, dance), points, presents, reaches or looks at a target, speaks the frame's label in a bubble, stands where the frame's coords say, hops on the beat, and draws as one figure or a crowd of up to 12; styles classic, bold, outline, chibi, pixel and joints",
    params: {
      action: { type: "enum", values: [...STICK_ACTIONS], default: "idle", desc: "what the figure does; point, present, reach and look aim at targetX/targetY; fall tips over once and stays down; bow bows from the hips; spin turns once round in place (direction from facing)" },
      style: { type: "enum", values: ["classic", "bold", "outline", "chibi", "pixel", "joints"], default: "classic", desc: "classic thin limbs; bold heavy limbs; outline a hollow head; chibi a large head; pixel whole-pixel limbs (also every style under pixelMode); joints accent head, hands and feet with joint dots" },
      colour: { type: "enum", values: ["fg", "accent", "fg2"], default: "fg", desc: "the figure's palette role (fg2: roles.fg2 in creative mode, else mid grey)" },
      x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal centre of the figure (or crowd); 0 and 1 are the frame edges, so values near them show half the figure; below 0 or above 1 stands off-frame, e.g. bind x from -0.2 to 0.5 for a walk-in" },
      y: { type: "number", min: 0, max: 1, default: 0.86, desc: "ground line the feet stand on, 0..1" },
      scale: { type: "number", min: 0.05, max: 1, default: 0.5, desc: "figure height as a fraction of the frame height" },
      facing: { type: "enum", values: ["auto", "right", "left"], default: "auto", desc: "auto faces the target (target actions), the travel direction, or right" },
      speed: { type: "number", min: 0, max: 4, default: 1, desc: "tempo multiplier for the action" },
      travel: { type: "number", min: -1, max: 1, default: 0, desc: "move across the frame in frame widths per second, wrapping at the edges (0 = stay)" },
      thickness: { type: "number", min: 1, max: 16, default: 3, desc: "limb thickness in pixels at a 120 px tall figure, scaling with size (bold doubles it)" },
      headScale: { type: "number", min: 0.5, max: 2.5, default: 1, desc: "head size multiplier (chibi multiplies it by 1.6)" },
      targetX: { type: "number", min: 0, max: 1, default: 0.8, desc: "target x for point, present, reach and look, 0..1" },
      targetY: { type: "number", min: 0, max: 1, default: 0.35, desc: "target y for point, present, reach and look, 0..1" },
      speech: { type: "boolean", default: false, desc: "speak the frame's label in a bubble (cut to 40 characters; one speaker per layer)" },
      from: { type: "enum", values: ["params", "coords"], default: "params", desc: "coords: figure i stands at coords[index + i] (x centre, -0.5..1.5 so a host can move it off-frame; y ground), else at its params" },
      index: { type: "number", min: 0, max: 63, default: 0, desc: "the first coords entry read when from is coords" },
      drive: { type: "enum", values: ["level", "beat", "none"], default: "level", desc: "level: a bob that grows with the signal; beat: plus a hop on loud frames; none: static" },
      count: { type: "number", min: 1, max: 12, default: 1, desc: "figures in this layer (a crowd shares the action, each with its own seeded phase and size)" },
      arrangement: { type: "enum", values: ["row", "cluster", "split"], default: "row", desc: "crowd placement: row evenly spaced, cluster seeded depth-sorted jitter, split two groups facing each other" },
      highlight: { type: "number", min: 0, max: 12, default: 0, desc: "1-based figure drawn in the accent (and the speaker when speech is on); 0 = none" },
    },
    draw(ctx, d, f, l, p, x) {
      const style = str(l, "style", "classic");
      const q: StickParams = {
        action: str(l, "action", "idle"), style, x: num(l, "x", 0.5), y: num(l, "y", 0.86), scale: num(l, "scale", 0.5),
        facing: str(l, "facing", "auto"), speed: num(l, "speed", 1), travel: num(l, "travel", 0), thickness: num(l, "thickness", 3),
        headScale: num(l, "headScale", 1), targetX: num(l, "targetX", 0.8), targetY: num(l, "targetY", 0.35), speech: l.speech === true,
        from: str(l, "from", "params"), index: num(l, "index", 0), drive: str(l, "drive", "level"), count: num(l, "count", 1),
        arrangement: str(l, "arrangement", "row"), highlight: num(l, "highlight", 0), colour: str(l, "colour", "fg"),
      };
      const body = q.colour === "accent" ? p.accent : q.colour === "fg2" ? secondTone(p) : p.fg;
      const colours = { bg: p.bg, fg: p.fg, accent: p.accent, body, rgb: rgbOfColour };
      const figs = stickPlace(q, f, d.width, d.height, x.layerSeed ?? x.seed, colours);
      const headScale = q.headScale * (style === "chibi" ? 1.6 : 1);
      const posed = figs.map((fig) => ({ fig, b: stickFigureBones(q, f, fig, headScale, d.width, d.height) }));
      const weight = (size: number) => Math.max(1, ((q.thickness * size) / 120) * (style === "bold" ? 2 : 1));
      const pixel = style === "pixel" || x.pixel === true;
      if (pixel) drawStickPixels(ctx, posed.map(({ fig, b }) => ({ b, colour: fig.colour })), style, p.accent, weight(figs[0].size), rgbOfColour);
      else for (const { fig, b } of posed) drawStickLines(ctx, b, style, fig.colour, p.accent, weight(fig.size));
      const speaker = posed.find(({ fig }) => fig.speaker);
      if (speaker && x.text) drawStickBubble(ctx, speaker.b, speaker.fig.size, x.text, colours, speaker.fig.colour, (px) => { ctx.font = `${px}px ${x.font}`; }, d.width, pixel);
    },
  },
  {
    type: "sprite",
    tier: "extended",
    category: "sprite",
    description:
      "an animated chunky-pixel character (built-in mascot/bot/ghost, or any named pixel icon) that walks/bounces/orbits, faces its direction of travel, switches to an idle/jump pose, and hops on the beat — a composable actor, quantizes with the retro palette; `hero` is a 16-bit-era character whose parts (outline, hair, hair-light, skin, eyes, gold, cloak, cloak-shade, tunic, boots) take colours from the spec's `roles` in creative mode",
    params: {
      character: { type: "string", default: "mascot", maxLen: 24, desc: "built-in multi-pose character: mascot, bot, ghost, hero, fighter, ship (v2, coloured by `roles` in creative mode; fighter has punch, hit and ko poses). Falls back to `icon`, then mascot", example: "hero" },
      icon: { type: "string", default: "", maxLen: 24, desc: "a pixel-icon name (pixelarticons) used as a single-frame sprite when no character matches" },
      scale: { type: "number", min: 2, max: 48, default: 12, desc: "pixels per sprite cell (chunky block size)" },
      motion: { type: "enum", values: ["walk", "static", "bounce", "orbit"], default: "walk", desc: "walk=cross the frame, static=fixed at x/y (idle pose), bounce=side-to-side, orbit=circle the center" },
      speed: { type: "number", min: 0, max: 5, default: 1, desc: "motion speed" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "anchor X for static/bounce center, 0..1" },
      y: { type: "number", min: 0, max: 1, default: 0.72, desc: "ground line / anchor Y, 0..1" },
      animFps: { type: "number", min: 0, max: 24, default: 6, desc: "walk/idle cycle rate in frames per second (0 = hold frame 0)" },
      jump: { type: "boolean", default: true, desc: "hop upward (and switch to the jump pose) on loud beats" },
      reactive: { type: "boolean", default: true, desc: "react to the audio (bob + jump); off = a steady march" },
      faceLeft: { type: "boolean", default: false, desc: "initial facing when not moving; travel direction overrides it" },
      pose: { type: "enum", values: ["auto", "punch", "hit", "ko"], default: "auto", desc: "auto: walk, idle or jump by motion and beat; punch, hit, ko: hold that fighting pose (characters that have it, e.g. fighter; else auto). Switch poses over time with sequence clips" },
      variant: { type: "enum", values: ["main", "alt"], default: "main", desc: "alt: each part takes roles['<role>-alt'] when the spec gives one (a player-two palette swap), else its usual colour" },
    },
    draw(ctx, d, f, l, p) {
      const scale = num(l, "scale", 12);
      const reactive = l.reactive === undefined ? true : bool(l, "reactive");

      // Resolve the character's poses. A named character brings walk/idle/jump;
      // otherwise a pixel icon becomes a single-frame walk pose; else mascot.
      const charName = str(l, "character", "mascot").trim().toLowerCase();
      const iconName = str(l, "icon", "").trim();
      let poses: Character = CHARACTERS[charName];
      if (!poses && iconName) {
        const bmp = getIconBitmap(iconName, 14);
        if (bmp) poses = { walk: [bmp.map((row) => row.map((on) => (on ? "B" : ".")).join(""))] };
      }
      if (!poses) poses = CHARACTERS.mascot;

      // Geometry from the walk frame (every pose shares a size).
      const base = poses.walk[0];
      const w = base[0].length * scale, h = base.length * scale;

      // Motion path + horizontal velocity (for facing) — pure functions of f.t.
      const speed = num(l, "speed", 1), cx = d.width / 2, cy = d.height / 2;
      const motion = str(l, "motion", "walk");
      let px: number, py: number, vx: number;
      if (motion === "bounce") {
        px = num(l, "x", 0.5) * d.width - w / 2 + Math.sin(f.t * speed * 2) * d.width * 0.32;
        py = num(l, "y", 0.72) * d.height - h; vx = Math.cos(f.t * speed * 2);
      } else if (motion === "orbit") {
        const rr = Math.min(d.width, d.height) * 0.32;
        px = cx + Math.cos(f.t * speed) * rr - w / 2; py = cy + Math.sin(f.t * speed) * rr - h / 2; vx = -Math.sin(f.t * speed);
      } else if (motion === "static") {
        px = num(l, "x", 0.5) * d.width - w / 2; py = num(l, "y", 0.72) * d.height - h / 2; vx = 0;
      } else {
        px = ((f.t * 120 * speed) % (d.width + w)) - w; py = num(l, "y", 0.72) * d.height - h; vx = 1;
      }

      // Spec 029: a fighting pose the character has holds still (no bob, no hop).
      const poseName = str(l, "pose", "auto");
      const held = poseName === "punch" || poseName === "hit" || poseName === "ko" ? poses[poseName] : undefined;

      // Signal reaction: a gentle bob always, a hop on loud beats.
      let airborne = false;
      if (reactive && !held) {
        py += Math.sin(f.t * 6) * scale * 0.5;
        if (bool(l, "jump") && f.amplitude > 0.55) { py -= f.amplitude * h * 0.7; airborne = true; }
      }

      // Pose selection: jump (airborne) > idle (at rest) > walk.
      const cycle = held ?? (airborne && poses.jump ? [poses.jump] : motion === "static" && poses.idle ? poses.idle : poses.walk);
      const animFps = num(l, "animFps", 6);
      const frame = cycle[animFps > 0 ? Math.floor(f.t * animFps) % cycle.length : 0];
      const rows = frame.length, cols = frame[0].length;

      // Facing: travel direction wins; when at rest, honor faceLeft.
      const faceLeft = Math.abs(vx) > 1e-3 ? vx < 0 : bool(l, "faceLeft");

      // Chunky-pixel blit. Shades read as greys and map cleanly through the
      // ADR 0020 quantizer; the outline uses fg so it holds on either bg.
      const shadeColour = (ch: string): string =>
        p.bg !== "black" && p.bg !== "white" ? (SHADE[ch] ? lumShade(p, SHADE[ch]) : p.fg)
        : ch === "D" ? (p.bg === "black" ? grey(p, "#3a3a3a") : p.fg) : SHADE[ch] ? grey(p, SHADE[ch]) : p.fg;
      // Format v2 (spec 020): a letter draws in its role — a built-in, the
      // spec's colour for a named role (creative mode only), else its shade.
      const palette = poses.palette;
      const alt = str(l, "variant", "main") === "alt";
      const roleColour = (ch: string): string => {
        const e = palette![ch];
        if (!e) return shadeColour(ch);
        if (e.role === "bg" || e.role === "fg" || e.role === "accent") return p[e.role];
        // Spec 029: the alt variant prefers the role's `-alt` colour when the spec gives one.
        return (alt ? p.roles?.[`${e.role}-alt`] : undefined) ?? p.roles?.[e.role] ?? shadeColour(e.mono);
      };
      for (let r = 0; r < rows; r++) {
        const line = frame[r];
        for (let c = 0; c < cols && c < line.length; c++) {
          const ch = line[c];
          if (ch === ".") continue;
          const drawC = faceLeft ? cols - 1 - c : c;
          ctx.fillStyle = palette ? roleColour(ch) : shadeColour(ch);
          ctx.fillRect(Math.round(px + drawC * scale), Math.round(py + r * scale), scale, scale);
        }
      }
    },
  },
  {
    type: "rig",
    tier: "contrib",
    category: "sprite",
    description:
      "a layered cut-out character (head, eyes, mouth, torso, arms) in a built-in vector rig — host, bot or cel — posed by named scalars, with the mouth driven by the signal for talking hosts and characters",
    params: {
      rig: { type: "enum", values: ["host", "bot", "cel"], default: "host", desc: "built-in vector rig (external rigs are a host plugin, not this primitive)" },
      mouthOpen: { type: "number", min: 0, max: 1, default: 0, desc: "mouth opening; with drive=amplitude the frame's amplitude is added on top" },
      eyeOpen: { type: "number", min: 0, max: 1, default: 1, desc: "eye openness (a seeded blink closes them briefly every ~2 s)" },
      headAngle: { type: "number", min: -45, max: 45, default: 0, desc: "head tilt in degrees, positive clockwise" },
      pose: { type: "enum", values: ["idle", "talk", "point", "shrug", "cheer", "wave", "present", "reach"], default: "idle", desc: "arm configuration (wave = right arm raised, present = both arms open forward, reach = right arm reaching out and up)" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "horizontal centre, 0..1" },
      y: { type: "number", min: 0, max: 1, default: 0.6, desc: "ground line, 0..1" },
      scale: { type: "number", min: 0.1, max: 1, default: 0.5, desc: "figure height as a fraction of frame height" },
      drive: { type: "enum", values: ["none", "amplitude"], default: "amplitude", desc: "fold the frame's amplitude into the mouth opening" },
    },
    draw(ctx, d, f, l, p, x) {
      const rig = str(l, "rig", "host");
      const pose = str(l, "pose", "idle");
      const cx = num(l, "x", 0.5) * d.width;
      const ground = num(l, "y", 0.6) * d.height;
      const u = num(l, "scale", 0.5) * d.height; // figure height in px

      // Effective mouth: the layer param, optionally driven by the signal.
      const drive = str(l, "drive", "amplitude");
      const mouth = Math.max(0, Math.min(1, num(l, "mouthOpen", 0) + (drive === "amplitude" ? f.amplitude : 0)));
      // Seeded blink: a brief close every ~2 s, offset by the seed, gated by eyeOpen.
      const eyeOpen = Math.max(0, Math.min(1, num(l, "eyeOpen", 1)));
      const blink = (f.index + Math.floor(x.seed / 7)) % 57 >= 54 ? 0 : 1;
      const eyes = eyeOpen * blink;

      // Proportions per rig, fractions of the figure height.
      const P = rig === "bot"
        ? { headD: 0.30, torsoH: 0.40, torsoW: 0.38, eyeW: 0.26, eyeH: 0.08, round: 0 }
        : rig === "cel"
          ? { headD: 0.56, torsoH: 0.26, torsoW: 0.34, eyeW: 0.14, eyeH: 0.26, round: 1 }
          : { headD: 0.32, torsoH: 0.44, torsoW: 0.40, eyeW: 0.10, eyeH: 0.14, round: 1 };
      const lw = Math.max(2, 0.035 * u);

      const torsoH = P.torsoH * u, torsoW = P.torsoW * u;
      const neck = ground - torsoH; // top of the torso = neck line
      const headD = P.headD * u;

      const roundedBox = (x0: number, y0: number, w0: number, h0: number, r0: number) => {
        ctx.beginPath();
        ctx.moveTo(x0 + r0, y0);
        ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, r0);
        ctx.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, r0);
        ctx.arcTo(x0, y0 + h0, x0, y0, r0);
        ctx.arcTo(x0, y0, x0 + w0, y0, r0);
        ctx.closePath();
      };

      // Torso: stroked box on the background, shoulders at the top.
      roundedBox(cx - torsoW / 2, neck, torsoW, torsoH, P.round ? 0.08 * u : 0);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.fg;
      ctx.lineWidth = lw;
      ctx.stroke();

      // Arms: one stroke per side from the shoulder, angled by the pose.
      const ARM: Record<string, [number, number]> = { idle: [12, -12], talk: [38, -10], point: [6, 88], shrug: [42, -42], cheer: [145, -145], wave: [12, 150], present: [70, 70], reach: [12, 115] };
      const [aL, aR] = (ARM[pose] ?? ARM.idle).map((a) => (a * Math.PI) / 180);
      const armL = 0.30 * u;
      ctx.lineCap = "round";
      for (const [sx, a] of [[cx - torsoW / 2 + 0.04 * u, aL], [cx + torsoW / 2 - 0.04 * u, -aR]] as const) {
        ctx.beginPath();
        ctx.moveTo(sx, neck + 0.07 * u);
        ctx.lineTo(sx - Math.sin(a) * armL, neck + 0.07 * u + Math.cos(a) * armL);
        ctx.stroke();
      }

      // Head group (drawn in neck-local coordinates, rotated by headAngle).
      ctx.save();
      ctx.translate(cx, neck);
      ctx.rotate((num(l, "headAngle", 0) * Math.PI) / 180);

      const headCy = -0.03 * u - headD / 2;
      const headR = headD / 2;
      ctx.fillStyle = p.bg;
      ctx.strokeStyle = p.fg;
      ctx.lineWidth = lw;
      if (rig === "bot") {
        // Blocky bot: square head, antenna, rectangular eyes and mouth.
        ctx.strokeRect(-headR, headCy - headR, headD, headD);
        ctx.beginPath();
        ctx.moveTo(0, headCy - headR);
        ctx.lineTo(0, headCy - headR - 0.08 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, headCy - headR - 0.10 * u, 0.025 * u, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, headCy, headR, 0, TAU);
        ctx.fill();
        ctx.stroke();
        if (rig === "cel") {
          // Fringe: an arc over the top of the head plus two side locks.
          ctx.beginPath();
          ctx.arc(0, headCy, headR * 0.98, Math.PI * 1.02, Math.PI * 1.98);
          ctx.stroke();
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * headR * 0.55, headCy - headR * 0.82);
            ctx.lineTo(s * headR * 0.55, headCy - headR * 0.3);
            ctx.stroke();
          }
        }
      }

      // Eyes: two shapes whose height follows eyeOpen (and the seeded blink).
      const eyeY = headCy - headD * 0.08;
      const eyeH = P.eyeH * u * 0.5 * eyes;
      const eyeW = P.eyeW * u * 0.5;
      ctx.fillStyle = p.fg;
      for (const s of [-1, 1]) {
        const ex = s * headD * 0.2;
        if (eyes < 0.05) {
          ctx.fillRect(ex - eyeW / 2, eyeY - lw / 2, eyeW, lw);
        } else if (rig === "bot") {
          ctx.fillRect(ex - eyeW / 2, eyeY - eyeH, eyeW, eyeH * 2);
        } else {
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, eyeW, Math.max(eyeH, lw / 2), 0, 0, TAU);
          ctx.fill();
        }
      }

      // Mouth: accent, opening with the driven mouth value.
      const mouthY = headCy + headD * 0.22;
      const mouthW = headD * 0.42;
      const mouthH = (0.05 + 0.45 * mouth) * headD * 0.4;
      ctx.fillStyle = p.accent;
      if (mouth < 0.03) {
        ctx.fillRect(-mouthW / 2, mouthY - lw / 2, mouthW, lw);
      } else if (rig === "bot") {
        ctx.fillRect(-mouthW / 2, mouthY - mouthH / 2, mouthW, mouthH);
      } else {
        ctx.beginPath();
        ctx.ellipse(0, mouthY, mouthW / 2, mouthH, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.lineCap = "butt";
    },
  },

  // ===== puzzle =====
  {
    type: "tetris",
    tier: "extended",
    category: "structure",
    description:
      "a Game Boy-style tetromino playfield: a stacked block terrain and falling pieces that speed up with the beat — pairs with the gameboy-dmg profile; whole pixels in pixel mode",
    params: {
      cols: { type: "number", min: 6, max: 16, default: 10 },
      speed: { type: "number", min: 0.2, max: 4, default: 1 },
      pieces: { type: "number", min: 0, max: 6, default: 3 },
    },
    draw(ctx, d, f, l, p, x) {
      const cols = Math.round(num(l, "cols", 10));
      const cell = Math.floor(Math.min(d.height / 20, d.width / (cols + 2)));
      if (cell < 4) return;
      const rows = Math.floor((d.height * 0.9) / cell);
      const fieldW = cols * cell, fieldH = rows * cell;
      const ox = Math.round((d.width - fieldW) / 2), oy = Math.round((d.height - fieldH) / 2);

      // playfield frame + faint grid
      ctx.strokeStyle = p.fg; ctx.lineWidth = 2; ctx.strokeRect(ox - 2, oy - 2, fieldW + 4, fieldH + 4);
      ctx.strokeStyle = shade(p, "#171717", "#e8e8e8", 0.09); ctx.lineWidth = 1;
      if (x.pixel) {
        // Spec 028 (pixel mode): one-pixel grid lines as whole-pixel fills, not half-pixel strokes.
        ctx.fillStyle = ctx.strokeStyle;
        for (let c = 0; c <= cols; c++) ctx.fillRect(ox + c * cell, oy, 1, fieldH);
        for (let r = 0; r <= rows; r++) ctx.fillRect(ox, oy + r * cell, fieldW, 1);
      } else {
        for (let c = 0; c <= cols; c++) { ctx.beginPath(); ctx.moveTo(ox + c * cell, oy); ctx.lineTo(ox + c * cell, oy + fieldH); ctx.stroke(); }
        for (let r = 0; r <= rows; r++) { ctx.beginPath(); ctx.moveTo(ox, oy + r * cell); ctx.lineTo(ox + fieldW, oy + r * cell); ctx.stroke(); }
      }

      // one block, drawn in the classic Game Boy hollow-square style
      const block = (cxi: number, cyi: number, col: string) => {
        if (cxi < 0 || cxi >= cols || cyi < 0 || cyi >= rows) return;
        const bx = ox + cxi * cell, by = oy + cyi * cell;
        ctx.fillStyle = col; ctx.fillRect(bx + 1, by + 1, cell - 2, cell - 2);
        ctx.fillStyle = p.bg;
        if (x.pixel) { const o = Math.round(cell * 0.34), s = Math.max(1, Math.round(cell * 0.32)); ctx.fillRect(bx + o, by + o, s, s); }
        else ctx.fillRect(bx + cell * 0.34, by + cell * 0.34, cell * 0.32, cell * 0.32);
      };

      // stacked terrain (seeded, stable): a jagged skyline of locked blocks
      const rng = mulberry32(mixSeed(x.seed, 7));
      for (let c = 0; c < cols; c++) {
        const h = 2 + Math.floor(rng() * Math.max(2, Math.min(9, rows - 5)));
        for (let hh = 0; hh < h; hh++) block(c, rows - 1 - hh, p.accent);
      }

      // falling pieces — the seven tetrominoes, dropping on the media clock
      const SHAPES: number[][][] = [
        [[0, 0], [1, 0], [2, 0], [3, 0]], // I
        [[0, 0], [1, 0], [0, 1], [1, 1]], // O
        [[0, 0], [1, 0], [2, 0], [1, 1]], // T
        [[1, 0], [2, 0], [0, 1], [1, 1]], // S
        [[0, 0], [1, 0], [1, 1], [2, 1]], // Z
        [[0, 0], [0, 1], [1, 1], [2, 1]], // J
        [[2, 0], [0, 1], [1, 1], [2, 1]], // L
      ];
      const npieces = Math.round(num(l, "pieces", 3));
      const speed = num(l, "speed", 1) * (0.5 + 0.9 * f.amplitude);
      const period = rows + 4;
      for (let k = 0; k < npieces; k++) {
        const rk = mulberry32(mixSeed(x.seed, k + 101));
        const shape = SHAPES[Math.floor(rk() * SHAPES.length)];
        const px = Math.floor(rk() * (cols - 3));
        const py = Math.floor((f.t * speed * 3 + k * 7) % period) - 3;
        for (const s of shape) block(px + s[0], py + s[1], p.fg);
      }

      // beat: a faint field flash (like a line clear)
      if (!x.reducedFlicker && f.amplitude > 0.65) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = p.accent; ctx.fillRect(ox, oy, fieldW, fieldH); ctx.restore(); }
    },
  },

  // ===== 3D (software projection to the 2D canvas) =====
  {
    type: "mesh3d",
    tier: "core",
    category: "geometry",
    description:
      "a rotating 3D wireframe projected to the 2D canvas: a spectrum terrain (waterfall) or a point-cloud globe (uses map coords when present) — driven by the signal",
    params: {
      mode: { type: "enum", values: ["waterfall", "globe"], default: "waterfall" },
      rotate: { type: "number", min: 0, max: 3, default: 0.5 },
      density: { type: "number", min: 16, max: 96, default: 48 },
    },
    draw(ctx, d, f, l, p) {
      const S = Math.min(d.width, d.height);
      const cx = d.width / 2, cy = d.height * 0.55;
      const focal = 1.1, camDist = 3.0, pitch = 0.55;
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const rot = num(l, "rotate", 0.5);
      const globe = str(l, "mode", "waterfall") === "globe";
      const yaw = globe ? f.t * 0.5 * (0.4 + rot) : Math.sin(f.t * 0.25) * 0.35 * (0.5 + rot);
      const proj = (X: number, Y: number, Z: number): [number, number, number] => {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const xr = X * c - Z * s, zr0 = X * s + Z * c;
        const yr = Y * cosP - zr0 * sinP, zr = Y * sinP + zr0 * cosP;
        const sc = (focal * S) / (zr + camDist);
        return [cx + xr * sc, cy - yr * sc, zr + camDist];
      };
      ctx.strokeStyle = p.accent; ctx.fillStyle = p.accent;
      const spec = f.spectrum, sn = spec.length;

      if (globe) {
        const R = 0.92;
        ctx.lineWidth = 1; ctx.globalAlpha = 0.18;
        for (let la = -60; la <= 60; la += 30) {
          ctx.beginPath();
          for (let lo = 0; lo <= 360; lo += 12) { const lat = (la * Math.PI) / 180, lon = (lo * Math.PI) / 180, cl = Math.cos(lat); const [sx, sy] = proj(R * cl * Math.sin(lon), R * Math.sin(lat), R * cl * Math.cos(lon)); lo === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); }
          ctx.stroke();
        }
        for (let lo = 0; lo < 360; lo += 30) {
          ctx.beginPath();
          for (let la = -90; la <= 90; la += 12) { const lat = (la * Math.PI) / 180, lon = (lo * Math.PI) / 180, cl = Math.cos(lat); const [sx, sy] = proj(R * cl * Math.sin(lon), R * Math.sin(lat), R * cl * Math.cos(lon)); la === -90 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const pts = f.coords && f.coords.length
          ? f.coords.map((cc) => ({ lon: (cc.x - 0.5) * TAU, lat: (cc.y - 0.5) * Math.PI, v: 0.6 }))
          : Array.from({ length: Math.min(sn, 64) }, (_, i) => { const v = spec[Math.floor((i / 64) * sn)] || 0; return { lon: (i / 64) * TAU, lat: (v - 0.5) * Math.PI, v }; });
        for (const q of pts) {
          const cl = Math.cos(q.lat);
          const [sx, sy, cz] = proj(R * cl * Math.sin(q.lon), R * Math.sin(q.lat), R * cl * Math.cos(q.lon));
          const sz = (2 + 8 * q.v) * (0.7 + 0.5 * f.amplitude);
          ctx.globalAlpha = cz < camDist ? 1 : 0.35;
          ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
      } else {
        const COLS = Math.round(num(l, "density", 48)), ROWS = 40;
        const spanX = 1.9, dz = 0.06, height = 1.0;
        ctx.lineWidth = 1.2;
        for (let r = ROWS - 1; r >= 0; r--) {
          const fade = 1 - r / ROWS;
          ctx.globalAlpha = 0.18 + 0.82 * fade;
          ctx.beginPath();
          for (let c = 0; c < COLS; c++) {
            const sv = spec[Math.floor((c / COLS) * sn)] || 0;
            const wave = 0.5 + 0.5 * Math.sin((c / COLS) * TAU + r * 0.28 - f.t * 2 * (0.5 + rot));
            const y = sv * height * (0.45 + 0.55 * wave) * (0.6 + 0.6 * f.amplitude);
            const [sx, sy] = proj((c / (COLS - 1) - 0.5) * spanX, y, -r * dz);
            c === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    },
  },

  // ===== retro / demoscene (pure sine-math, colorize with a palette) =====
  {
    type: "plasma",
    tier: "extended",
    category: "geometry",
    description: "a flowing demoscene plasma field (grayscale; colorize with a palette such as neon or pico8)",
    params: { scale: { type: "number", min: 4, max: 24, default: 11 }, speed: { type: "number", min: 0.2, max: 4, default: 1.2 } },
    draw(ctx, d, f, l, p) {
      // One grey value per 8×8 block, computed into a small off-screen image and
      // scaled up with a single nearest-neighbour draw. Pixel-identical to filling
      // each block separately, at one drawing operation instead of tens of thousands.
      const sc = num(l, "scale", 11), sp = num(l, "speed", 1.2), t = f.t * sp, bs = 8;
      const cols = Math.ceil(d.width / bs), rows = Math.ceil(d.height / bs);
      const off = createCanvas(cols, rows), octx = off.getContext("2d");
      const img = octx.createImageData(cols, rows);
      // Spec 028: under a profile the greys run from the background to the ink.
      const named = p.bg === "black" || p.bg === "white", lo = rgbOfColour(p.bg), hi = rgbOfColour(p.fg);
      for (let j = 0; j < rows; j++) {
        const y = (j * bs) / d.height;
        for (let i = 0; i < cols; i++) {
          const x = (i * bs) / d.width;
          const v = Math.sin(x * sc + t) + Math.sin(y * sc * 0.9 - t) + Math.sin((x + y) * sc * 0.7 + t) + Math.sin(Math.hypot(x - 0.5, y - 0.5) * sc * 1.4 - t * 1.6);
          const b = Math.min(1, ((v + 4) / 8) * (0.7 + 0.5 * f.amplitude));
          const g = Math.round(b * 255), o = (j * cols + i) * 4;
          if (named) { img.data[o] = g; img.data[o + 1] = g; img.data[o + 2] = g; }
          else for (let c = 0; c < 3; c++) img.data[o + c] = Math.round(lo[c] + (hi[c] - lo[c]) * b);
          img.data[o + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      const smoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      (ctx as unknown as { drawImage: (img: unknown, x: number, y: number, w: number, h: number) => void }).drawImage(off, 0, 0, cols * bs, rows * bs);
      ctx.imageSmoothingEnabled = smoothing;
    },
  },
  {
    type: "gridhorizon",
    tier: "extended",
    category: "geometry",
    description: "a Tron/synthwave perspective grid receding to a horizon with a sun — pairs with the neon palette",
    params: { speed: { type: "number", min: 0, max: 4, default: 1 } },
    draw(ctx, d, f, l, p) {
      const sp = num(l, "speed", 1);
      const hy = d.height * 0.56, vpx = d.width / 2;
      // The sun pulses with loudness; the grid and horizon follow the clock only.
      const sr = Math.min(d.width, d.height) * 0.16 * (0.85 + 0.3 * f.amplitude), scy = hy - sr * 0.9;
      ctx.save();
      ctx.beginPath(); ctx.arc(vpx, scy, sr, 0, TAU); ctx.clip();
      ctx.fillStyle = p.accent; ctx.fillRect(vpx - sr, scy - sr, sr * 2, sr * 2);
      ctx.fillStyle = p.bg;
      for (let i = 1; i < 6; i++) { const yy = scy + sr * (i / 5); ctx.fillRect(vpx - sr, yy, sr * 2, Math.max(1, sr * 0.04 * i)); }
      ctx.restore();
      ctx.strokeStyle = p.accent; ctx.lineWidth = 1;
      const N = 14;
      for (let i = 1; i <= N; i++) {
        const k = ((i / N) + f.t * 0.15 * sp) % 1;
        const yy = hy + (d.height - hy) * (k * k);
        ctx.globalAlpha = 0.25 + 0.55 * k;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(d.width, yy); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let i = -8; i <= 8; i++) {
        const bx = vpx + (i / 8) * d.width * 0.9;
        ctx.beginPath(); ctx.moveTo(vpx, hy); ctx.lineTo(bx, d.height); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(d.width, hy); ctx.stroke();
    },
  },
  {
    type: "tunnel",
    tier: "extended",
    category: "geometry",
    description: "a rotating demoscene tunnel: concentric rings rushing outward with rotating spokes",
    params: { rings: { type: "number", min: 6, max: 40, default: 20 }, speed: { type: "number", min: 0.2, max: 4, default: 1 } },
    draw(ctx, d, f, l, p) {
      const N = Math.round(num(l, "rings", 20)), sp = num(l, "speed", 1);
      const cx = d.width / 2, cy = d.height / 2, maxR = Math.hypot(cx, cy);
      ctx.strokeStyle = p.accent; ctx.lineWidth = 2;
      for (let i = 0; i < N; i++) {
        const k = ((i / N) + f.t * 0.25 * sp * (0.6 + 0.6 * f.amplitude)) % 1;
        const r = k * k * maxR;
        ctx.globalAlpha = 0.15 + 0.7 * (1 - k);
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
      }
      ctx.lineWidth = 1;
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * TAU + f.t * 0.4 * sp;
        ctx.globalAlpha = 0.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  },
  {
    type: "graph",
    tier: "contrib",
    category: "structure",
    description: "a directed network of nodes and edges with packet pulses travelling along the signal",
    params: {
      nodes: { type: "number", min: 3, max: 64, default: 12 },
      topology: { type: "enum", values: ["mesh", "tree", "ring", "random"], default: "mesh" },
      packetSpeed: { type: "number", min: 0.1, max: 5, default: 1 },
      directed: { type: "boolean", default: true },
      thickness: { type: "number", min: 1, max: 32, default: 1, desc: "edge width in pixels" },
    },
    draw(ctx, d, f, l, p, x) {
      const n = Math.max(3, Math.round(num(l, "nodes", 12)));
      const topo = str(l, "topology", "mesh");
      const speed = num(l, "packetSpeed", 1);
      const directed = bool(l, "directed");
      const values = f.values, spec = f.spectrum;
      const minD = Math.min(d.width, d.height);
      const rng = mulberry32(mixSeed(x.seed, 0x9a71));
      const prng = mulberry32(mixSeed(x.seed, 0x5eed));

      // ---- node positions: deterministic per topology ----
      const pts: Array<[number, number]> = [];
      const cx = d.width / 2, cy = d.height / 2;
      if (topo === "ring") {
        const r = minD * 0.38;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU - Math.PI / 2;
          pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
        }
      } else if (topo === "tree") {
        const top = d.height * 0.12, bottom = d.height * 0.9, span = d.width * 0.82;
        const maxDepth = Math.max(1, Math.floor(Math.log2(n)));
        for (let i = 0; i < n; i++) {
          const depth = Math.floor(Math.log2(i + 1));
          const atLevel = 1 << depth;
          const idx = i - (atLevel - 1);
          const y = top + (bottom - top) * (depth / maxDepth);
          pts.push([cx + (idx + 0.5 - atLevel / 2) * (span / atLevel), y]);
        }
      } else if (topo === "mesh") {
        const cols = Math.ceil(Math.sqrt(n * (d.width / d.height)));
        const rows = Math.ceil(n / cols);
        const mx = d.width * 0.12, my = d.height * 0.15;
        const cw = (d.width - 2 * mx) / Math.max(1, cols - 1);
        const ch = (d.height - 2 * my) / Math.max(1, rows - 1);
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = Math.floor(i / cols);
          const jx = cols === 1 ? 0 : (rng() - 0.5) * 0.3;
          const jy = rows === 1 ? 0 : (rng() - 0.5) * 0.3;
          pts.push([mx + c * cw + jx * cw, my + r * ch + jy * ch]);
        }
      } else {
        const mx = d.width * 0.1, my = d.height * 0.12;
        for (let i = 0; i < n; i++) pts.push([mx + rng() * (d.width - 2 * mx), my + rng() * (d.height - 2 * my)]);
      }

      // ---- directed edges (source -> target) ----
      const edges: Array<[number, number]> = [];
      if (topo === "ring") {
        for (let i = 0; i < n; i++) edges.push([i, (i + 1) % n]);
      } else if (topo === "tree") {
        for (let i = 1; i < n; i++) edges.push([Math.floor((i - 1) / 2), i]);
      } else if (topo === "mesh") {
        const cols = Math.ceil(Math.sqrt(n * (d.width / d.height)));
        const rows = Math.ceil(n / cols);
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = Math.floor(i / cols);
          if (c + 1 < cols && i + 1 < n) edges.push([i, i + 1]);
          if (r + 1 < rows && i + cols < n) edges.push([i, i + cols]);
        }
      } else {
        for (let i = 0; i < n - 1; i++) edges.push([i, i + 1]);
        for (let i = 0; i < n; i++) {
          let j = Math.floor(rng() * n);
          if (j === i) j = (j + 1) % n;
          if (j === i + 1) j = (j + 1) % n;
          if (j !== i) edges.push([Math.min(i, j), Math.max(i, j)]);
        }
      }

      // ---- edges: faint always, brighter with an arrowhead when their channel is active ----
      const en = edges.length;
      ctx.lineWidth = num(l, "thickness", 1);
      for (let k = 0; k < en; k++) {
        const [a, b] = edges[k];
        const act = values[k % values.length] || 0;
        const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
        ctx.strokeStyle = p.fg;
        ctx.globalAlpha = 0.1 + 0.5 * act;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        if (directed && act > 0.25) {
          const ang = Math.atan2(by - ay, bx - ax);
          ctx.globalAlpha = 0.3 + 0.7 * act;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - Math.cos(ang - 0.45) * 4, by - Math.sin(ang - 0.45) * 4);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - Math.cos(ang + 0.45) * 4, by - Math.sin(ang + 0.45) * 4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // ---- nodes, sized by the spectrum and the level ----
      ctx.fillStyle = p.accent;
      for (let i = 0; i < n; i++) {
        const sv = spec[Math.floor((i / n) * spec.length)] || 0;
        const size = Math.max(2, Math.round(2 + sv * (4 + 3 * f.amplitude)));
        ctx.fillRect(pts[i][0] - size / 2, pts[i][1] - size / 2, size, size);
      }

      // ---- packets: one per active edge, travelling source -> target ----
      ctx.fillStyle = p.fg;
      for (let k = 0; k < en; k++) {
        const phase = prng();
        const act = values[k % values.length] || 0;
        if (act < 0.15) continue;
        const [a, b] = edges[k];
        const tt = (f.t * speed * 0.35 + phase) % 1;
        const px = pts[a][0] + (pts[b][0] - pts[a][0]) * tt;
        const py = pts[a][1] + (pts[b][1] - pts[a][1]) * tt;
        const size = Math.max(1, Math.round(1 + 3 * act));
        ctx.fillRect(px - size / 2, py - size / 2, size, size);
      }
    },
  },
  {
    type: "spectrum",
    tier: "contrib",
    category: "structure",
    description: "a labeled semantic axis: two pole labels, an optional title, and a marker the signal positions",
    params: {
      minLabel: { type: "string", default: "quiet", maxLen: 40, desc: "label at the left pole" },
      maxLabel: { type: "string", default: "loud", maxLen: 40, desc: "label at the right pole" },
      title: { type: "string", default: "", maxLen: 80, desc: "heading drawn above the axis" },
      followSignal: { type: "boolean", default: true, desc: "marker follows the signal amplitude" },
      value: { type: "number", min: 0, max: 1, default: 0.5, desc: "marker position when followSignal is false" },
      markerLabel: { type: "string", default: "", maxLen: 40, desc: "label drawn at the marker" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "axis centre, 0-1 of frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "axis centre, 0-1 of frame height" },
      width: { type: "number", min: 0, max: 1, default: 0.7, desc: "axis length, 0-1 of frame width" },
      labelSize: { type: "number", min: 10, max: 64, default: 26, desc: "label and title size in px" },
    },
    draw(ctx, d, f, l, p, x) {
      const minLabel = str(l, "minLabel", ""), maxLabel = str(l, "maxLabel", "");
      const title = str(l, "title", ""), markerLabel = str(l, "markerLabel", "");
      const followSignal = l.followSignal === undefined ? true : bool(l, "followSignal");
      const t = followSignal ? Math.min(1, Math.max(0, f.amplitude)) : num(l, "value", 0.5);
      const cx = d.width * num(l, "x", 0.5), cy = d.height * num(l, "y", 0.5);
      const half = (d.width * num(l, "width", 0.7)) / 2;
      const x0 = cx - half, x1 = cx + half;
      const fs = Math.max(10, Math.round(num(l, "labelSize", 26)));
      ctx.save();
      // the axis and its pole ticks, in the foreground
      ctx.strokeStyle = p.fg; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, cy - fs * 0.35); ctx.lineTo(x0, cy + fs * 0.35);
      ctx.moveTo(x1, cy - fs * 0.35); ctx.lineTo(x1, cy + fs * 0.35);
      ctx.moveTo(x0, cy); ctx.lineTo(x1, cy);
      ctx.stroke();
      // pole labels and title, also foreground
      ctx.fillStyle = p.fg; ctx.font = `${fs}px ${x.font}`; ctx.textBaseline = "top";
      if (title) { ctx.textAlign = "center"; ctx.fillText(title, cx, cy - fs * 2.6); }
      if (minLabel) { ctx.textAlign = "left"; ctx.fillText(minLabel, x0, cy + fs * 0.6); }
      if (maxLabel) { ctx.textAlign = "right"; ctx.fillText(maxLabel, x1, cy + fs * 0.6); }
      // the marker: the one thing the signal moves
      const mx = x0 + (x1 - x0) * t;
      ctx.strokeStyle = p.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(mx, cy - fs * 0.5); ctx.lineTo(mx, cy + fs * 0.5); ctx.stroke();
      if (markerLabel) { ctx.fillStyle = p.accent; ctx.textAlign = "center"; ctx.fillText(markerLabel, mx, cy - fs * 1.6); }
      ctx.restore();
    },
  },
  {
    type: "diagram-build",
    tier: "contrib",
    category: "structure",
    description: "a labeled node-and-edge diagram built stepwise on a deterministic frame schedule, from frame coords/labels",
    params: {
      topology: { type: "enum", values: ["chain", "ring", "mesh", "star"], default: "chain", desc: "how the nodes connect" },
      startFrame: { type: "number", min: 0, max: 1000000, default: 0, desc: "frame the build starts on" },
      framesPerStep: { type: "number", min: 1, max: 600, default: 18, desc: "frames between reveal steps" },
      order: { type: "enum", values: ["nodesThenEdges", "interleaved"], default: "nodesThenEdges", desc: "reveal order" },
      nodeShape: { type: "enum", values: ["box", "circle"], default: "box", desc: "node shape" },
      labelSize: { type: "number", min: 10, max: 64, default: 28, desc: "label size in px" },
    },
    draw(ctx, d, f, l, p, x) {
      const labels = f.labels;
      if (!labels || labels.length === 0) return;
      const n = labels.length;
      const coords = f.coords;
      const topology = str(l, "topology", "chain");
      const startFrame = Math.max(0, num(l, "startFrame", 0));
      const framesPerStep = Math.max(1, num(l, "framesPerStep", 18));
      const order = str(l, "order", "nodesThenEdges");
      const nodeShape = str(l, "nodeShape", "box");
      const fs = Math.max(10, Math.round(num(l, "labelSize", 28)));

      // Node positions: caller coords when present, else a horizontal row.
      const pos = (i: number): [number, number] =>
        coords && i < coords.length
          ? [coords[i].x * d.width, coords[i].y * d.height]
          : [((i + 1) / (n + 1)) * d.width, d.height / 2];

      // Edges by topology, canonical [min, max], in deterministic order.
      const edges: Array<[number, number]> = [];
      if (topology === "star") for (let i = 1; i < n; i++) edges.push([0, i]);
      else if (topology === "ring") { for (let i = 0; i < n - 1; i++) edges.push([i, i + 1]); if (n > 1) edges.push([0, n - 1]); }
      else if (topology === "mesh") for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) edges.push([i, j]);
      else for (let i = 0; i < n - 1; i++) edges.push([i, i + 1]);

      // Reveal events: nodes one by one, then the edges (or interleaved).
      const events: Array<{ node: number } | { edge: number }> = [];
      if (order === "interleaved") {
        for (let i = 0; i < n; i++) {
          events.push({ node: i });
          for (let e = 0; e < edges.length; e++) if (edges[e][1] === i) events.push({ edge: e });
        }
      } else {
        for (let i = 0; i < n; i++) events.push({ node: i });
        for (let e = 0; e < edges.length; e++) events.push({ edge: e });
      }

      const progress = f.index - startFrame;
      if (progress < 0) return; // before the build starts: an empty field
      const revealed = Math.min(Math.floor(progress / framesPerStep) + 1, events.length);

      const revealedNodes = new Set<number>();
      const revealedEdges = new Set<number>();
      let recent = -1;
      for (let k = 0; k < revealed; k++) {
        const ev = events[k];
        if ("node" in ev) { revealedNodes.add(ev.node); recent = ev.node; }
        else revealedEdges.add(ev.edge);
      }

      // Edges first (thin foreground lines), so node fills cover their ends.
      ctx.strokeStyle = p.fg;
      ctx.lineWidth = 1;
      for (const e of revealedEdges) {
        const [a, b] = edges[e], [ax, ay] = pos(a), [bx, by] = pos(b);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }

      // Nodes: bg-filled, fg-outlined shape + fg label; the newest node is accent.
      ctx.font = `${fs}px ${x.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const i of [...revealedNodes].sort((a, b) => a - b)) {
        const [nx, ny] = pos(i);
        const label = labels[i] ?? "";
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = p.bg;
        if (nodeShape === "circle") {
          const r = Math.max(fs * 0.5, tw / 2 + fs * 0.25);
          ctx.beginPath(); ctx.arc(nx, ny, r, 0, TAU); ctx.fill();
          ctx.strokeStyle = i === recent ? p.accent : p.fg; ctx.lineWidth = 2; ctx.stroke();
        } else {
          const pad = fs * 0.35, bw = tw + pad * 2, bh = fs * 1.7;
          ctx.fillRect(nx - bw / 2, ny - bh / 2, bw, bh);
          ctx.strokeStyle = i === recent ? p.accent : p.fg; ctx.lineWidth = 2;
          ctx.strokeRect(nx - bw / 2, ny - bh / 2, bw, bh);
        }
        ctx.fillStyle = p.fg;
        ctx.fillText(label, nx, ny);
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "chapter-card",
    tier: "contrib",
    category: "text",
    description: "an editorial title card — kicker, rule, title and optional subtitle — with a deterministic fade/hold rhythm",
    params: {
      kicker: { type: "string", default: "", maxLen: 80, desc: "small overline above the title (accent)" },
      title: { type: "string", default: "", maxLen: 120, desc: "the chapter title; the active label when empty" },
      subtitle: { type: "string", default: "", maxLen: 160, desc: "optional line under the title" },
      fadeFrames: { type: "number", min: 0, max: 120, default: 30, desc: "frames to fade in and out" },
      holdFrames: { type: "number", min: 0, max: 600, default: 90, desc: "frames to hold at full opacity (0 = hold forever)" },
      kickerSize: { type: "number", min: 10, max: 160, default: 28, desc: "kicker font size in px" },
      titleSize: { type: "number", min: 10, max: 160, default: 72, desc: "title font size in px" },
      subtitleSize: { type: "number", min: 10, max: 160, default: 32, desc: "subtitle font size in px" },
    },
    draw(ctx, d, f, l, p, x) {
      const kicker = str(l, "kicker", "");
      const title = str(l, "title", "") || (x.text ?? "").trim();
      const subtitle = str(l, "subtitle", "");
      if (!kicker && !title && !subtitle) return;

      const fadeFrames = Math.max(0, num(l, "fadeFrames", 30));
      const holdFrames = Math.max(0, num(l, "holdFrames", 90));
      const kickerSize = num(l, "kickerSize", 28);
      const titleSize = num(l, "titleSize", 72);
      const subtitleSize = num(l, "subtitleSize", 32);

      const alpha = fadeAlpha(f.index, fadeFrames, holdFrames);
      if (alpha <= 0) return;

      const cx = d.width / 2;

      // The centered stack: kicker (accent), a thin rule, title and subtitle (fg).
      type Row = { kind: "text"; text: string; size: number; color: string } | { kind: "rule" };
      const rows: Row[] = [];
      if (kicker) rows.push({ kind: "text", text: kicker, size: kickerSize, color: p.accent });
      if (kicker && title) rows.push({ kind: "rule" });
      if (title) rows.push({ kind: "text", text: title, size: titleSize, color: p.fg });
      if (subtitle) rows.push({ kind: "text", text: subtitle, size: subtitleSize, color: p.fg });

      const rowH = (r: Row): number => (r.kind === "rule" ? Math.max(12, titleSize * 0.16) : r.size * 1.25);
      const totalH = rows.reduce((s, r) => s + rowH(r), 0);
      let y = (d.height - totalH) / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      for (const r of rows) {
        const h = rowH(r);
        if (r.kind === "rule") {
          ctx.strokeStyle = p.fg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - d.width * 0.15, y + h / 2);
          ctx.lineTo(cx + d.width * 0.15, y + h / 2);
          ctx.stroke();
        } else {
          ctx.font = `${r.size}px ${x.font}`;
          ctx.fillStyle = r.color;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(r.text, cx, y + h / 2);
        }
        y += h;
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.restore();
    },
  },
  {
    type: "type-reveal",
    tier: "contrib",
    category: "text",
    description:
      "kinetic text reveal: the layer's own words (or lines) appear one by one on a frame schedule and then hold, with an optional accent emphasis span",
    params: {
      text: { type: "string", maxLen: 500, default: "", desc: "the text to reveal — the spec carries its own words; the active label when empty" },
      mode: { type: "enum", values: ["word", "line"], default: "word", desc: "reveal one word or one line per step" },
      startFrame: { type: "number", min: 0, max: 1000000, default: 0, desc: "frame the first unit appears" },
      framesPerUnit: { type: "number", min: 1, max: 600, default: 12, desc: "frames between units" },
      fontSize: { type: "number", min: 12, max: 160, default: 48, desc: "base font size in px" },
      emphasisStart: { type: "number", min: -1, max: 10000, default: -1, desc: "first emphasised unit index (-1 = no emphasis)" },
      emphasisEnd: { type: "number", min: -1, max: 10000, default: -1, desc: "last emphasised unit index (-1 = no emphasis)" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "block anchor x, normalised (centre of the wrap box, whatever the align)" },
      y: { type: "number", min: 0, max: 1, default: 0.45, desc: "block anchor y, normalised (centre of the visible block)" },
      align: { type: "enum", values: ["left", "center", "right"], default: "center", desc: "row alignment inside the wrap box, which is centred on x: left starts rows at x − maxWidth/2, not at x; keep the box inside the frame for edge labels" },
      maxWidth: { type: "number", min: 0, max: 1, default: 0.8, desc: "wrap-box width, normalised" },
      fit: { type: "enum", values: ["none", "shrink", "wrap"], default: "none", desc: "what a row wider than maxWidth does. none: drawn at full width and may run off the frame (word mode wraps between words, but one long word can still overflow); shrink: the font shrinks until the widest unit of the whole text fits (never below 12 px); wrap: line mode wraps each line between words inside maxWidth, like word mode" },
    },
    draw(ctx, d, f, l, p, x) {
      const raw = str(l, "text", "") || (x.text ?? "").replace(/\s+/g, " ").trim();
      if (!raw.trim()) return;
      const mode = str(l, "mode", "word");
      const units = mode === "line" ? raw.split("\n").map((s) => s.trim()).filter(Boolean) : raw.replace(/\s+/g, " ").trim().split(" ");
      if (!units.length) return;

      const startFrame = num(l, "startFrame", 0);
      const fpu = Math.max(1, num(l, "framesPerUnit", 12));
      const visible = Math.max(0, Math.min(units.length, Math.floor((f.index - startFrame) / fpu) + 1));
      if (visible <= 0) return;

      let fs = Math.max(12, Math.min(160, Math.round(num(l, "fontSize", 48))));
      const maxW = Math.max(0, num(l, "maxWidth", 0.8)) * d.width;
      const fit = str(l, "fit", "none");
      if (fit === "shrink" && maxW > 0) {
        // Sized from every unit, shown or not, so the size never changes while the text reveals.
        ctx.font = `${fs}px ${x.font}`;
        const widest = Math.max(...units.map((u) => ctx.measureText(u).width));
        if (widest > maxW) fs = Math.max(12, Math.floor((fs * maxW) / widest));
      }
      const align = str(l, "align", "center");
      const ax = num(l, "x", 0.5) * d.width;
      const ay = num(l, "y", 0.45) * d.height;
      const emS = Math.round(num(l, "emphasisStart", -1));
      const emE = Math.round(num(l, "emphasisEnd", -1));
      const emphasised = (i: number) => emS >= 0 && emE >= emS && i >= emS && i <= emE;
      const colour = (i: number) => (emphasised(i) ? p.accent : p.fg);

      ctx.font = `${fs}px ${x.font}`;
      ctx.textBaseline = "middle";
      const lineH = Math.round(fs * 1.4);
      const shown = units.slice(0, visible);
      const boxL = ax - maxW / 2, boxR = ax + maxW / 2;

      // Both modes reduce to rows of units: line mode is one unit per row;
      // word mode wraps the visible words greedily into rows that fit maxW.
      type Row = Array<{ w: string; i: number }>;
      const rows: Row[] = [];
      if (mode === "line" && fit === "wrap") {
        // Each line wraps between its words inside maxW; its pieces keep the line's index, so emphasis follows.
        for (let r = 0; r < shown.length; r++) {
          let cur: Row = [];
          for (const w of shown[r].split(" ")) {
            const test = [...cur.map((o) => o.w), w].join(" ");
            if (cur.length && ctx.measureText(test).width > maxW) { rows.push(cur); cur = [{ w, i: r }]; }
            else cur.push({ w, i: r });
          }
          if (cur.length) rows.push(cur);
        }
      } else if (mode === "line") {
        for (let r = 0; r < shown.length; r++) rows.push([{ w: shown[r], i: r }]);
      } else {
        let cur: Row = [];
        for (let i = 0; i < shown.length; i++) {
          const test = [...cur.map((o) => o.w), shown[i]].join(" ");
          if (cur.length && ctx.measureText(test).width > maxW) { rows.push(cur); cur = [{ w: shown[i], i }]; }
          else cur.push({ w: shown[i], i });
        }
        if (cur.length) rows.push(cur);
      }

      const blockH = rows.length * lineH;
      const top = ay - blockH / 2;
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const rowW = ctx.measureText(row.map((o) => o.w).join(" ")).width;
        const cy = top + r * lineH + lineH / 2;
        let sx = align === "left" ? boxL : align === "right" ? boxR - rowW : ax - rowW / 2;
        ctx.textAlign = "left";
        for (const { w, i } of row) {
          ctx.fillStyle = colour(i);
          ctx.fillText(w, sx, cy);
          sx += ctx.measureText(`${w} `).width;
        }
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "hud-score",
    tier: "contrib",
    category: "text",
    description:
      "arcade HUD read-outs from the frame's labels: shooter = 1UP score, HI-SCORE and CREDIT (labels: score, hi-score, credits); versus = a centre timer and two names (labels: timer, left, right); the emphasised item inverts on loud frames",
    params: {
      layout: { type: "enum", values: ["shooter", "versus"], default: "shooter", desc: "shooter: labels are score, hi-score, credits; versus: labels are timer, left name, right name" },
      size: { type: "number", min: 0.02, max: 0.12, default: 0.05, desc: "text height, fraction of frame height (at least 10 px)" },
      captions: { type: "boolean", default: true, desc: "draw the fixed captions 1UP, HI-SCORE and CREDIT" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: on loud frames 1UP (or the timer) draws inverted; none: static" },
    },
    draw(ctx, d, f, l, p, x) {
      // Spec 027: values come only from labels, cut, never invented.
      const W = d.width, H = d.height;
      const label = (i: number, max: number) => (typeof f.labels?.[i] === "string" ? f.labels[i].replace(/\s+/g, " ").trim().slice(0, max) : "");
      const fs = Math.max(10, Math.round(num(l, "size", 0.05) * H));
      const loud = str(l, "drive", "level") === "level" && f.amplitude >= 0.6;
      const captions = l.captions !== false;
      ctx.textBaseline = "top";
      const put = (text: string, px: number, py: number, align: CanvasTextAlign, size: number, invert = false) => {
        if (!text) return;
        ctx.font = `${size}px ${x.font}`;
        ctx.textAlign = align;
        if (invert) {
          const w = Math.ceil(ctx.measureText(text).width), pad = Math.max(1, Math.round(size * 0.15));
          const left = align === "left" ? px : align === "right" ? px - w : px - w / 2;
          ctx.fillStyle = p.fg;
          ctx.fillRect(Math.round(left) - pad, Math.round(py) - pad, w + 2 * pad, size + 2 * pad);
          ctx.fillStyle = p.bg;
        } else ctx.fillStyle = p.fg;
        ctx.fillText(text, px, py);
      };
      if (str(l, "layout", "shooter") === "versus") {
        put(label(0, 3), W / 2, 0.04 * H, "center", fs * 2, loud);
        put(label(1, 12), 0.04 * W, 0.13 * H, "left", fs);
        put(label(2, 12), 0.96 * W, 0.13 * H, "right", fs);
      } else {
        const row2 = 0.04 * H + fs * 1.2;
        if (captions) { put("1UP", 0.06 * W, 0.04 * H, "left", fs, loud); put("HI-SCORE", W / 2, 0.04 * H, "center", fs); }
        put(label(0, 12), 0.06 * W, row2, "left", fs, loud && !captions);
        put(label(1, 12), W / 2, row2, "center", fs);
        const credits = label(2, 12);
        put(captions ? (credits ? `CREDIT ${credits}` : "CREDIT") : credits, 0.94 * W, 0.94 * H - fs, "right", fs);
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "ticker",
    tier: "contrib",
    category: "text",
    description:
      "a scrolling news ticker: the frame's labels joined by separators, scrolling right to left in one band; the item crossing the centre turns accent when the signal is loud (`led` scrolls dot-matrix text instead)",
    params: {
      speed: { type: "number", min: 0, max: 10, default: 2, desc: "scroll speed in tenths of the frame width per second (0 = still)" },
      band: { type: "boolean", default: true, desc: "draw the band: a background strip between two foreground rules" },
      position: { type: "enum", values: ["bottom", "top"], default: "bottom", desc: "where the band sits" },
      separator: { type: "enum", values: ["dot", "bar", "diamond"], default: "dot", desc: "the mark between items" },
    },
    draw(ctx, d, f, l, p, x) {
      // Text only from the frame's labels; the scroll is a closed form of time,
      // rounded to whole pixels, so any frame renders alone.
      const W = d.width, H = d.height;
      const fs = Math.max(12, Math.round(H * 0.05)), bh = Math.round(fs * 1.8), rule = Math.max(1, Math.round(fs / 12));
      const top = str(l, "position", "bottom") === "top" ? 0 : H - bh;
      if (l.band !== false) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, top, W, bh);
        ctx.fillStyle = p.fg; ctx.fillRect(0, top, W, rule); ctx.fillRect(0, top + bh - rule, W, rule);
      }
      const items = (f.labels ?? []).map((s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, 80) : "")).filter(Boolean).slice(0, 16);
      if (!items.length) return;
      ctx.font = `${fs}px ${x.font}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const gap = Math.round(fs * 1.5), cy = Math.round(top + bh / 2), mark = Math.max(2, Math.round(fs * 0.3));
      const widths = items.map((s) => Math.ceil(ctx.measureText(s).width));
      const cycle = widths.reduce((a, w) => a + w + gap, 0);
      const offset = Math.round((f.t * num(l, "speed", 2) * 0.1 * W) % cycle);
      const loud = f.amplitude >= 0.6, sep = str(l, "separator", "dot");
      let at = -offset;
      for (let k = 0; at < W && k < 400; k++) {
        const i = k % items.length, w = widths[i];
        if (at + w > 0) {
          ctx.fillStyle = loud && at <= W / 2 && W / 2 < at + w ? p.accent : p.fg;
          ctx.fillText(items[i], at, cy);
        }
        const sx = Math.round(at + w + gap / 2);
        ctx.fillStyle = p.fg;
        if (sep === "bar") { const bw = Math.max(1, Math.round(mark / 3)); ctx.fillRect(sx - Math.floor(bw / 2), cy - Math.round(fs * 0.4), bw, Math.round(fs * 0.8)); }
        else if (sep === "diamond") { ctx.beginPath(); ctx.moveTo(sx, cy - mark); ctx.lineTo(sx + mark, cy); ctx.lineTo(sx, cy + mark); ctx.lineTo(sx - mark, cy); ctx.closePath(); ctx.fill(); }
        else ctx.fillRect(sx - Math.floor(mark / 2), cy - Math.floor(mark / 2), mark, mark);
        at += w + gap;
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "quote-card",
    tier: "contrib",
    category: "text",
    description:
      "a centered quotation with an attribution line beneath it and an optional thin rule — the quote revealing word by word, the attribution appearing once it completes",
    params: {
      quote: { type: "string", maxLen: 400, default: "", desc: "the quotation — the spec carries its own words; the active label when empty" },
      attribution: { type: "string", maxLen: 120, default: "", desc: "the provenance line under the rule; omitted when empty" },
      reveal: { type: "boolean", default: true, desc: "reveal the quote word by word (false = always show the full card)" },
      framesPerUnit: { type: "number", min: 1, max: 600, default: 14, desc: "frames between words of the quote" },
      quoteSize: { type: "number", min: 10, max: 120, default: 40, desc: "quote font size in px" },
      attrSize: { type: "number", min: 10, max: 120, default: 26, desc: "attribution font size in px" },
      rule: { type: "boolean", default: true, desc: "thin rule between quote and attribution" },
      maxWidth: { type: "number", min: 0, max: 1, default: 0.75, desc: "wrap-box width, normalised" },
    },
    draw(ctx, d, f, l, p, x) {
      const quoteRaw = str(l, "quote", "") || (x.text ?? "").replace(/\s+/g, " ").trim();
      if (!quoteRaw.trim()) return;
      const attribution = str(l, "attribution", "").trim();
      const reveal = bool(l, "reveal");
      const fpu = Math.max(1, num(l, "framesPerUnit", 14));
      const quoteSize = Math.max(10, Math.min(120, Math.round(num(l, "quoteSize", 40))));
      const attrSize = Math.max(10, Math.min(120, Math.round(num(l, "attrSize", 26))));
      const showRule = bool(l, "rule") && !!attribution;
      const maxW = Math.max(0, num(l, "maxWidth", 0.75)) * d.width;

      const words = quoteRaw.replace(/\s+/g, " ").trim().split(" ");
      const visible = reveal ? Math.max(0, Math.min(words.length, Math.floor(f.index / fpu) + 1)) : words.length;
      if (visible <= 0) return;
      // The attribution appears once the quote has finished revealing.
      const attrVisible = !!attribution && (!reveal || f.index >= words.length * fpu);

      ctx.textBaseline = "middle";
      const quoteLineH = Math.round(quoteSize * 1.4);
      const attrLineH = Math.round(attrSize * 1.4);

      // Wrap the visible words of the quote.
      ctx.font = `${quoteSize}px ${x.font}`;
      const shown = words.slice(0, visible);
      const rows: string[] = [];
      let cur = "";
      for (const w of shown) {
        const t = cur ? `${cur} ${w}` : w;
        if (cur && ctx.measureText(t).width > maxW) { rows.push(cur); cur = w; } else cur = t;
      }
      if (cur) rows.push(cur);

      const ruleH = Math.max(10, quoteSize * 0.3);
      const gapH = Math.round(quoteSize * 0.6);
      const attrBlockH = attrVisible ? gapH + (showRule ? ruleH : 0) + gapH + attrLineH : 0;
      const quoteBlockH = rows.length * quoteLineH;
      const totalH = quoteBlockH + attrBlockH;
      const top = (d.height - totalH) / 2;
      const cx = d.width / 2;

      ctx.textAlign = "center";
      ctx.fillStyle = p.fg;
      for (let r = 0; r < rows.length; r++) {
        ctx.fillText(rows[r], cx, top + r * quoteLineH + quoteLineH / 2);
      }

      if (attrVisible) {
        let y = top + quoteBlockH;
        if (showRule) {
          y += gapH;
          ctx.strokeStyle = p.fg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - d.width * 0.12, y + ruleH / 2);
          ctx.lineTo(cx + d.width * 0.12, y + ruleH / 2);
          ctx.stroke();
          y += ruleH;
        }
        y += gapH;
        ctx.font = `${attrSize}px ${x.font}`;
        ctx.fillStyle = p.accent;
        ctx.fillText(attribution, cx, y + attrLineH / 2);
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    },
  },
  {
    type: "emitter",
    tier: "contrib",
    category: "geometry",
    description:
      "a seeded particle emitter: petals, sparks, dust, snow or embers spawn from an edge or the centre and fall, drift or burst on the signal — a stateless closed form, so any frame renders alone; opaque whole-pixel squares in pixel mode",
    params: {
      shape: { type: "enum", values: ["petal", "spark", "dust", "snow", "ember"], default: "dust", desc: "particle look" },
      source: { type: "enum", values: ["top", "bottom", "center", "left", "right", "point"], default: "top", desc: "where particles spawn; point = at x, y, falling in a cone of `spread`" },
      rate: { type: "number", min: 0, max: 200, default: 30, desc: "particles per second" },
      life: { type: "number", min: 0.2, max: 20, default: 4, desc: "particle lifetime in seconds" },
      speed: { type: "number", min: 0, max: 1, default: 0.1, desc: "emission speed in frame heights per second" },
      spread: { type: "number", min: 0, max: 180, default: 30, desc: "emission cone width in degrees" },
      gravity: { type: "number", min: -1, max: 1, default: 0.1, desc: "downward pull in frame heights per second squared (negative rises)" },
      burst: { type: "number", min: 0, max: 1, default: 0, desc: "energy threshold that doubles the density and flashes the source (0 = off)" },
      size: { type: "number", min: 1, max: 64, default: 6, desc: "particle size in px at 1080p" },
      x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "horizontal spawn point for source point, as a fraction of the frame" },
      y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "vertical spawn point for source point, as a fraction of the frame" },
      colour: { type: "enum", values: ["fg", "accent", "fg2"], default: "fg", desc: "the particles' palette role (fg2: roles.fg2 in creative mode, else mid grey)" },
    },
    draw(ctx, d, f, l, p, x) {
      const rate = num(l, "rate", 30);
      if (rate <= 0) return;
      const life = Math.max(0.2, num(l, "life", 4));
      const spreadRad = (num(l, "spread", 30) * Math.PI) / 180;
      const speed = num(l, "speed", 0.1) * d.height;
      const gravity = num(l, "gravity", 0.1) * d.height;
      const sizePx = Math.max(1, num(l, "size", 6) * (d.height / 1080));
      const shape = str(l, "shape", "dust");
      const burst = num(l, "burst", 0);

      // Stateless closed form (issue #69): particle i spawns at i / rate with
      // angle, speed, size and phase from a hash of (seed, i) — the schedule
      // never depends on energy history, so any frame renders alone.
      const particle = (i: number): number[] => {
        const rng = mulberry32(mixSeed(x.seed, i));
        return [rng(), rng(), rng(), rng(), rng()];
      };

      // Source point and base emission angle (centre sprays all around).
      const S: [number, number] =
        str(l, "source", "top") === "bottom" ? [d.width / 2, d.height]
        : str(l, "source", "top") === "center" ? [d.width / 2, d.height / 2]
        : str(l, "source", "top") === "left" ? [0, d.height / 2]
        : str(l, "source", "top") === "right" ? [d.width, d.height / 2]
        : str(l, "source", "top") === "point" ? [num(l, "x", 0.5) * d.width, num(l, "y", 0.5) * d.height]
        : [d.width / 2, 0];

      const centreSpray = str(l, "source", "top") === "center";
      const base = str(l, "source", "top") === "bottom" ? -Math.PI / 2 : str(l, "source", "top") === "left" ? 0 : str(l, "source", "top") === "right" ? Math.PI : Math.PI / 2;

      const t = f.t;
      const iMin = Math.max(0, Math.ceil((t - life) * rate));
      const iMax = Math.min(Math.floor(t * rate), iMin + 1500 - 1); // draw-op budget cap
      const active = iMax - iMin + 1;
      if (active <= 0) return;

      // Energy drives density: quiet frames render a fraction of the active
      // set (the newest particles, nearest the source); a burst crosses the
      // threshold and doubles it. reducedFlicker softens the swing.
      const burstOn = burst > 0 && f.energy >= burst;
      const swing = (0.25 + 0.75 * f.energy) * (burstOn ? 2 : 1) * (x.reducedFlicker ? 0.4 : 1);
      const visible = Math.min(active, Math.max(1, Math.ceil(active * swing)));
      const iFirst = iMax - visible + 1;

      const ink = str(l, "colour", "fg") === "accent" ? p.accent : str(l, "colour", "fg") === "fg2" ? secondTone(p) : p.fg;
      ctx.fillStyle = ink;
      ctx.strokeStyle = ink;
      for (let i = iFirst; i <= iMax; i++) {
        const [jA, jS, jZ, jP] = particle(i);
        const a = centreSpray ? (jA - 0.5) * TAU : base + (jA - 0.5) * spreadRad * 2;
        const sp = speed * (0.6 + 0.8 * jS);
        const age = t - i / rate;
        const px = S[0] + Math.cos(a) * sp * age;
        const py = S[1] + Math.sin(a) * sp * age + 0.5 * gravity * age * age;
        if (px < -sizePx * 2 || px > d.width + sizePx * 2 || py < -sizePx * 2 || py > d.height + sizePx * 2) continue;
        const sPx = sizePx * (0.7 + 0.6 * jZ);
        const phase = jP * TAU;
        let alpha = Math.max(0, Math.min(1, age * 8) * (1 - age / life));
        if (shape === "dust") alpha *= 0.6;
        if (shape === "ember") alpha *= 0.55 + 0.45 * Math.abs(Math.sin(phase * 5 + age * 9));
        if (x.pixel) {
          // Spec 026: an opaque whole-pixel square of the shape's size, drawn
          // only while the closed-form alpha is at least one half.
          if (alpha < 0.5) continue;
          const sway = shape === "snow" ? Math.sin(phase * 3 + age * 3) * sPx * 0.8 : 0;
          const dia = shape === "petal" ? sPx * 1.1 : shape === "spark" ? Math.max(1, sPx * 0.25) : shape === "dust" ? sPx * 0.6 : sPx * 0.68;
          const q = Math.max(1, Math.round(dia));
          ctx.globalAlpha = 1;
          ctx.fillRect(Math.round(px + sway - q / 2), Math.round(py - q / 2), q, q);
          continue;
        }
        ctx.globalAlpha = alpha;
        if (shape === "petal") {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a);
          ctx.scale(sPx * 0.55, sPx * 0.28);
          ctx.beginPath();
          ctx.arc(0, 0, 1, 0, TAU);
          ctx.restore();
          ctx.fill();
        } else if (shape === "spark") {
          ctx.lineWidth = Math.max(1, sPx * 0.25);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - Math.cos(a) * sPx * 2, py - Math.sin(a) * sPx * 2);
          ctx.stroke();
        } else {
          // dust / snow / ember: a dot; snow sways as it falls.
          const sway = shape === "snow" ? Math.sin(phase * 3 + age * 3) * sPx * 0.8 : 0;
          ctx.beginPath();
          ctx.arc(px + sway, py, sPx * (shape === "dust" ? 0.3 : 0.34), 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Burst flash: a one-frame accent ring at the source, a pure function of
      // the current frame's energy; reducedFlicker dims it.
      if (burstOn) {
        const k = (f.energy - burst) / (1 - burst + 1e-6);
        if (x.pixel) {
          if (Math.min(1, 0.25 + k) * (x.reducedFlicker ? 0.35 : 1) >= 0.5) {
            drawRingRaster(ctx, Math.round(S[0]), Math.round(S[1]), [{ r: (0.06 + 0.2 * k) * d.height, colour: p.accent }], Math.max(2, Math.round(sizePx * 0.3)));
          }
          return;
        }
        ctx.globalAlpha = Math.min(1, 0.25 + k) * (x.reducedFlicker ? 0.35 : 1);
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = Math.max(2, sizePx * 0.3);
        ctx.beginPath();
        ctx.arc(S[0], S[1], (0.06 + 0.2 * k) * d.height, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    },
  },
  {
    type: "figure",
    tier: "contrib",
    category: "structure",
    description:
      "minimal schematic human silhouettes in a row, cluster or split arrangement — stand, walk, sit, point, fallen or grouped — with a highlightable figure and staggered reveal, for thought-experiment staging",
    params: {
      count: { type: "number", min: 1, max: 12, default: 1, desc: "number of figures" },
      stance: { type: "enum", values: ["stand", "walk", "sit", "point", "fallen", "group", "wave", "cheer"], default: "stand", desc: "the stance every figure takes (group = a tight huddle; wave = one arm raised; cheer = both arms raised)" },
      arrangement: { type: "enum", values: ["row", "cluster", "split"], default: "row", desc: "row = evenly spaced, cluster = seeded jitter around centre, split = two groups left and right" },
      highlight: { type: "number", min: 0, max: 12, default: 0, desc: "1-based figure index drawn in the accent colour (0 = none)" },
      style: { type: "enum", values: ["solid", "outline"], default: "solid", desc: "solid silhouettes or outlines" },
      labels: { type: "boolean", default: true, desc: "draw the frame's labels beneath the figures (names from the signal)" },
      reveal: { type: "number", min: 0, max: 10, default: 0, desc: "seconds between figures appearing (0 = all shown immediately)" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "horizontal centre of the arrangement, as a fraction of the width" },
      y: { type: "number", min: 0, max: 1, default: 0.78, desc: "ground line the figures stand on, as a fraction of the height" },
      scale: { type: "number", min: 0.1, max: 1, default: 0.42, desc: "figure height as a fraction of the frame height" },
    },
    draw(ctx, d, f, l, p, x) {
      const count = Math.max(1, Math.min(12, Math.round(num(l, "count", 1))));
      const stance = str(l, "stance", "stand");
      const arrangement = str(l, "arrangement", "row");
      const highlight = Math.round(num(l, "highlight", 0));
      const solid = str(l, "style", "solid") === "solid";
      const showLabels = bool(l, "labels");
      const reveal = Math.max(0, num(l, "reveal", 0));
      const figH = num(l, "scale", 0.42) * d.height;
      const ground = num(l, "y", 0.78) * d.height;
      // Shifts the whole arrangement; exactly 0 at the default x of 0.5.
      const shift = (num(l, "x", 0.5) - 0.5) * d.width;
      const lw = Math.max(2, 0.02 * d.height);

      // Positions per arrangement, with seeded jitter and no array params.
      const rng = mulberry32(mixSeed(x.seed, count));
      const xs: number[] = [];
      for (let k = 0; k < count; k++) {
        if (arrangement === "split") {
          const half = k < Math.ceil(count / 2) ? 0 : 1;
          const inHalf = half === 0 ? k : k - Math.ceil(count / 2);
          const nHalf = half === 0 ? Math.ceil(count / 2) : count - Math.ceil(count / 2);
          xs.push((0.12 + (half * 0.5) + ((inHalf + 1) / (nHalf + 1)) * 0.36) * d.width);
        } else if (arrangement === "cluster" || stance === "group") {
          const spread = stance === "group" ? 0.035 : 0.06;
          xs.push((0.5 + (k - (count - 1) / 2) * spread + (rng() - 0.5) * 0.05) * d.width);
        } else {
          xs.push(((k + 1) / (count + 1)) * d.width);
        }
      }

      for (let k = 0; k < count; k++) {
        if (f.t < k * reveal) continue; // staggered appearance
        const colour = highlight === k + 1 ? p.accent : p.fg;
        const fx = xs[k] + shift;

        ctx.save();
        ctx.translate(fx, ground);
        if (stance === "walk") ctx.rotate(0.12);
        if (stance === "fallen") ctx.rotate(-Math.PI / 2);
        const H = stance === "sit" ? figH * 0.72 : figH;
        const r = 0.15 * H;
        const headCy = -(H - r);
        const shoulder = -(H - 2.6 * r);
        const bodyW = stance === "sit" ? 0.5 * H : 0.34 * H;
        const baseW = stance === "sit" ? 0.62 * H : 0.42 * H;

        ctx.fillStyle = solid ? colour : p.bg;
        ctx.strokeStyle = colour;
        ctx.lineWidth = lw;

        // Body: shoulders tapering to the ground.
        ctx.beginPath();
        ctx.moveTo(-bodyW / 2, shoulder);
        ctx.lineTo(bodyW / 2, shoulder);
        ctx.lineTo(baseW / 2, 0);
        ctx.lineTo(-baseW / 2, 0);
        ctx.closePath();
        if (solid) ctx.fill(); else { ctx.fill(); ctx.stroke(); }

        // Head.
        ctx.beginPath();
        ctx.arc(0, headCy, r, 0, TAU);
        if (solid) ctx.fill(); else { ctx.fillStyle = p.bg; ctx.fill(); ctx.stroke(); }

        // Point stance: one arm extended.
        if (stance === "point") {
          ctx.beginPath();
          ctx.moveTo(bodyW * 0.28, shoulder + 0.05 * H);
          ctx.lineTo(bodyW * 0.28 + 0.3 * H, shoulder + 0.02 * H);
          ctx.lineWidth = lw * 1.4;
          ctx.stroke();
          ctx.lineWidth = lw;
        } else if (stance === "wave" || stance === "cheer") {
          // Wave: the right arm raised. Cheer: both arms raised.
          ctx.lineWidth = lw * 1.4;
          ctx.lineCap = "round";
          for (const side of stance === "cheer" ? [-1, 1] : [1]) {
            ctx.beginPath();
            ctx.moveTo(side * bodyW * 0.36, shoulder + 0.04 * H);
            ctx.lineTo(side * (bodyW * 0.36 + 0.14 * H), shoulder - 0.26 * H);
            ctx.stroke();
          }
          ctx.lineCap = "butt";
          ctx.lineWidth = lw;
        }
        ctx.restore();

        // Labels beneath the figures, from the signal.
        if (showLabels && f.labels && f.labels[k]) {
          ctx.fillStyle = p.fg;
          ctx.font = `${Math.max(10, Math.round(0.055 * d.height))}px ${x.font}`;
          ctx.textAlign = "center";
          ctx.fillText(f.labels[k], fx, ground + 0.075 * d.height);
          ctx.textAlign = "left";
        }
      }
    },
  },
  {
    type: "data-bars",
    tier: "contrib",
    category: "structure",
    description:
      "a labelled bar chart of the caller's numbers: one bar per frame coord (its y is the value, 0..1, already scaled), named by the frame's labels in order; bars grow in on a frame schedule, staggered, then hold; one `highlight` bar in accent, a thin baseline, optional value ticks; without coords the bars show the spectrum",
    params: {
      orientation: { type: "enum", values: ["vertical", "horizontal"], default: "vertical", desc: "vertical: bars rise from a bottom baseline, labels below; horizontal: bars run right from a left baseline, labels beside" },
      count: { type: "number", min: 1, max: 32, default: 8, desc: "bars read from coords[0..count-1] (fewer when the frame has fewer coords)" },
      startFrame: { type: "number", min: 0, max: 100000, default: 0, desc: "frame on which the first bar starts to grow" },
      framesPerBar: { type: "number", min: 1, max: 120, default: 8, desc: "frames between one bar starting and the next" },
      growFrames: { type: "number", min: 1, max: 240, default: 18, desc: "frames one bar takes to grow to its value" },
      highlight: { type: "number", min: -1, max: 31, default: -1, desc: "index of the bar drawn in accent (from 0); -1 for none" },
      gap: { type: "number", min: 0, max: 0.8, default: 0.25, desc: "gap between bars, as a fraction of each bar's slot" },
      labels: { type: "boolean", default: true, desc: "draw labels[i] under (or beside) bar i, in the spec's font" },
      values: { type: "boolean", default: false, desc: "draw a small tick and the bar's percentage of full scale at its end" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "horizontal centre of the chart's box, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "vertical centre of the chart's box, as a fraction of the frame height" },
      w: { type: "number", min: 0, max: 1, default: 0.8, desc: "width of the chart's box, as a fraction of the frame width" },
      h: { type: "number", min: 0, max: 1, default: 0.7, desc: "height of the chart's box, as a fraction of the frame height" },
    },
    draw(ctx, d, f, l, p, x) {
      // Values from the frame only (no state across frames): coords' y in
      // order, else the spectrum sampled at `count` points, as line-chart does.
      const want = Math.max(1, Math.min(32, Math.round(num(l, "count", 8))));
      const unit = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
      const coords = f.coords && f.coords.length > 0 ? f.coords : null;
      const spec = f.spectrum;
      const n = coords ? Math.min(want, coords.length) : want;
      if (!coords && spec.length === 0) return;
      const values = Array.from({ length: n }, (_, i) =>
        coords ? unit(coords[i]?.y) : unit(spec[n === 1 ? 0 : Math.round((i * (spec.length - 1)) / (n - 1))]));
      const names = Array.from({ length: n }, (_, i) => {
        const s = l.labels !== false ? f.labels?.[i] : undefined;
        return typeof s === "string" ? s : "";
      });

      // The chart's box, then the bar area inside it after the label and value bands.
      const bw = num(l, "w", 0.8) * d.width, bh = num(l, "h", 0.7) * d.height;
      const bx = num(l, "x", 0.5) * d.width - bw / 2, by = num(l, "y", 0.5) * d.height - bh / 2;
      if (bw < 2 || bh < 2) return;
      const vertical = str(l, "orientation", "vertical") !== "horizontal";
      const showValues = l.values === true;
      const slot = (vertical ? bw : bh) / n;
      // Shipped fonts are monospace: a glyph is about 0.6 of the size wide.
      const fs = Math.max(8, Math.round(Math.min(28, bh * 0.08, vertical ? slot * 0.55 : slot * 0.7)));
      const cw = fs * 0.6;
      const hasNames = names.some((s) => s !== "");
      const longest = names.reduce((m, s) => Math.max(m, s.length), 0);
      const line = Math.max(1, Math.round(Math.min(d.width, d.height) / 180));
      let ax0: number, ax1: number, ay0: number, ay1: number; // bar area
      if (vertical) {
        ax0 = bx; ax1 = bx + bw;
        ay1 = by + bh - (hasNames ? Math.round(fs * 1.6) : 0);
        ay0 = by + (showValues ? Math.round(fs * 1.6) : 0);
      } else {
        const nameCol = hasNames ? Math.min(bw * 0.35, longest * cw + fs * 0.6) : 0;
        const valueCol = showValues ? Math.min(bw * 0.25, 4 * cw + fs * 1.2) : 0;
        ax0 = bx + nameCol; ax1 = bx + bw - valueCol;
        ay0 = by; ay1 = by + bh;
      }
      const length = vertical ? ay1 - ay0 : ax1 - ax0;
      if (length < 1) return;

      // Growth: bar i starts framesPerBar·i frames after startFrame and eases in over growFrames.
      const start = num(l, "startFrame", 0), per = Math.max(1, num(l, "framesPerBar", 8)), grow = Math.max(1, num(l, "growFrames", 18));
      const grown = (i: number) => { const t = Math.min(1, Math.max(0, (f.index - start - per * i) / grow)); return 1 - (1 - t) ** 3; };
      const hi = Math.round(num(l, "highlight", -1));
      const thick = Math.max(1, slot * (1 - Math.min(0.8, Math.max(0, num(l, "gap", 0.25)))));
      const truncate = (s: string, room: number) => { const k = Math.max(0, Math.floor(room / cw)); return s.length <= k ? s : s.slice(0, k); };

      ctx.save();
      ctx.font = `${fs}px ${x.font}`;
      for (let i = 0; i < n; i++) {
        const g = grown(i), v = values[i] * g, colour = i === hi ? p.accent : p.fg;
        const mid = (vertical ? ax0 : ay0) + slot * (i + 0.5);
        const s0 = Math.round(mid - thick / 2), s1 = Math.max(s0 + 1, Math.round(mid + thick / 2));
        const len = Math.round(v * length);
        ctx.fillStyle = colour;
        // Whole-pixel bars, so no edge blends.
        if (len > 0) {
          if (vertical) ctx.fillRect(s0, Math.round(ay1) - len, s1 - s0, len);
          else ctx.fillRect(Math.round(ax0), s0, len, s1 - s0);
        }
        if (showValues && g > 0) {
          const pct = `${Math.round(v * 100)}%`, tick = Math.max(3, Math.round(fs * 0.3));
          if (vertical) {
            const top = Math.round(ay1) - len;
            ctx.fillRect(Math.round(mid - tick), top - line - 2, 2 * tick, line);
            ctx.textAlign = "center"; ctx.textBaseline = "bottom";
            ctx.fillText(truncate(pct, slot), mid, top - line - 4);
          } else {
            const end = Math.round(ax0) + len;
            ctx.fillRect(end + 2, Math.round(mid - tick), line, 2 * tick);
            ctx.textAlign = "left"; ctx.textBaseline = "middle";
            ctx.fillText(pct, end + line + 5, mid);
          }
        }
        if (names[i] !== "") {
          if (vertical) {
            ctx.textAlign = "center"; ctx.textBaseline = "top";
            ctx.fillText(truncate(names[i], slot), mid, Math.round(ay1) + line + Math.round(fs * 0.3));
          } else {
            ctx.textAlign = "right"; ctx.textBaseline = "middle";
            ctx.fillText(truncate(names[i], ax0 - bx - fs * 0.6), Math.round(ax0) - Math.round(fs * 0.4), mid);
          }
        }
      }
      // The baseline: one thin foreground line at the bars' base.
      ctx.fillStyle = p.fg;
      if (vertical) ctx.fillRect(Math.round(ax0), Math.round(ay1), Math.round(ax1 - ax0), line);
      else ctx.fillRect(Math.round(ax0) - line, Math.round(ay0), line, Math.round(ay1 - ay0));
      ctx.restore();
    },
  },
  {
    type: "hypercube",
    tier: "contrib",
    category: "geometry",
    description:
      "the wireframe of an n-dimensional cube (dims 3-6: 2^n vertices, n·2^(n-1) edges) turning in one axis plane by frame time, projected with perspective one dimension at a time down to 2D; edges along the highest dimension can be drawn in accent to show how the shape is built",
    params: {
      dims: { type: "number", min: 3, max: 6, default: 4, desc: "the cube's dimension (whole number): 3 cube, 4 tesseract, up to 6" },
      plane: { type: "enum", values: ["xw", "yw", "zw", "xy", "xz", "yz", "wv"], default: "xw", desc: "the axis plane it turns in (axes x y z w v); an axis beyond `dims` falls back to the highest axis, and a plane that then collapses turns in the two highest axes" },
      speed: { type: "number", min: 0, max: 2, default: 0.25, desc: "turns per second in that plane, by frame time" },
      tilt: { type: "number", min: -1, max: 1, default: 0.35, desc: "a fixed tilt of the 3D shadow before the last projection, so it is never seen edge-on (0 = none)" },
      distance: { type: "number", min: 1.5, max: 8, default: 3, desc: "camera distance for the perspective at each projection step (lower = stronger perspective)" },
      size: { type: "number", min: 0.05, max: 1, default: 0.5, desc: "the shape's size, as a fraction of the frame height" },
      accentNew: { type: "boolean", default: true, desc: "draw the edges along the highest dimension in accent" },
      vertices: { type: "boolean", default: true, desc: "draw a dot at each vertex" },
      thickness: { type: "number", min: 0.5, max: 8, default: 2, desc: "line width in pixels" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "horizontal centre, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "vertical centre, as a fraction of the frame height" },
      drive: { type: "enum", values: ["none", "level"], default: "level", desc: "level: the signal's amplitude adds up to a quarter turn to the rotation, for music; none: frame time only" },
    },
    draw(ctx, d, f, l, p) {
      // A pure function of the frame: the angle comes from the frame's time and,
      // with drive level, its amplitude. No state is kept between frames.
      const n = Math.max(3, Math.min(6, Math.round(num(l, "dims", 4))));
      const AXES: Record<string, [number, number]> = { xw: [0, 3], yw: [1, 3], zw: [2, 3], xy: [0, 1], xz: [0, 2], yz: [1, 2], wv: [3, 4] };
      let [a, b] = AXES[str(l, "plane", "xw")] ?? AXES.xw;
      a = Math.min(a, n - 1); b = Math.min(b, n - 1);
      if (a === b) { a = n - 2; b = n - 1; }
      const amp = Number.isFinite(f.amplitude) ? Math.min(1, Math.max(0, f.amplitude)) : 0;
      const turns = num(l, "speed", 0.25) * (Number.isFinite(f.t) ? f.t : 0) + (str(l, "drive", "level") === "level" ? 0.25 * amp : 0);
      const ang = TAU * turns, ca = Math.cos(ang), sa = Math.sin(ang);
      const tilt = Math.min(1, Math.max(-1, num(l, "tilt", 0.35)));
      const t1 = tilt * (Math.PI / 2), t2 = tilt * (Math.PI / 3), c1 = Math.cos(t1), s1 = Math.sin(t1), c2 = Math.cos(t2), s2 = Math.sin(t2);
      const D = num(l, "distance", 3);
      // Perspective step: the unrotated cube's near face keeps scale 1, so no step
      // grows the shape; the denominator is floored so it never reaches zero.
      const persp = (c: number) => (D - 1) / Math.max(0.2, D - c);
      // A unit coordinate is 0.375 of `size` x height, so the default tesseract spans about `size` of the height.
      const R = num(l, "size", 0.5) * d.height * 0.375;
      const cx = num(l, "x", 0.5) * d.width, cy = num(l, "y", 0.5) * d.height;
      const count = 1 << n;
      const pts: Array<[number, number]> = [];
      const c = new Array<number>(n);
      for (let m = 0; m < count; m++) {
        for (let k = 0; k < n; k++) c[k] = (m >> k) & 1 ? 1 : -1;
        const u = c[a], v = c[b];
        c[a] = u * ca - v * sa; c[b] = u * sa + v * ca;
        // Down to 3D, one dimension at a time, highest first.
        for (let k = n - 1; k >= 3; k--) { const s = persp(c[k]); for (let j = 0; j < k; j++) c[j] *= s; }
        // The fixed view tilt (yz, then xz), then the last perspective step to 2D.
        let px = c[0], py = c[1] * c1 - c[2] * s1, pz = c[1] * s1 + c[2] * c1;
        const qx = px * c2 + pz * s2; pz = -px * s2 + pz * c2; px = qx;
        const s = persp(pz);
        pts.push([cx + px * s * R, cy - py * s * R]);
      }
      // Edges join vertices one bit apart; edges along the highest axis can go in accent.
      const accentNew = l.accentNew !== false;
      ctx.save();
      ctx.lineWidth = num(l, "thickness", 2); ctx.lineCap = "round"; ctx.lineJoin = "round";
      const stroke = (colour: string, along: (k: number) => boolean) => {
        ctx.strokeStyle = colour; ctx.beginPath();
        for (let m = 0; m < count; m++) for (let k = 0; k < n; k++) {
          if ((m >> k) & 1 || !along(k)) continue;
          const [x0, y0] = pts[m], [x1, y1] = pts[m | (1 << k)];
          ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        }
        ctx.stroke();
      };
      stroke(p.fg, (k) => !accentNew || k !== n - 1);
      if (accentNew) stroke(p.accent, (k) => k === n - 1);
      if (l.vertices !== false) {
        const r = Math.max(1.5, num(l, "thickness", 2) * 1.4);
        ctx.fillStyle = p.fg; ctx.beginPath();
        for (const [vx, vy] of pts) { ctx.moveTo(vx + r, vy); ctx.arc(vx, vy, r, 0, TAU); }
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    type: "stat-callout",
    tier: "contrib",
    category: "text",
    description:
      "one big number counting up from 0 to the active label's number (the text around it, such as % or a currency sign, drawn as its unit in accent), with a small caption line from the frame's second label; the shown value steps at most 4 times a second (2 with reducedFlicker) so the large digits never strobe, then holds (`text` shows a label without counting)",
    params: {
      duration: { type: "number", min: 0.2, max: 5, default: 1.5, desc: "seconds the count takes, from frame time 0; it then holds the label's value" },
      size: { type: "number", min: 0.1, max: 0.6, default: 0.3, desc: "height of the number, as a fraction of the frame height (smaller when the label would not fit the width)" },
      position: { type: "enum", values: ["center", "left", "right"], default: "center", desc: "horizontal placement of the number and its caption" },
      decimals: { type: "number", min: 0, max: 3, default: 0, desc: "digits shown after the decimal point (whole number)" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: a short accent meter under the number follows the signal level; none: no meter" },
      captionWidth: { type: "number", min: 0.2, max: 1, default: 0.88, desc: "width the caption wraps within, as a fraction of the frame width; a longer caption wraps to a second line and ends in … past that" },
    },
    draw(ctx, d, f, l, p, x) {
      // The number comes only from the active label; the count is a closed form
      // of frame time, so any frame renders alone.
      const raw = (x.text ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (!raw) return;
      const W = d.width, H = d.height;
      const m = /[-+]?\d[\d,]*(?:\.\d+)?/.exec(raw);
      const target = m ? Number(m[0].replace(/,/g, "")) : NaN;
      const counted = m !== null && Number.isFinite(target);
      const prefix = counted ? raw.slice(0, m.index) : "";
      const suffix = counted ? raw.slice(m.index + m[0].length) : "";
      const decimals = Math.max(0, Math.min(3, Math.round(num(l, "decimals", 0))));
      let numberText = raw, finalText = raw;
      if (counted) {
        // Flash safety: the shown value changes on a fixed step grid, at most 4
        // times a second (2 with reducedFlicker), so a large digit's pixels
        // switch at most twice (once) per second, under the 3-flashes rule.
        const hz = x.reducedFlicker ? 2 : 4;
        const stepped = Math.ceil(Math.max(0, f.t) * hz - 1e-9) / hz;
        const k = Math.min(1, stepped / Math.max(0.2, num(l, "duration", 1.5)));
        finalText = target.toFixed(decimals);
        // Pad to the final width so the layout never moves while it counts.
        numberText = (target * (1 - (1 - k) ** 3)).toFixed(decimals).padStart(finalText.length, " ");
      }
      let fs = Math.max(10, Math.round(num(l, "size", 0.3) * H));
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = `${fs}px ${x.font}`;
      const full = prefix + finalText + suffix;
      const fullW = ctx.measureText(full).width;
      if (fullW > W * 0.9) { fs = Math.max(8, Math.floor((fs * W * 0.9) / fullW)); ctx.font = `${fs}px ${x.font}`; }
      const preW = ctx.measureText(prefix).width, numW = ctx.measureText(finalText).width;
      const width = ctx.measureText(full).width;
      const caption = typeof f.labels?.[1] === "string" ? f.labels[1].replace(/\s+/g, " ").trim() : "";
      const cfs = Math.max(10, Math.round(fs * 0.28));
      const meter = str(l, "drive", "level") === "level" && counted;
      const rule = Math.max(2, Math.round(fs * 0.06));
      // The caption wraps at word boundaries within captionWidth, at most two lines; one that fits is one line, as before.
      const room = Math.max(1, Math.floor((W * Math.max(0.2, num(l, "captionWidth", 0.88))) / (cfs * 0.6)));
      const capLines: string[] = [];
      if (caption.length <= room) { if (caption) capLines.push(caption); }
      else {
        let line = "";
        const words = caption.split(" ");
        let k = 0;
        for (; k < words.length; k++) {
          const next = line ? `${line} ${words[k]}` : words[k];
          if (next.length > room && line) break;
          line = next;
        }
        capLines.push(line.slice(0, room));
        const rest = words.slice(k).join(" ");
        if (rest) capLines.push(rest.length <= room ? rest : `${rest.slice(0, Math.max(1, room - 1)).trimEnd()}…`);
      }
      const capLineH = Math.round(cfs * 1.25);
      const blockH = fs + (meter ? Math.round(fs * 0.2) + rule : 0) + (capLines.length ? Math.round(cfs * 0.6) + cfs + (capLines.length - 1) * capLineH : 0);
      const position = str(l, "position", "center");
      const left = position === "left" ? W * 0.06 : position === "right" ? W * 0.94 - width : (W - width) / 2;
      const top = (H - blockH) / 2;
      const cy = top + fs / 2;
      if (prefix) { ctx.fillStyle = p.accent; ctx.fillText(prefix, left, cy); }
      ctx.fillStyle = p.fg;
      ctx.fillText(numberText, left + preW, cy);
      if (suffix) { ctx.fillStyle = p.accent; ctx.fillText(suffix, left + preW + numW, cy); }
      let y = top + fs;
      if (meter) {
        y += Math.round(fs * 0.2);
        const len = Math.round(numW * Math.min(1, Math.max(0, f.amplitude)));
        ctx.fillStyle = p.accent;
        if (len > 0) ctx.fillRect(Math.round(left + preW), Math.round(y), len, rule);
        y += rule;
      }
      if (capLines.length) {
        y += Math.round(cfs * 0.6);
        ctx.font = `${cfs}px ${x.font}`;
        ctx.textAlign = position === "left" ? "left" : position === "right" ? "right" : "center";
        const ax = position === "left" ? left : position === "right" ? left + width : W / 2;
        ctx.fillStyle = p.fg;
        capLines.forEach((text, i) => ctx.fillText(text, ax, y + cfs / 2 + i * capLineH));
      }
      ctx.restore();
    },
  },
  {
    type: "timeline",
    tier: "contrib",
    category: "structure",
    description:
      "a horizontal timeline: an axis with event ticks named by the frame's labels (event i at coords[i].x along the axis when given, else evenly spaced) and a playhead that advances with frame time; the elapsed part of the axis is thick, and the event the playhead passed last is drawn in accent",
    params: {
      events: { type: "number", min: 1, max: 12, default: 5, desc: "how many events to place (whole number); event i is named by labels[i]" },
      progress: { type: "number", min: 0, max: 1, default: 0, desc: "added to the clock-driven playhead, as a fraction of the axis; bind it to move the playhead by a signal" },
      period: { type: "number", min: 0, max: 600, default: 10, desc: "seconds for the playhead to cross the axis, then it starts again; 0 = no clock, the playhead sits at progress" },
      y: { type: "number", min: 0, max: 1, default: 0.6, desc: "height of the axis, as a fraction of the frame height" },
      labels: { type: "boolean", default: true, desc: "draw labels[i] at event i, alternating below and above the axis" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the playhead marker grows with the signal level; none: a fixed size" },
    },
    draw(ctx, d, f, l, p, x) {
      // Events and names from the frame only; the playhead is a closed form of
      // frame time and `progress`, so any frame renders alone.
      const W = d.width, H = d.height;
      const n = Math.max(1, Math.min(12, Math.round(num(l, "events", 5))));
      const unit = (v: number) => Math.min(1, Math.max(0, v));
      const at = Array.from({ length: n }, (_, i) => {
        const c = f.coords?.[i];
        return c && typeof c.x === "number" && Number.isFinite(c.x) ? unit(c.x) : (i + 0.5) / n;
      });
      const period = num(l, "period", 10), progress = num(l, "progress", 0);
      const head = period > 0 ? (((f.t / period + progress) % 1) + 1) % 1 : unit(progress);
      let current = -1;
      for (let i = 0; i < n; i++) if (at[i] <= head && (current < 0 || at[i] > at[current])) current = i;
      const ax0 = Math.round(W * 0.06), ax1 = Math.round(W * 0.94), len = ax1 - ax0;
      const Y = Math.round(num(l, "y", 0.6) * H);
      const lw = Math.max(1, Math.round(Math.min(W, H) / 180));
      const fs = Math.max(10, Math.round(H * 0.035));
      const px = (v: number) => Math.round(ax0 + v * len);
      const hx = px(head);
      ctx.save();
      // The axis: thin ahead of the playhead, thick behind it.
      ctx.fillStyle = p.fg;
      ctx.fillRect(ax0, Y - Math.floor(lw / 2), len, lw);
      if (hx > ax0) ctx.fillRect(ax0, Y - lw - Math.floor(lw / 2), hx - ax0, lw * 3);
      // Ticks: passed events full height, future ones half; the current one accent and taller.
      const tick = Math.max(4, Math.round(fs * 0.6));
      for (let i = 0; i < n; i++) {
        const tx = px(at[i]), h = i === current ? tick * 2 : at[i] <= head ? tick : Math.round(tick / 2);
        ctx.fillStyle = i === current ? p.accent : p.fg;
        ctx.fillRect(tx - lw, Y - h, lw * 2, h * 2);
      }
      if (l.labels !== false) {
        ctx.font = `${fs}px ${x.font}`;
        ctx.textAlign = "center";
        const room = Math.max(1, Math.floor(((2 * len) / n - fs) / (fs * 0.6)));
        for (let i = 0; i < n; i++) {
          const s = f.labels?.[i];
          if (typeof s !== "string") continue;
          const text = s.replace(/\s+/g, " ").trim().slice(0, room);
          if (!text) continue;
          const below = i % 2 === 0;
          ctx.textBaseline = below ? "top" : "bottom";
          ctx.fillStyle = i === current ? p.accent : p.fg;
          ctx.fillText(text, px(at[i]), below ? Y + tick * 2 + lw * 2 : Y - tick * 2 - lw * 2);
        }
      }
      // The playhead: a diamond on the axis, sized by the level under drive level.
      const level = str(l, "drive", "level") === "level" ? 0.6 + 0.8 * unit(f.amplitude) : 1;
      const r = Math.max(3, fs * 0.45 * level);
      ctx.fillStyle = p.fg;
      ctx.beginPath();
      ctx.moveTo(hx, Y - r); ctx.lineTo(hx + r, Y); ctx.lineTo(hx, Y + r); ctx.lineTo(hx - r, Y); ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },
  {
    type: "table-reveal",
    tier: "contrib",
    category: "text",
    description:
      "a small table of text: row i is the frame's labels[i] split on `|` into cells, revealed one row at a time on a schedule of frame time and then held; the newest row is the current one, drawn in accent with a marker at its left, and hairlines separate the rows",
    params: {
      cols: { type: "number", min: 1, max: 6, default: 3, desc: "columns (whole number); a row's cells past this are dropped" },
      rows: { type: "number", min: 1, max: 8, default: 4, desc: "most rows (whole number), read from labels[0..rows-1]" },
      interval: { type: "number", min: 0.1, max: 3, default: 0.6, desc: "seconds between one row appearing and the next, from frame time 0" },
      rules: { type: "boolean", default: true, desc: "hairlines under the revealed rows" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the current row's marker lengthens with the signal level; none: a fixed marker" },
      x: { type: "number", min: 0, max: 1, default: 0.08, desc: "the table's left edge, as a fraction of the frame width (the current-row marker sits in the margin left of it)" },
      w: { type: "number", min: 0.1, max: 1, default: 0.84, desc: "the table's width, as a fraction of the frame width (never past the right edge)" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "the table's vertical centre, as a fraction of the frame height" },
      h: { type: "number", min: 0.1, max: 1, default: 0.84, desc: "the most height the rows share, as a fraction of the frame height (a row is never taller than 0.12 of it)" },
      fontSize: { type: "number", min: 0, max: 96, default: 0, desc: "cell font size in px at 1080p, scaled with the frame height; 0 = automatic (from the row height and column width). A cell too long for its column ends in …" },
    },
    draw(ctx, d, f, l, p, x) {
      // Cells from the frame only; the reveal is a closed form of frame time.
      const W = d.width, H = d.height;
      const cols = Math.max(1, Math.min(6, Math.round(num(l, "cols", 3))));
      const maxRows = Math.max(1, Math.min(8, Math.round(num(l, "rows", 4))));
      const source = f.labels && f.labels.length > 0 ? f.labels : typeof x.text === "string" ? [x.text] : [];
      const data = source.slice(0, maxRows).map((s) =>
        (typeof s === "string" ? s : "").split("|").map((c) => c.replace(/\s+/g, " ").trim()).slice(0, cols));
      const n = data.length;
      if (n === 0) return;
      const interval = Math.max(0.1, num(l, "interval", 0.6));
      const shown = Math.min(n, Math.floor(Math.max(0, f.t) / interval + 1e-9) + 1);
      const current = shown - 1;
      // The whole table's box is laid out for every row, so rows never move as they appear.
      const tx = Math.min(1, Math.max(0, num(l, "x", 0.08)));
      const x0 = Math.round(W * tx), x1 = Math.min(W, Math.round(W * (tx + Math.max(0.1, num(l, "w", 0.84)))));
      const rowH = Math.max(12, Math.min(Math.round(H * 0.12), Math.floor((H * Math.max(0.1, num(l, "h", 0.84))) / n)));
      const top = Math.round(H * num(l, "y", 0.5) - (rowH * n) / 2);
      const colW = (x1 - x0) / cols;
      const fsSet = num(l, "fontSize", 0);
      const fs = fsSet > 0 ? Math.max(8, Math.round((fsSet * H) / 1080)) : Math.max(8, Math.round(Math.min(rowH * 0.5, colW / 4)));
      const room = Math.max(1, Math.floor((colW - fs * 0.6) / (fs * 0.6)));
      const cell = (s: string) => (s.length <= room ? s : room > 1 ? `${s.slice(0, room - 1).trimEnd()}…` : s.slice(0, 1));
      const lw = Math.max(1, Math.round(Math.min(W, H) / 360));
      ctx.save();
      ctx.font = `${fs}px ${x.font}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let r = 0; r < shown; r++) {
        const cy = top + r * rowH + rowH / 2;
        ctx.fillStyle = r === current ? p.accent : p.fg;
        for (let c = 0; c < data[r].length; c++) {
          const text = cell(data[r][c]);
          if (text) ctx.fillText(text, x0 + c * colW, cy);
        }
        if (l.rules !== false) { ctx.fillStyle = p.fg; ctx.fillRect(x0, top + (r + 1) * rowH - lw, x1 - x0, lw); }
      }
      // The current row's marker, in the margin left of the table.
      const level = str(l, "drive", "level") === "level" ? 0.3 + 0.7 * Math.min(1, Math.max(0, f.amplitude)) : 1;
      const mw = Math.max(2, Math.round(W * 0.05 * level)), mh = Math.max(2, Math.round(rowH * 0.4));
      ctx.fillStyle = p.fg;
      ctx.fillRect(x0 - Math.round(W * 0.015) - mw, Math.round(top + current * rowH + (rowH - mh) / 2), mw, mh);
      ctx.restore();
    },
  },
  {
    type: "lower-third",
    tier: "contrib",
    category: "text",
    description:
      "a broadcast lower-third from the active label `Name | Title`: a name line over a smaller title line, sliding in from its side at frame time 0, holding, then sliding out, once; an accent rule (or a solid accent panel behind the name) marks it (`caption` is a centred subtitle box without this two-tier layout or motion)",
    params: {
      hold: { type: "number", min: 1, max: 10, default: 4, desc: "seconds held on screen between the 0.4 s slide in and the 0.4 s slide out" },
      side: { type: "enum", values: ["left", "right"], default: "left", desc: "which side it sits on and slides in from" },
      bar: { type: "enum", values: ["solid", "line", "none"], default: "line", desc: "solid: the name on an accent panel, in the background colour, with the rule under it; line: an accent rule under the name; none: text only" },
      y: { type: "number", min: 0.5, max: 0.95, default: 0.82, desc: "vertical centre of the block, as a fraction of the frame height" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the rule lengthens with the signal level; none: a full-length rule" },
    },
    draw(ctx, d, f, l, p, x) {
      // Text from the active label only; the slide is a closed form of frame time.
      const raw = (x.text ?? "").replace(/\s+/g, " ").trim();
      if (!raw) return;
      const bar = raw.indexOf("|");
      const name = (bar < 0 ? raw : raw.slice(0, bar)).trim();
      const title = bar < 0 ? "" : raw.slice(bar + 1).replace(/\|/g, " ").trim();
      if (!name && !title) return;
      const SLIDE = 0.4, hold = Math.max(1, num(l, "hold", 4)), t = f.t;
      if (t <= 0 || t >= SLIDE * 2 + hold) return;
      const k = t < SLIDE ? 1 - (1 - t / SLIDE) ** 3 : t <= SLIDE + hold ? 1 : 1 - ((t - SLIDE - hold) / SLIDE) ** 3;
      const W = d.width, H = d.height;
      const fsName = Math.max(12, Math.round(H * 0.06)), fsTitle = Math.max(10, Math.round(fsName * 0.62));
      const fit = (s: string, fs: number) => s.slice(0, Math.max(1, Math.floor((W * 0.6) / (fs * 0.6))));
      const nameText = fit(name, fsName), titleText = fit(title, fsTitle);
      const style = str(l, "bar", "line"), right = str(l, "side", "left") === "right";
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.font = `${fsName}px ${x.font}`;
      const nameW = Math.ceil(ctx.measureText(nameText).width);
      ctx.font = `${fsTitle}px ${x.font}`;
      const titleW = Math.ceil(ctx.measureText(titleText).width);
      const pad = style === "solid" ? Math.round(fsName * 0.35) : 0;
      const nameH = Math.round(fsName * 1.4), titleH = titleText ? Math.round(fsTitle * 1.5) : 0;
      const ruleH = style === "none" ? 0 : Math.max(2, Math.round(fsName * 0.08));
      const gap = ruleH ? Math.round(fsName * 0.15) : 0;
      const blockW = Math.max(nameW + pad * 2, titleW, 1);
      const blockH = nameH + gap + ruleH + titleH;
      const margin = Math.round(W * 0.05);
      // Slide from beyond the near edge: offset is the block's width plus the margin.
      const shift = Math.round((1 - k) * (blockW + margin + 2));
      const left = right ? W - margin - blockW + shift : margin - shift;
      const top = Math.round(num(l, "y", 0.82) * H - blockH / 2);
      const edge = (w: number) => (right ? left + blockW - w : left);
      if (style === "solid") { ctx.fillStyle = p.accent; ctx.fillRect(edge(nameW + pad * 2), top, nameW + pad * 2, nameH); }
      ctx.font = `${fsName}px ${x.font}`;
      ctx.textAlign = "left";
      ctx.fillStyle = style === "solid" ? p.bg : p.fg;
      ctx.fillText(nameText, edge(nameW + pad * 2) + pad, top + nameH / 2);
      if (ruleH) {
        const full = Math.max(nameW + pad * 2, titleW);
        const ruleW = Math.max(2, Math.round(full * (str(l, "drive", "level") === "level" ? 0.35 + 0.65 * Math.min(1, Math.max(0, f.amplitude)) : 1)));
        ctx.fillStyle = p.accent;
        ctx.fillRect(edge(ruleW), top + nameH + gap, ruleW, ruleH);
      }
      if (titleText) {
        ctx.font = `${fsTitle}px ${x.font}`;
        ctx.fillStyle = p.fg;
        ctx.fillText(titleText, edge(titleW), top + nameH + gap + ruleH + titleH / 2);
      }
      ctx.restore();
    },
  },
  {
    type: "speed-lines",
    tier: "contrib",
    category: "motion",
    description:
      "manga speed lines: tapered lines running in from beyond the frame edge toward a focus point, leaving a clear centre (radial), or tapered parallel streaks at an angle with a clear band through the focus (parallel); the signal level sets how many lines show and how far they reach, and their length jitters every frame (held still with reducedFlicker)",
    params: {
      mode: { type: "enum", values: ["radial", "parallel"], default: "radial", desc: "radial: lines converge on the focus; parallel: streaks along `angle`" },
      count: { type: "number", min: 8, max: 200, default: 60, desc: "lines (whole number); the signal level shows 35% to 100% of them" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "focus x, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.5, desc: "focus y, as a fraction of the frame height" },
      inner: { type: "number", min: 0, max: 0.8, default: 0.35, desc: "clear radius around the focus (radial) or half-width of the clear band (parallel), as a fraction of half the shorter frame side" },
      angle: { type: "number", min: 0, max: 360, default: 0, desc: "direction of the parallel streaks in degrees (0 = horizontal); radial ignores it" },
    },
    draw(ctx, d, f, l, p, x) {
      // Each line's angle, width, reach and rank come from a hash of (seed, line),
      // so the set is stable; only the length jitter is per frame, and
      // reducedFlicker drops it. Any frame renders alone.
      const W = d.width, H = d.height;
      const n = Math.max(8, Math.min(200, Math.round(num(l, "count", 60))));
      const cx = num(l, "x", 0.5) * W, cy = num(l, "y", 0.5) * H;
      const clear = num(l, "inner", 0.35) * Math.min(W, H) * 0.5;
      const level = Math.min(1, Math.max(0, f.amplitude));
      const share = 0.35 + 0.65 * level;
      const line = (i: number) => { const r = mulberry32(mixSeed(x.seed, 0x5ead + i)); return [r(), r(), r(), r(), r()]; };
      const jitter = (i: number) => (x.reducedFlicker ? 0 : mulberry32(mixSeed(mixSeed(x.seed, f.index), 0x5ead + i))() - 0.5);
      ctx.save();
      ctx.fillStyle = p.fg;
      ctx.beginPath();
      if (str(l, "mode", "radial") === "parallel") {
        const a = (num(l, "angle", 0) * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
        // The frame's extent along and across the streaks, measured from the focus.
        const corners = [[0, 0], [W, 0], [0, H], [W, H]].map(([qx, qy]) => [(qx - cx) * ux + (qy - cy) * uy, (qx - cx) * vx + (qy - cy) * vy]);
        const s0 = Math.min(...corners.map((c) => c[0])) - 2, s1 = Math.max(...corners.map((c) => c[0])) + 2;
        const o0 = Math.min(...corners.map((c) => c[1])), o1 = Math.max(...corners.map((c) => c[1]));
        const slot = (o1 - o0) / n;
        for (let i = 0; i < n; i++) {
          const [jo, jw, jl, jr, js] = line(i);
          if (jr >= share) continue;
          const o = o0 + (i + 0.5 + 0.8 * (jo - 0.5)) * slot;
          if (Math.abs(o) < clear) continue;
          const span = s1 - s0;
          const length = Math.max(2, span * (0.2 + 0.45 * jl) * (0.5 + 0.5 * level) * (1 + 0.3 * jitter(i)));
          const start = s0 + (span - length) * js, end = start + length;
          const half = Math.max(0.5, slot * (0.12 + 0.2 * jw));
          ctx.moveTo(cx + ux * start + vx * (o - half), cy + uy * start + vy * (o - half));
          ctx.lineTo(cx + ux * start + vx * (o + half), cy + uy * start + vy * (o + half));
          ctx.lineTo(cx + ux * end + vx * o, cy + uy * end + vy * o);
          ctx.closePath();
        }
      } else {
        const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([qx, qy]) => Math.hypot(qx - cx, qy - cy))) + 2;
        const room = Math.max(1, far - clear);
        for (let i = 0; i < n; i++) {
          const [ja, jw, jl, jr] = line(i);
          if (jr >= share) continue;
          const a = ((i + 0.8 * (ja - 0.5)) / n) * TAU;
          const ux = Math.cos(a), uy = Math.sin(a);
          // Louder lines reach closer to the clear centre.
          const tip = Math.min(far - 1, Math.max(clear, clear + room * (0.55 * (1 - level) + 0.3 * jl + 0.15 * jitter(i) * (0.3 + 0.7 * level))));
          const half = Math.max(0.5, ((TAU * far) / n) * (0.06 + 0.11 * jw));
          ctx.moveTo(cx + ux * far - uy * half, cy + uy * far + ux * half);
          ctx.lineTo(cx + ux * far + uy * half, cy + uy * far - ux * half);
          ctx.lineTo(cx + ux * tip, cy + uy * tip);
          ctx.closePath();
        }
      }
      ctx.fill();
      ctx.restore();
    },
  },
  {
    type: "bullet-list",
    tier: "contrib",
    category: "text",
    description:
      "a slide's bullet points: the layer's `items` split on `|` (or the frame's labels when empty), each with a marker and text wrapped within a set width, fading in one at a time on a frame schedule and then held; the newest item is drawn in accent and earlier ones can dim; lines that would pass the bottom of the frame are not drawn",
    params: {
      items: { type: "string", maxLen: 600, default: "", example: "first point|a second point long enough to wrap onto another line|third", desc: "the bullets, separated by |, at most 8 (each trimmed, empty ones dropped); empty means the frame's labels, one item each" },
      marker: { type: "enum", values: ["dot", "dash", "number", "check", "none"], default: "dot", desc: "the marker before each item: dot, dash, number (1., 2., ...), a drawn check mark, or none" },
      startFrame: { type: "number", min: 0, max: 100000, default: 0, desc: "frame the first item starts to appear" },
      framesPerItem: { type: "number", min: 1, max: 600, default: 30, desc: "frames between one item starting to appear and the next" },
      fadeFrames: { type: "number", min: 1, max: 60, default: 8, desc: "frames an item takes to fade in (1 = appears at once)" },
      past: { type: "enum", values: ["keep", "dim"], default: "keep", desc: "earlier items once a newer one appears: keep them in fg, or dim them to 45% fg" },
      fontSize: { type: "number", min: 12, max: 96, default: 36, desc: "font size in px at 1080p, scaled with the frame height" },
      lineGap: { type: "number", min: 1, max: 3, default: 1.5, desc: "line height as a multiple of the font size" },
      x: { type: "number", min: 0, max: 1, default: 0.1, desc: "the block's left edge, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.3, desc: "the block's top edge, as a fraction of the frame height" },
      w: { type: "number", min: 0.1, max: 0.9, default: 0.8, desc: "wrap width (marker included), as a fraction of the frame width; never past the frame's right edge" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the newest item's marker grows with the signal level; none: fixed markers" },
    },
    draw(ctx, d, f, l, p, x) {
      // Items from the layer or the frame's labels; the reveal is a closed form
      // of the frame index, and the whole block is laid out for every item, so
      // nothing moves as items appear. Items only fade in: no large area toggles.
      const W = d.width, H = d.height;
      const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
      const own = str(l, "items", "");
      const source: unknown[] = own.trim() ? own.split("|") : f.labels && f.labels.length > 0 ? f.labels : [x.text ?? ""];
      const items = source.map(clean).filter(Boolean).slice(0, 8);
      const n = items.length;
      if (n === 0) return;
      const start = num(l, "startFrame", 0);
      const fpi = Math.max(1, num(l, "framesPerItem", 30));
      const fade = Math.max(1, Math.round(num(l, "fadeFrames", 8)));
      const since = f.index - start;
      if (since < 0) return;
      const shown = Math.min(n, Math.floor(since / fpi) + 1);
      const newest = shown - 1;

      const fs = Math.max(4, Math.round((Math.max(12, Math.min(96, num(l, "fontSize", 36))) * H) / 1080));
      const lh = fs * Math.max(1, Math.min(3, num(l, "lineGap", 1.5)));
      const itemGap = fs * 0.5;
      const x0 = num(l, "x", 0.1) * W, y0 = num(l, "y", 0.3) * H;
      const boxW = Math.min(num(l, "w", 0.8) * W, W - x0);
      const marker = str(l, "marker", "dot");
      const dim = str(l, "past", "keep") === "dim";
      ctx.save();
      ctx.font = `${fs}px ${x.font}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const markW = marker === "none" ? 0 : marker === "number" ? ctx.measureText(`${n}.`).width + fs * 0.5 : fs * 1.1;
      const textW = boxW - markW;
      if (textW < fs) { ctx.restore(); return; }

      // Greedy word wrap; a word wider than the line is broken by characters.
      const wrap = (s: string): string[] => {
        const lines: string[] = [];
        let cur = "";
        for (const word of s.split(" ")) {
          const test = cur ? `${cur} ${word}` : word;
          if (ctx.measureText(test).width <= textW) { cur = test; continue; }
          if (cur) lines.push(cur);
          let piece = "";
          for (const ch of word) {
            if (piece && ctx.measureText(piece + ch).width > textW) { lines.push(piece); piece = ""; }
            piece += ch;
          }
          cur = piece;
        }
        if (cur) lines.push(cur);
        return lines;
      };

      const grow = str(l, "drive", "level") === "level" ? 0.55 + 0.45 * Math.min(1, Math.max(0, f.amplitude)) : 1;
      let top = y0;
      for (let i = 0; i < n; i++) {
        const lines = wrap(items[i]);
        const alpha = i < shown ? Math.min(1, (since - i * fpi + 1) / fade) * (dim && i < newest ? 0.45 : 1) : 0;
        const colour = i === newest ? p.accent : p.fg;
        let fits = true;
        for (let j = 0; j < lines.length; j++) {
          // Stop rather than overflow: a line that would pass the bottom is not drawn, nor anything after it.
          if (top + lh > H + 1e-6) { fits = false; break; }
          const cy = top + lh / 2;
          if (alpha > 0) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = colour;
            ctx.strokeStyle = colour;
            if (j === 0 && marker !== "none") {
              const m = i === newest ? grow : 1;
              if (marker === "dot") {
                ctx.beginPath();
                ctx.arc(x0 + fs * 0.3, cy, Math.max(0.75, fs * 0.16 * m), 0, TAU);
                ctx.fill();
              } else if (marker === "dash") {
                const dh = Math.max(1, fs * 0.1);
                ctx.fillRect(x0, cy - dh / 2, Math.max(1, fs * 0.6 * m), dh);
              } else if (marker === "check") {
                const b = fs * 0.6 * m;
                ctx.lineWidth = Math.max(1, fs * 0.12);
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(x0, cy);
                ctx.lineTo(x0 + b * 0.35, cy + b * 0.35);
                ctx.lineTo(x0 + b, cy - b * 0.45);
                ctx.stroke();
              } else {
                ctx.font = `${Math.max(4, Math.round(fs * m))}px ${x.font}`;
                ctx.textAlign = "right";
                ctx.fillText(`${i + 1}.`, x0 + markW - fs * 0.5, cy);
                ctx.font = `${fs}px ${x.font}`;
                ctx.textAlign = "left";
              }
            }
            ctx.fillText(lines[j], x0 + markW, cy);
          }
          top += lh;
        }
        if (!fits) break;
        top += itemGap;
      }
      ctx.restore();
    },
  },
  {
    type: "code-block",
    tier: "contrib",
    category: "text",
    description:
      "a block of monospaced code: the layer's `code` split into lines on \\n (or the frame's labels, one line each, when empty), revealed one line at a time on a frame schedule or all at once, with an optional line-number gutter and one line or a range marked by an accent bar and tint; lines never wrap: a long line is clipped with … at the block's width, and lines past the frame's bottom are not drawn",
    params: {
      code: { type: "string", maxLen: 1200, default: "", example: "function add(a, b) {\\n  return a + b;\\n}\\n\\nconst total = add(2, 3) + aVeryLongIdentifierThatRunsPastTheRightEdgeOfTheBlock;", desc: "the code, lines separated by \\n (in JSON write \\\\n: validation turns real line breaks into spaces), at most 24 lines, a tab drawn as 4 spaces; empty means the frame's labels, one line each" },
      startFrame: { type: "number", min: 0, max: 100000, default: 0, desc: "frame on which the first line appears" },
      framesPerLine: { type: "number", min: 0, max: 600, default: 6, desc: "frames between one line appearing and the next; 0 shows every line at once" },
      highlight: { type: "number", min: -1, max: 23, default: -1, desc: "the line (from 0) marked with an accent bar and tint; -1 for none" },
      highlightTo: { type: "number", min: -1, max: 23, default: -1, desc: "the last line of a highlighted range (from 0); -1 or below `highlight` marks one line" },
      gutter: { type: "boolean", default: true, desc: "draw line numbers in a dim gutter" },
      fontSize: { type: "number", min: 10, max: 64, default: 26, desc: "font size in px at 1080p, scaled with the frame height" },
      x: { type: "number", min: 0, max: 1, default: 0.08, desc: "the block's left edge, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.25, desc: "the block's top edge, as a fraction of the frame height" },
      w: { type: "number", min: 0.2, max: 0.95, default: 0.84, desc: "the block's width, as a fraction of the frame width (never past the right edge); longer lines are clipped with …" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the highlight's tint follows the signal level; none: a fixed tint" },
    },
    draw(ctx, d, f, l, p, x) {
      // Lines from the layer or the frame's labels; the reveal is a closed form
      // of the frame index. Lines appear whole and only the highlight's faint
      // tint follows the level, so no large area toggles.
      const W = d.width, H = d.height;
      const own = str(l, "code", "");
      let lines: string[];
      if (own.trim()) {
        // Real line breaks only reach here from an unvalidated layer; the
        // validator turns them into spaces, so saved specs use the two characters \n.
        lines = own.split(/\r\n|\r|\n|\\n/);
        if (lines.length > 1 && lines[lines.length - 1].trim() === "") lines.pop();
      } else {
        const source: unknown[] = f.labels && f.labels.length > 0 ? f.labels : [x.text ?? ""];
        lines = source.map((s) => (typeof s === "string" ? s.replace(/[\r\n]+/g, " ") : ""));
      }
      lines = lines.slice(0, 24).map((s) => s.replace(/\t/g, "    ").replace(/\s+$/, ""));
      const n = lines.length;
      if (!lines.some((s) => s !== "")) return;
      const start = num(l, "startFrame", 0);
      const fpl = Math.max(0, Math.round(num(l, "framesPerLine", 6)));
      const since = f.index - start;
      if (since < 0) return;
      const shown = fpl === 0 ? n : Math.min(n, Math.floor(since / fpl) + 1);

      const fs = Math.max(4, Math.round((Math.max(10, Math.min(64, num(l, "fontSize", 26))) * H) / 1080));
      const lh = Math.max(1, Math.round(fs * 1.4));
      const x0 = Math.round(num(l, "x", 0.08) * W), y0 = Math.round(num(l, "y", 0.25) * H);
      const bw = Math.min(num(l, "w", 0.84) * W, W - x0);
      ctx.save();
      ctx.font = `${fs}px ${x.font}`;
      ctx.textBaseline = "middle";
      const cw = ctx.measureText("0").width;
      const barW = Math.max(2, Math.round(fs * 0.18));
      const digits = String(n).length;
      const gutter = l.gutter !== false;
      const numRight = x0 + barW + fs * 0.3 + digits * cw;
      const tx = gutter ? numRight + cw * 1.5 : x0 + barW + fs * 0.4;
      const textW = x0 + bw - tx - fs * 0.2;
      if (textW < cw) { ctx.restore(); return; }
      const ell = "…";
      const fit = (s: string): string => {
        if (ctx.measureText(s).width <= textW) return s;
        let k = Math.max(0, Math.floor((textW - ctx.measureText(ell).width) / cw));
        while (k > 0 && ctx.measureText(s.slice(0, k) + ell).width > textW) k--;
        return s.slice(0, k).replace(/\s+$/, "") + ell;
      };

      const h0 = Math.round(num(l, "highlight", -1));
      const hTo = Math.round(num(l, "highlightTo", -1));
      const h1 = hTo >= h0 ? hTo : h0;
      const tint = str(l, "drive", "level") === "level" ? 0.1 + 0.18 * Math.min(1, Math.max(0, f.amplitude)) : 0.2;
      for (let i = 0; i < shown; i++) {
        const top = y0 + i * lh;
        // Stop rather than overflow: a line that would pass the bottom is not drawn, nor anything after it.
        if (top + lh > H) break;
        const cy = top + lh / 2;
        const marked = h0 >= 0 && i >= h0 && i <= h1;
        if (marked) {
          ctx.fillStyle = p.accent;
          ctx.globalAlpha = tint;
          ctx.fillRect(x0, top, Math.round(bw), lh);
          ctx.globalAlpha = 1;
          ctx.fillRect(x0, top, barW, lh);
        }
        if (gutter) {
          ctx.textAlign = "right";
          ctx.fillStyle = marked ? p.accent : p.fg;
          ctx.globalAlpha = marked ? 1 : 0.45;
          ctx.fillText(String(i + 1), numRight, cy);
          ctx.globalAlpha = 1;
        }
        if (lines[i] !== "") {
          ctx.textAlign = "left";
          ctx.fillStyle = p.fg;
          ctx.fillText(fit(lines[i]), tx, cy);
        }
      }
      ctx.restore();
    },
  },
  {
    type: "pie",
    tier: "contrib",
    category: "structure",
    description:
      "a pie or donut of the caller's shares: slice i's size is frame coord i's y (any non-negative numbers, divided by their total; the spectrum when the frame has no coords), named by labels[i] with its percentage; the slices sweep in clockwise from 12 o'clock over a frame schedule, foreground in alternating tints with background gaps; one `highlight` slice in accent, pulled out from the centre; a zero total draws only a faint outline",
    params: {
      count: { type: "number", min: 1, max: 12, default: 5, desc: "slices read from coords[0..count-1] and labels[0..count-1] (fewer when the frame has fewer coords)" },
      hole: { type: "number", min: 0, max: 0.8, default: 0, desc: "0 is a pie; above 0 is a donut whose hole is this fraction of the radius" },
      startFrame: { type: "number", min: 0, max: 100000, default: 0, desc: "frame on which the sweep starts" },
      sweepFrames: { type: "number", min: 1, max: 240, default: 30, desc: "frames the sweep from 12 o'clock round to the full circle takes" },
      highlight: { type: "number", min: -1, max: 11, default: -1, desc: "index of the slice drawn in accent (from 0); -1 for none" },
      pull: { type: "number", min: 0, max: 0.15, default: 0.04, desc: "how far the highlighted slice moves out along its middle, as a fraction of the diameter" },
      labels: { type: "boolean", default: true, desc: "draw labels[i] and the slice's percentage beside each slice, once the sweep passes its middle" },
      x: { type: "number", min: 0, max: 1, default: 0.5, desc: "the centre's horizontal position, as a fraction of the frame width" },
      y: { type: "number", min: 0, max: 1, default: 0.55, desc: "the centre's vertical position, as a fraction of the frame height" },
      size: { type: "number", min: 0.1, max: 0.9, default: 0.5, desc: "the diameter, as a fraction of the frame height" },
      drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: the highlighted slice's pull follows the signal level (from 35% to its full value); none: a fixed pull" },
    },
    draw(ctx, d, f, l, p, x) {
      // Shares from the frame only (no state across frames): coords' y in
      // order, else the spectrum sampled at `count` points, as data-bars does.
      const W = d.width, H = d.height;
      const want = Math.max(1, Math.min(12, Math.round(num(l, "count", 5))));
      const coords = f.coords && f.coords.length > 0 ? f.coords : null;
      const spec = f.spectrum;
      const n = coords ? Math.min(want, coords.length) : want;
      if (!coords && spec.length === 0) return;
      const pos = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
      const values = Array.from({ length: n }, (_, i) =>
        coords ? pos(coords[i]?.y) : pos(spec[n === 1 ? 0 : Math.round((i * (spec.length - 1)) / (n - 1))]));
      const total = values.reduce((a, v) => a + v, 0);

      const cx = num(l, "x", 0.5) * W, cy = num(l, "y", 0.55) * H;
      const R = (num(l, "size", 0.5) * H) / 2;
      if (R < 1) return;
      const inner = Math.min(0.8, Math.max(0, num(l, "hole", 0))) * R;
      const line = Math.max(1, Math.round(H / 360));
      ctx.save();
      if (!(total > 0)) {
        // Nothing to share: a faint outline keeps the chart's place.
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = p.fg;
        ctx.lineWidth = line;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        if (inner > 0) { ctx.moveTo(cx + inner, cy); ctx.arc(cx, cy, inner, 0, TAU); }
        ctx.stroke();
        ctx.restore();
        return;
      }

      // The sweep: a closed form of the frame index, eased out, clockwise from 12 o'clock.
      const since = f.index - num(l, "startFrame", 0);
      if (since < 0) { ctx.restore(); return; }
      const t = Math.min(1, (since + 1) / Math.max(1, num(l, "sweepFrames", 30)));
      const swept = (1 - (1 - t) ** 3) * TAU;
      const top = -Math.PI / 2;
      const hi = Math.round(num(l, "highlight", -1));
      const amp = Math.min(1, Math.max(0, f.amplitude));
      const pullAmt = num(l, "pull", 0.04) * 2 * R * (str(l, "drive", "level") === "level" ? 0.35 + 0.65 * amp : 1);
      const gap = Math.max(1, R * 0.03);
      const slices = values.map((v, i) => ({ i, share: v / total, a0: 0, a1: 0 }));
      let acc = 0;
      for (const s of slices) { s.a0 = acc * TAU; acc += s.share; s.a1 = Math.min(1, acc) * TAU; }
      const offset = (s: { i: number; a0: number; a1: number }) => {
        const off = s.i === hi ? pullAmt : 0;
        const mid = top + (s.a0 + s.a1) / 2;
        return { ox: cx + Math.cos(mid) * off, oy: cy + Math.sin(mid) * off, off, mid };
      };

      // Slices: fg at alternating tints, each outlined in bg so neighbours read
      // apart in black and white; the highlight last, in accent, pulled out.
      const order = [...slices.filter((s) => s.i !== hi), ...slices.filter((s) => s.i === hi)];
      for (const s of order) {
        const end = Math.min(s.a1, swept);
        if (s.share <= 0 || end <= s.a0) continue;
        const { ox, oy } = offset(s);
        ctx.beginPath();
        if (s.a1 - s.a0 >= TAU - 1e-9 && end >= s.a1) {
          ctx.arc(ox, oy, R, 0, TAU);
          if (inner > 0) { ctx.moveTo(ox + inner, oy); ctx.arc(ox, oy, inner, TAU, 0, true); }
        } else if (inner > 0) {
          ctx.arc(ox, oy, R, top + s.a0, top + end);
          ctx.arc(ox, oy, inner, top + end, top + s.a0, true);
          ctx.closePath();
        } else {
          ctx.moveTo(ox, oy);
          ctx.arc(ox, oy, R, top + s.a0, top + end);
          ctx.closePath();
        }
        ctx.globalAlpha = s.i === hi ? 1 : s.i % 2 === 0 ? 1 : 0.55;
        ctx.fillStyle = s.i === hi ? p.accent : p.fg;
        ctx.fill("evenodd");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = p.bg;
        ctx.lineWidth = gap;
        ctx.lineJoin = "round";
        ctx.stroke();
      }

      // Labels: the name and its percentage beside each slice whose middle the sweep has passed.
      if (l.labels !== false) {
        const fs = Math.max(8, Math.round(H * 0.028));
        ctx.font = `${fs}px ${x.font}`;
        const ell = "…";
        const fit = (s: string, room: number): string => {
          if (ctx.measureText(s).width <= room) return s;
          let k = Math.min(s.length, Math.max(0, Math.floor((room - ctx.measureText(ell).width) / ctx.measureText("0").width)));
          while (k > 0 && ctx.measureText(s.slice(0, k) + ell).width > room) k--;
          return k > 0 ? s.slice(0, k).replace(/\s+$/, "") + ell : "";
        };
        for (const s of slices) {
          if (s.share <= 0 || swept < (s.a0 + s.a1) / 2) continue;
          const raw = f.labels?.[s.i];
          const name = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
          const pct = `${Math.round(s.share * 100)}%`;
          const { off, mid } = offset(s);
          const r = R + off + gap + fs * 0.5;
          const c = Math.cos(mid), sn = Math.sin(mid);
          const lx = cx + c * r, ly = cy + sn * r;
          const align = c > 0.25 ? "left" : c < -0.25 ? "right" : "center";
          ctx.textAlign = align;
          ctx.textBaseline = align !== "center" ? "middle" : sn < 0 ? "bottom" : "top";
          const room = align === "left" ? W - lx - 2 : align === "right" ? lx - 2 : 2 * Math.min(lx, W - lx) - 4;
          const text = fit(name ? `${name} ${pct}` : pct, room);
          if (!text) continue;
          ctx.fillStyle = s.i === hi ? p.accent : p.fg;
          ctx.fillText(text, lx, ly);
        }
      }
      ctx.restore();
    },
  },
];

// ---- derived helpers (single source of truth) ---------------------------
export const byType = new Map(PRIMITIVES.map((p) => [p.type, p]));

/**
 * External primitives (spec 024), registered by a host through
 * `registerPlugin` (src/plugins.ts) and keyed by their namespaced type
 * `ext:<plugin>/<type>`. Kept apart from `PRIMITIVES`, so everything derived
 * from the core registry (selection, the vocabulary record, references and
 * gates) never sees them; lookups below fall back to them.
 */
export const EXTERNALS = new Map<string, PrimitiveDef>();
/** Add one namespaced external primitive; only src/plugins.ts calls this. */
export function addExternal(def: PrimitiveDef): void {
  EXTERNALS.set(def.type, def);
}
/** Every registered external primitive. */
export const externalPrimitives = (): PrimitiveDef[] => [...EXTERNALS.values()];

export const getPrimitive = (type: string): PrimitiveDef | undefined => byType.get(type) ?? EXTERNALS.get(type);

/**
 * Well-formedness of a primitive definition (spec 024): what registration
 * holds plugin primitives to and the registry gate holds core to. Every param
 * declares a type, finite bounds that contain its default, enum values that
 * include the default, or a string limit that fits the default.
 */
export function paramSpecProblems(def: { type?: unknown; category?: unknown; description?: unknown; draw?: unknown; params?: unknown }): string[] {
  const problems: string[] = [];
  if (typeof def.type !== "string" || !def.type) problems.push("type missing");
  if (typeof def.category !== "string" || !def.category) problems.push("category missing");
  if (typeof def.description !== "string" || !def.description) problems.push("description missing");
  if (typeof def.draw !== "function") problems.push("draw is not a function");
  if (!def.params || typeof def.params !== "object" || Array.isArray(def.params)) { problems.push("params is not an object"); return problems; }
  for (const [k, raw] of Object.entries(def.params as Record<string, unknown>)) {
    const s = raw as Record<string, unknown>;
    const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
    if (s?.type === "number") {
      if (!fin(s.min) || !fin(s.max) || !fin(s.default) || s.min > s.max || s.default < s.min || s.default > s.max) problems.push(`param ${k}: number needs finite min ≤ default ≤ max`);
    } else if (s?.type === "boolean") {
      if (typeof s.default !== "boolean") problems.push(`param ${k}: boolean needs a boolean default`);
    } else if (s?.type === "enum") {
      if (!Array.isArray(s.values) || s.values.length === 0 || !s.values.every((v) => typeof v === "string") || !(s.values as string[]).includes(s.default as string)) problems.push(`param ${k}: enum needs string values that include the default`);
    } else if (s?.type === "string") {
      if (!fin(s.maxLen) || s.maxLen < 1 || typeof s.default !== "string" || s.default.length > s.maxLen) problems.push(`param ${k}: string needs maxLen ≥ 1 and a default that fits`);
    } else problems.push(`param ${k}: unknown type`);
  }
  return problems;
}
export const allTypes = (): string[] => PRIMITIVES.map((p) => p.type);

/** Clamp/validate one layer against its PrimitiveDef; null drops it. */
export function sanitizeLayer(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const l = raw as Layer;
  const def = typeof l.type === "string" ? byType.get(l.type) ?? EXTERNALS.get(l.type) : undefined;
  if (!def) return null;
  const out: Record<string, unknown> = { type: def.type };
  for (const [k, spec] of Object.entries(def.params)) {
    const v = l[k];
    if (spec.type === "number") { const n = typeof v === "number" && Number.isFinite(v) ? v : spec.default; out[k] = Math.min(spec.max, Math.max(spec.min, n)); }
    else if (spec.type === "boolean") out[k] = typeof v === "boolean" ? v : spec.default;
    else if (spec.type === "enum") out[k] = spec.values.includes(v as string) ? v : spec.default;
    else out[k] = typeof v === "string" ? v.replace(/[\r\n]+/g, " ").slice(0, spec.maxLen) : spec.default;
  }
  if (l.bind !== undefined) {
    // A well-formed bind map is part of the sanitized layer (spec 013); a
    // malformed one is dropped here and reported by the validator.
    const { bind } = sanitizeBind(def, l.bind);
    if (bind) out.bind = bind;
  }
  if (l.depth !== undefined) {
    // Camera parallax depth (spec 014): a universal layer field, clamped.
    const d = typeof l.depth === "number" && Number.isFinite(l.depth) ? l.depth : 1;
    out.depth = Math.min(1, Math.max(0, d));
  }
  return out;
}

// ---- per-layer signal bindings (spec 013) ----------------------------------

export type BindCurve = "linear" | "smooth";
export type BindWave = "pulse" | "sine";

/** One validated binding: a SignalFrame feature mapped into a numeric param. */
export interface BoundBinding {
  from: string;
  in?: [number, number];
  out?: [number, number];
  curve?: BindCurve;
  wave?: BindWave;
  period?: number;
  duty?: number;
}

/** A validated per-layer bind map: numeric param name → binding. */
export type BindMap = Record<string, BoundBinding>;

const FROM_RE = /^(amplitude|energy|band:(\d+)|osc|viseme|beat)$/;
const pair = (v: unknown): [number, number] | null =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n))
    ? [v[0] as number, v[1] as number]
    : null;
const hashString = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/**
 * Validate a raw per-layer bind map (spec 013) against a primitive's declared
 * params: keys must be numeric params, `from` a known source, ranges pairs of
 * finite numbers with a positive-width `in`, and the osc grammar positive
 * period / 0..1 duty. Returns the validated map, or an error — the caller
 * decides between silent drop (sanitize) and a reported error (validator).
 * A layer is never dropped over its bind.
 */
export function sanitizeBind(def: PrimitiveDef, raw: unknown): { bind?: BindMap; error?: string } {
  if (raw === undefined) return {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "bind must be an object" };
  const bind: BindMap = {};
  for (const [param, value] of Object.entries(raw as Record<string, unknown>)) {
    const spec = def.params[param];
    if (!spec) return { error: `bind target "${param}" is not a param of "${def.type}"` };
    if (spec.type !== "number") return { error: `bind target "${param}" is not numeric` };
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { error: `bind for "${param}" must be an object` };
    }
    const b = value as Record<string, unknown>;
    if (typeof b.from !== "string" || !FROM_RE.test(b.from)) {
      return { error: `bind "${param}" has an unknown from (amplitude, energy, band:<n>, osc, viseme, beat)` };
    }
    const inR = b.in === undefined ? ([0, 1] as [number, number]) : pair(b.in);
    if (!inR || inR[1] <= inR[0]) return { error: `bind "${param}" has a malformed in range` };
    const outR = b.out === undefined ? null : pair(b.out);
    if (b.out !== undefined && !outR) return { error: `bind "${param}" has a malformed out range` };
    if (b.curve !== undefined && b.curve !== "linear" && b.curve !== "smooth") {
      return { error: `bind "${param}" has an unknown curve` };
    }
    const binding: BoundBinding = {
      from: b.from,
      in: inR,
      ...(outR ? { out: outR } : {}),
      ...(b.curve !== undefined ? { curve: b.curve as BindCurve } : {}),
    };
    if (b.from === "osc") {
      const period = b.period;
      if (typeof period !== "number" || !Number.isFinite(period) || period <= 0) {
        return { error: `bind "${param}" needs a positive osc period` };
      }
      binding.period = period;
      const wave = b.wave === undefined ? "pulse" : b.wave;
      if (wave !== "pulse" && wave !== "sine") return { error: `bind "${param}" has an unknown wave` };
      binding.wave = wave;
      if (binding.wave === "pulse") {
        const duty = b.duty === undefined ? 0.5 : b.duty;
        if (typeof duty !== "number" || !Number.isFinite(duty) || duty < 0 || duty > 1) {
          return { error: `bind "${param}" has a duty outside 0..1` };
        }
        binding.duty = duty;
      }
    } else if (b.wave !== undefined || b.period !== undefined || b.duty !== undefined) {
      return { error: `bind "${param}" has osc-only fields on a non-osc source` };
    }
    bind[param] = binding;
  }
  return { bind };
}

/**
 * Per-frame view of a layer with its bindings applied (spec 013): a shallow
 * copy whose bound numeric params are driven from the current SignalFrame —
 * feature clamped into `in`, curve applied, mapped through `out`, then clamped
 * to the registry bounds. A bind that cannot evaluate (e.g. `band:<n>` past
 * the track's bands) falls back to the static sanitized value for that frame.
 * The sanitized spec is never mutated.
 */
export function applyBindings(
  layer: Record<string, unknown>,
  def: PrimitiveDef,
  f: SignalFrame,
  seed: number,
  layerIndex: number,
): Record<string, unknown> {
  const bind = layer.bind as BindMap | undefined;
  if (!bind) return layer;
  const out: Record<string, unknown> = { ...layer };
  for (const [param, b] of Object.entries(bind)) {
    const spec = def.params[param];
    if (!spec || spec.type !== "number") continue;
    // The oscillator drives between out[0] and out[1] directly (defaults: the
    // param's registry bounds); everything else normalises the feature by `in`.
    if (b.from === "osc") {
      const period = b.period ?? 1;
      const phase = mulberry32(mixSeed(mixSeed(seed, layerIndex + 101), hashString(param)))() * TAU;
      const lo = b.out?.[0] ?? spec.min;
      const hi = b.out?.[1] ?? spec.max;
      let norm: number;
      if ((b.wave ?? "pulse") === "sine") {
        norm = 0.5 + 0.5 * Math.sin((f.t / period) * TAU + phase);
      } else {
        const duty = b.duty ?? 0.5;
        norm = ((f.t / period) + phase / TAU) % 1 < duty ? 1 : 0;
      }
      out[param] = Math.min(spec.max, Math.max(spec.min, lo + norm * (hi - lo)));
      continue;
    }
    let feature: number;
    if (b.from === "amplitude") feature = f.amplitude;
    else if (b.from === "energy") feature = f.energy;
    else if (b.from === "beat") { if (f.beat === undefined || !Number.isFinite(f.beat)) continue; feature = f.beat; }
    else if (b.from === "viseme") { if (f.viseme === undefined) continue; feature = f.viseme; }
    else if (b.from.startsWith("band:")) {
      const n = Number(b.from.slice(5));
      if (!Number.isInteger(n) || n < 0 || n >= f.values.length) continue; // cannot evaluate → static fallback
      feature = f.values[n];
    } else {
      continue;
    }
    const [i0, i1] = b.in ?? [0, 1];
    let norm = Math.min(1, Math.max(0, (feature - i0) / (i1 - i0)));
    if (b.curve === "smooth") norm = norm * norm * (3 - 2 * norm);
    const [o0, o1] = b.out ?? [spec.min, spec.max];
    out[param] = Math.min(spec.max, Math.max(spec.min, o0 + norm * (o1 - o0)));
  }
  return out;
}

/**
 * The prompt and schema builders describe a selection, never the whole registry
 * by default, so a model is not shown every tier by accident (spec 004). Called
 * without one, they fail with a message that says what to pass.
 */
function requireSelection(fn: string, subset: unknown): void {
  if (!Array.isArray(subset)) {
    throw new TypeError(
      `${fn}(selection) needs a selection of primitives, e.g. ${fn}(select("auto")); ` +
        `there is no full-vocabulary default, so that a model is never shown every tier`,
    );
  }
}

/** One-line vocabulary description of a subset, for the LLM system prompt. */
export function buildVocabPrompt(subset: PrimitiveDef[]): string {
  requireSelection("buildVocabPrompt", subset);
  return subset
    .map((p) => {
      const params = Object.entries(p.params)
        .map(([k, s]) => (s.type === "enum" ? `${k}:${s.values.join("|")}` : k))
        .join(",");
      // Spec 024: external (plugin) primitives appear only when a caller names
      // them, and are labelled so a model knows they are outside core.
      return `${p.type}{${params}} — ${p.tier === "external" ? "[external] " : ""}${p.description}`;
    })
    .join("\n");
}

/** JSON schema constraining structured output to a subset's layer types. */
export function buildJsonSchema(subset: PrimitiveDef[]) {
  requireSelection("buildJsonSchema", subset);
  // Shared by top-level `camera`/`layers` and each `sequence` clip (spec 025).
  const cameraSchema = {
        type: "object",
        properties: {
          move: { type: "string", enum: ["static", "pan", "zoom", "push", "parallax"] },
          from: { type: "object", properties: { frame: { type: "number", minimum: 0 }, zoom: { type: "number", exclusiveMinimum: 0 }, x: { type: "number", minimum: -1, maximum: 2 }, y: { type: "number", minimum: -1, maximum: 2 } }, required: ["frame", "zoom", "x", "y"], additionalProperties: false },
          to: { type: "object", properties: { frame: { type: "number", minimum: 0 }, zoom: { type: "number", exclusiveMinimum: 0 }, x: { type: "number", minimum: -1, maximum: 2 }, y: { type: "number", minimum: -1, maximum: 2 } }, required: ["frame", "zoom", "x", "y"], additionalProperties: false },
          ease: { type: "string", enum: ["linear", "smooth"] },
          shake: { type: "object", properties: { amp: { type: "number", minimum: 0, maximum: 0.05 }, freq: { type: "number", exclusiveMinimum: 0, maximum: 5 } }, required: ["amp"], additionalProperties: false },
        },
        required: ["move", "from"],
        additionalProperties: false,
      };
  const layerItem = {
          type: "object",
          properties: {
            type: { type: "string", enum: subset.map((p) => p.type) },
            depth: { type: "number", minimum: 0, maximum: 1 },
            bind: {
              type: "object",
              additionalProperties: {
                type: "object",
                properties: {
                  from: { type: "string" },
                  in: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
                  out: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
                  curve: { type: "string", enum: ["linear", "smooth"] },
                  wave: { type: "string", enum: ["pulse", "sine"] },
                  period: { type: "number", exclusiveMinimum: 0 },
                  duty: { type: "number", minimum: 0, maximum: 1 },
                },
                required: ["from"],
                additionalProperties: false,
              },
            },
          },
          required: ["type"],
        };
  return {
    type: "object",
    properties: {
      background: { type: "string", enum: ["black", "white", "transparent"] },
      ink: { type: "string", enum: ["light", "dark"] },
      accent: { type: "string" },
      roles: {
        type: "object",
        description: "named colours for palette roles (e.g. a sprite character's hair, skin, cloak); used only in creative mode",
        propertyNames: { pattern: "^[a-z][a-z0-9-]{0,15}$" },
        additionalProperties: { type: "string", pattern: "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$" },
        maxProperties: 16,
      },
      pixelAspect: { type: "number", minimum: 0.5, maximum: 2 },
      profile: { type: "string", enum: [...PROFILE_NAMES], description: "a named palette profile, honoured in creative mode: gameboy-dmg (the four DMG greens), genesis (every colour on the 9-bit, 512-colour grid) or pop (paper, ink and flat process red, blue, yellow, cyan and magenta)" },
      pixelMode: { type: "boolean", description: "whole-pixel drawing: camera offsets rounded, no smoothing, whole-pixel edges in bars, hbars, rings, emitter, particles and image" },
      plugins: {
        type: "object",
        propertyNames: { pattern: "^[a-z][a-z0-9-]{0,15}$" },
        additionalProperties: { type: "object", properties: { version: { type: "string", minLength: 1, maxLength: 64 } }, required: ["version"], additionalProperties: false },
      },
      assets: {
        type: "object",
        maxProperties: 32,
        propertyNames: { pattern: "^[a-z][a-z0-9-]{0,15}$" },
        additionalProperties: {
          type: "object",
          properties: { sha256: { type: "string", pattern: "^[0-9a-f]{64}$" }, width: { type: "integer", minimum: 1, maximum: 8192 }, height: { type: "integer", minimum: 1, maximum: 8192 } },
          required: ["sha256", "width", "height"],
          additionalProperties: false,
        },
      },
      font: { type: "string", enum: Object.keys(FONTS) },
      camera: cameraSchema,
      layers: { type: "array", items: layerItem },
      sequence: {
        type: "array",
        maxItems: 64,
        items: {
          type: "object",
          properties: {
            from: { type: "integer", minimum: 0 },
            to: { type: "integer", minimum: 1 },
            layers: { type: "array", maxItems: 12, items: layerItem },
            camera: cameraSchema,
            transition: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["cut", "wipe", "iris", "fade"] },
                frames: { type: "integer", minimum: 1, maximum: 600 },
                direction: { type: "string", enum: ["left", "right", "up", "down"] },
              },
              required: ["type"],
              additionalProperties: false,
            },
          },
          required: ["from", "to", "layers"],
        },
      },
    },
    // Spec 025: a spec has top-level `layers`, or a `sequence` of clips instead.
    anyOf: [{ required: ["layers"] }, { required: ["sequence"] }],
  } as const;
}
