// DIAGNOSTIC ONLY (never merged): times verify-gates' "palette art" composition case on this machine, before and
// after replaying the per-primitive gates, optionally skipping some primitives, to find what slows it on x64 CI.
import fs from "node:fs";
import { PRIMITIVES } from "../src/primitives/registry";
import { V, measureCompositionBudget } from "./lib/gateKit";
import { validateAnimSpec } from "../src/specValidator";
const skip = new Set((process.argv.find((a) => a.startsWith("--skip="))?.slice(7) ?? "").split(",").filter(Boolean));
const noGates = process.argv.includes("--no-gates");
const line = fs.readFileSync("scripts/verify-gates.ts", "utf8").split("\n").find((l) => l.includes('name: "palette art: 12 full-frame'))!;
const c = new Function(`return ${line.trim().replace(/,\s*$/, "")}`)();
const v = validateAnimSpec(c.spec); if (!v.valid || !v.spec) throw new Error("palette spec invalid");
const before = measureCompositionBudget(v.spec as never, { creative: true }).milliseconds;
if (!noGates) for (const def of PRIMITIVES.filter((d) => !skip.has(d.type))) { const d = def as never; V.checkPurity(d); V.checkPalette(d); V.checkReactivity(d); V.checkBudget(d, () => {}); }
const after = [1, 2, 3].map(() => measureCompositionBudget(v.spec as never, { creative: true }).milliseconds);
console.log(`DIAG skip=[${[...skip].join(",")}] gates=${!noGates} before=${before.toFixed(1)}ms after=${after.map((x) => x.toFixed(1)).join(",")}ms`);
