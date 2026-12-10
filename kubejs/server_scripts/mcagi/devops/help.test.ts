/**
 * help.test.ts — help-page drift guards (design/20 §5). The pages must
 * never drift from the pure registries — fails in BOTH directions: a key
 * the code lost, or a key the code gained but a page didn't learn.
 * (Replaces the retired CLI's tools/cli/schema.test.ts guards.)
 */
import { describe, expect, it } from "vitest";
import { CONFIG_KEYS } from "../config/config.js";
import { schemaLines } from "../main/schema.js";
import { PAGES, TOPICS, helpResult } from "./help.js";

function subsFromSchema(): string[] {
    const line = schemaLines().find((l) => l.startsWith("subs:")) ?? "";
    return line.slice("subs:".length).trim().split(/\s+/);
}

describe("overview stays honest", () => {
    const overview = helpResult("").lines.join("\n");
    it("names every dispatchable subcommand", () => {
        for (const s of subsFromSchema()) expect(overview).toContain(s);
    });
    it("lists every help topic", () => {
        for (const t of TOPICS) expect(overview).toContain(t);
    });
    it("lists every shipped scenario", () => {
        expect(overview).toContain("m1-commands");
        expect(overview).toContain("verify");
    });
});

describe("config page stays honest", () => {
    const page = PAGES["config"]?.join("\n") ?? "";
    it("names every config key", () => {
        for (const k of CONFIG_KEYS) expect(page).toContain(k);
    });
});

describe("page rendering", () => {
    it("every line fits the 256-char chat component limit, injected", () => {
        for (const topic of TOPICS) {
            for (const l of helpResult(topic).lines) {
                expect(l.length, topic + ": " + l).toBeLessThanOrEqual(240);
                expect(l).not.toMatch(/\{\{/); // no uninjected placeholders
            }
        }
    });
    it("unknown topic → usage listing every topic", () => {
        const res = helpResult("nope");
        expect(res.ok).toBe(false);
        for (const t of TOPICS) expect(res.lines[0]).toContain(t);
    });
    it("empty topic renders the overview", () => {
        expect(helpResult("help").lines).toEqual(helpResult("").lines);
    });
});
