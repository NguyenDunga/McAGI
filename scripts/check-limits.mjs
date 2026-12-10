#!/usr/bin/env node
// Size-rule enforcement (AGENTS.md §Size limits):
//   - no file longer than 120 lines (non-blank lines)
//   - no function longer than 60 lines
// Runs as part of `npm run build` and `npm run dev`.
// Applies to kubejs game-script .ts files (the operator console lives
// in-game — design/20 — there is no external tooling tree); tests
// (*.test.ts) are exempt.
// Opt out per file with `// @lint-ignore max-lines` or `// @lint-ignore max-func`.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";

const MAX_FILE_LINES = 120;
const MAX_FUNC_LINES = 60;
const ROOTS = ["kubejs"];
const SKIP_DIRS = new Set(["node_modules", "dist", ".bin", ".server", ".client", ".git", "dev-instance"]);

function* walk(dir) {
    for (const entry of readdirSync(dir)) {
        if (SKIP_DIRS.has(entry)) continue;
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) yield* walk(full);
        else if (
            (entry.endsWith(".ts") || entry.endsWith(".mjs")) &&
            !entry.endsWith(".d.ts") &&
            !entry.endsWith(".test.ts")
        )
            yield full;
    }
}

const errors = [];

for (const root of ROOTS) {
    let stats;
    try {
        stats = statSync(root);
    } catch {
        continue; // root not created yet
    }
    if (!stats.isDirectory()) continue;

    for (const file of walk(root)) {
        const text = readFileSync(file, "utf8");
        const rel = relative(process.cwd(), file).split(sep).join("/");
        const optouts = new Set(
            [...text.matchAll(/@lint-ignore\s+([a-z-]+)/g)].map((m) => m[1]),
        );

        // --- file length (blank lines don't count) ---
        const lineCount = text.split("\n").filter((l) => l.trim() !== "").length;
        if (lineCount > MAX_FILE_LINES && !optouts.has("max-lines")) {
            errors.push(`${rel}: file is ${lineCount} lines (max ${MAX_FILE_LINES})`);
        }

        // --- function length (TypeScript AST: decls, expressions, methods) ---
        const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ES2022, true);
        const visit = (node) => {
            const isFn =
                ts.isFunctionDeclaration(node) ||
                ts.isFunctionExpression(node) ||
                ts.isArrowFunction(node) ||
                ts.isMethodDeclaration(node) ||
                ts.isGetAccessorDeclaration(node) ||
                ts.isSetAccessorDeclaration(node);
            if (isFn && node.body) {
                const start = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
                const end = sf.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
                const len = end - start + 1;
                if (len > MAX_FUNC_LINES && !optouts.has("max-func")) {
                    const name = node.name?.getText(sf) ?? "(anonymous)";
                    errors.push(`${rel}:${start}: function ${name} is ${len} lines (max ${MAX_FUNC_LINES})`);
                }
            }
            ts.forEachChild(node, visit);
        };
        visit(sf);
    }
}

if (errors.length > 0) {
    console.error(`check-limits: ${errors.length} violation(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    console.error(`\nRules: files ≤ ${MAX_FILE_LINES} lines, functions ≤ ${MAX_FUNC_LINES} lines.`);
    console.error(`Split the file/function, or add // @lint-ignore max-lines / max-func with a reason.`);
    process.exit(1);
}
console.log(`check-limits: OK (files ≤ ${MAX_FILE_LINES} lines, functions ≤ ${MAX_FUNC_LINES} lines)`);