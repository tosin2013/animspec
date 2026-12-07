/**
 * Package gate (specs/004-publishable-npm-package). Proves the built package
 * reproduces the committed golden hashes — the M1 gate ("the private product
 * renders from the package with identical hashes"). Builds the library, imports
 * the built `dist/index.js`, and renders the same reference cases the source
 * tree does, comparing against `golden/<type>/hashes.json`.
 *
 * Run: npx tsx scripts/verify-package.ts
 */
import { execSync } from "node:child_process";
import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { processorType } from "./lib/referenceSets.js";
import { computeHashes, goldenAssets } from "./lib/goldenHashes.js";
import { stickPose as sourcePose } from "../src/primitives/stickman.js";

// 1. Build the package.
execSync("npm run build", { stdio: "inherit" });

// 2. Import the built package's public surface.
const distUrl = pathToFileURL(path.resolve("dist", "index.js")).href;
const pkg = (await import(distUrl)) as {
  drawSpec: (ctx: unknown, dims: unknown, frame: unknown, spec: unknown, opts: unknown, caption?: string) => void;
  PRIMITIVES: ReadonlyArray<{ type: string }>;
  sanitizeLayer: (raw: unknown) => Record<string, unknown> | null;
};

const api = {
  createCanvas: (w: number, h: number) => createCanvas(w, h),
  drawSpec: pkg.drawSpec,
  PRIMITIVES: pkg.PRIMITIVES,
  sanitizeLayer: pkg.sanitizeLayer,
  assets: goldenAssets((w: number, h: number) => createCanvas(w, h)),
};

// 3. Render every reference case through the package and compare.
const type = processorType();
if (!type) {
  console.error("  no reference set for this machine — exact comparison not made");
  process.exit(1);
}
const golden = JSON.parse(fs.readFileSync(path.join("golden", type, "hashes.json"), "utf8")) as Record<string, string>;
const hashes = computeHashes(api);

let failures = 0;
for (const [key, hash] of Object.entries(hashes)) {
  if (golden[key] !== hash) {
    failures++;
    console.error(`  FAIL  ${key} differs from the golden hash`);
  }
}
for (const key of Object.keys(golden)) {
  if (!(key in hashes)) {
    failures++;
    console.error(`  FAIL  ${key} is missing from the package render`);
  }
}

// 4. Spec 034: the built package exposes the stickman's pose helpers, and they give the source's poses.
const surface = (await import(distUrl)) as Record<string, unknown>;
const wanted: Record<string, string> = { STICK_ACTIONS: "object", STICK_TARGET_ACTIONS: "object", STICK_CYCLES: "object", stickPose: "function", stickBones: "function" };
for (const [name, kind] of Object.entries(wanted)) {
  if (typeof surface[name] !== kind) {
    failures++;
    console.error(`  FAIL  the package does not export ${name} (${kind})`);
  }
}
if (typeof surface.stickPose === "function") {
  const built = (surface.stickPose as typeof sourcePose)("walk", 0.4, 90);
  if (JSON.stringify(built) !== JSON.stringify(sourcePose("walk", 0.4, 90))) {
    failures++;
    console.error("  FAIL  the package's stickPose differs from the source");
  }
}

// 5. The README ships in the package, where only absolute links work: the
// tarball has no docs/, golden/, specs/ or gallery/ (issue #112).
const readme = fs.readFileSync("README.md", "utf8");
const relative = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((u) => !/^(https?:|#|mailto:)/.test(u));
if (relative.length > 0) {
  failures++;
  console.error(`  FAIL  README.md has relative links that break on npm: ${relative.join(", ")}`);
}

if (failures > 0) {
  console.error(`\npackage gate FAILED (${failures} case(s))`);
  process.exit(1);
}
console.log(`PASS  package reproduces the golden hashes (${Object.keys(hashes).length} cases)`);
