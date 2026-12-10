/**
 * commands.test.ts — /mcagi parsing + reply format locks (design/20 §3).
 * Pure: no game imports. The schema reply IS the capability contract of
 * the in-game operator console — changes must update design/20 in the
 * same commit (devops/help.test.ts guards the help pages against drift).
 */
import { describe, expect, it } from "vitest";
import { runCommand } from "./commands.js";
import { CONFIG_KEYS, current, resetConfig } from "../config/config.js";
import { STRATS } from "../strat/index.js";

function chunkTokens(lines: string[], prefix: string): string[] {
    return lines
        .filter((l) => l.startsWith(prefix + ":"))
        .map((l) => l.slice(prefix.length + 1).trim())
        .join(" ")
        .split(/\s+/)
        .filter(Boolean);
}

describe("/mcagi schema — format lock (design/20 §3)", () => {
    const res = runCommand("mcagi schema");
    it("ok + version header first", () => {
        expect(res.ok).toBe(true);
        expect(res.lines[0]).toBe("schema v1");
    });
    it("subs lists every dispatchable subcommand", () => {
        expect(res.lines[1]).toBe(
            "subs: tier config strat dump reload schema help spawn prep clear scenarios run verify errors",
        );
    });
    it("tiers are 1 2 3 4 5", () => {
        expect(res.lines[2]).toBe("tiers: 1 2 3 4 5");
    });
    it("keys chunks = exact CONFIG_KEYS set", () => {
        expect(new Set(chunkTokens(res.lines, "keys"))).toEqual(new Set(CONFIG_KEYS));
    });
    it("strats chunks = exact catalog key set", () => {
        expect(new Set(chunkTokens(res.lines, "strats"))).toEqual(
            new Set(STRATS.map((s) => s.key)),
        );
    });
    it("every line fits the 256-char chat component limit", () => {
        for (const l of res.lines) expect(l.length).toBeLessThanOrEqual(240);
    });
});

describe("runCommand basics", () => {
    it("strips leading 'mcagi' or '/mcagi'", () => {
        expect(runCommand("mcagi tier 5").ok).toBe(true);
        expect(runCommand("/mcagi tier 3").ok).toBe(true);
        resetConfig();
    });
    it("rejects bad tier and unknown sub", () => {
        expect(runCommand("mcagi tier 9").ok).toBe(false);
        expect(runCommand("mcagi nope").lines[0]).toContain("usage:");
    });
    it("config rejects bad values and unknown keys", () => {
        expect(runCommand("mcagi config squadCap -1").ok).toBe(false);
        expect(runCommand("mcagi config bogusKey 1").ok).toBe(false);
    });
    it("strat toggle round-trips; unknown key rejected", () => {
        expect(runCommand("mcagi strat dummy off").ok).toBe(true);
        expect(current.strats.dummy).toBe(false);
        expect(runCommand("mcagi strat dummy on").ok).toBe(true);
        expect(runCommand("mcagi strat nope off").ok).toBe(false);
        resetConfig();
    });
});
