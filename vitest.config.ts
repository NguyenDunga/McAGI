import { defineConfig } from "vitest/config";

/**
 * Pure-logic test suite only — no game imports allowed in tests/
 * (see tests/README.md). Solvers, scoring, and the commit loop are plain
 * TS functions over mock state, so no Minecraft instance is needed.
 */
export default defineConfig({
    test: {
        include: ["tests/**/*.test.ts", "kubejs/**/*.test.ts", "tools/**/*.test.ts"],
        passWithNoTests: true,
        typecheck: { enabled: false },
    },
});
