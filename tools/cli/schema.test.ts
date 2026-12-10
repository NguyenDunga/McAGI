/**
 * schema.test.ts — CLI drift guards (design/20 §5, §10).
 * The static FALLBACK schema and the help pages must never drift from the
 * pure config/strat registries — this suite fails in BOTH directions:
 * a key the code lost, or a key the code gained but the CLI didn't learn.
 * (tools/ is outside tsgo's include; vitest runs this via esbuild.)
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CONFIG_KEYS, TIERS } from "../../kubejs/server_scripts/mcagi/config/config.js";
import { STRATS } from "../../kubejs/server_scripts/mcagi/strat/index.js";
// @ts-expect-error — .mjs without declarations; vitest resolves it fine
import { FALLBACK, SUBS, parseSchema } from "./transport/schema.mjs";

const sorted = (xs) => [...xs].sort();

describe("FALLBACK schema vs pure registries", () => {
    it("keys === CONFIG_KEYS (both directions)", () => {
        expect(sorted(FALLBACK.keys)).toEqual(sorted(CONFIG_KEYS));
    });
    it("strats === registry keys (both directions)", () => {
        expect(sorted(FALLBACK.strats)).toEqual(sorted(STRATS.map((s) => s.key)));
    });
    it("subs/tiers match the grammar", () => {
        expect(FALLBACK.subs).toEqual(SUBS);
        expect(FALLBACK.tiers).toEqual([...TIERS]);
    });
});

describe("parseSchema — chunk concatenation", () => {
    it("round-trips chunked keys:/strats: lines", () => {
        const lines = [
            "schema v1",
            "subs: tier config strat dump reload schema",
            "tiers: 1 2 3 4 5",
            "keys: enabled tier squadCap",
            "keys: cohesionRadius",
            "strats: dummy zombie",
            "strats: skeleton",
        ];
        const out = parseSchema(lines);
        expect(out.keys).toEqual(["enabled", "tier", "squadCap", "cohesionRadius"]);
        expect(out.strats).toEqual(["dummy", "zombie", "skeleton"]);
        expect(out.tiers).toEqual([1, 2, 3, 4, 5]);
    });
    it("null on non-schema input (old bundle)", () => {
        expect(parseSchema(["usage: /mcagi tier|config|strat|dump|reload"])).toBe(null);
    });
});

describe("help pages stay honest", () => {
    const overview = readFileSync(new URL("./help/pages/overview.md", import.meta.url), "utf8");
    it("overview names every subcommand", () => {
        for (const s of SUBS) expect(overview).toContain(s);
    });
    it("overview points at every topic", () => {
        expect(overview).toContain("{{topics}}");
    });
});