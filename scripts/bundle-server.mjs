// scripts/bundle-server.mjs — compile the TS brain tree into ONE plain-JS
// script for the pinned stack (KubeJS 2101.7.2-build.381, Rhino). ProbeJS
// is typings-only — there is no in-game TS runtime — so deployment is:
// bundle here, the output lands in .server/kubejs/server_scripts/.
//
// TWO-STAGE on purpose:
//  1. tsc (scripts/tsconfig.bundle.json) lowers everything to ES5 var-code.
//     esbuild REFUSES to lower const/let/for-of/destructuring, and the
//     pinned Rhino fork mis-handles const/let inside event-handler loop
//     bodies ("redeclaration of var …" at runtime — proven live
//     2025-12-09). tsc's downlevelIteration emit is the safe lowering.
//  2. esbuild concatenates the ESM output into one IIFE. tsc keeps
//     import/export statements (module ES2015) so esbuild sees plain ESM —
//     no CJS interop, no leaked `exports` references (proven live
//     2025-12-09 with module CommonJS).
//
// Rhino facts (zz-probe-runtime.js, proven live): scripts run STRICT
// (undeclared assignment throws), globalThis exists, structuredClone is
// missing (polyfilled below), Map/Set iteration + Array.from + find work.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { build } from "esbuild";

rmSync(".tmp-bundle", { recursive: true, force: true });
execFileSync(process.execPath, ["node_modules/typescript/lib/tsc.js", "-p", "scripts/tsconfig.bundle.json"], {
    stdio: "inherit",
});

const POLYFILL = `if (typeof globalThis.structuredClone === "undefined") {
    globalThis.structuredClone = function (v) { return JSON.parse(JSON.stringify(v)); };
}\n`;

await build({
    entryPoints: [".tmp-bundle/main/main.js"],
    bundle: true,
    outfile: ".server/kubejs/server_scripts/mcagi.js",
    format: "iife",
    platform: "neutral",
    target: "esnext", // concatenation only — tsc already lowered every construct
    legalComments: "none",
    banner: { js: POLYFILL },
    logLevel: "info",
});
rmSync(".tmp-bundle", { recursive: true, force: true });
console.log("[bundle] .server/kubejs/server_scripts/mcagi.js written — restart the server to load it");