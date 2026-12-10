/**
 * scenarios.test.ts — shipped scenario sanity locks (design/20 §7).
 * Structure-only: the engine itself is locked by verify.test.ts.
 */
import { describe, expect, it } from "vitest";
import { SCENARIO_NAMES, SCENARIOS, scenarioByName } from "./scenarios.js";

const VANILLA = /^(time set|gamerule|effect give|execute at|kill @e|mcagi )/;

describe("scenario registry", () => {
    it("ships m1, m1-commands and m3", () => {
        expect(SCENARIO_NAMES.sort()).toEqual(["m1", "m1-commands", "m3"]);
        expect(scenarioByName("m1")).not.toBeNull();
        expect(scenarioByName("nope")).toBeNull();
    });
    it("every registry key matches its scenario name", () => {
        for (const k of SCENARIO_NAMES) expect(SCENARIOS[k]?.name).toBe(k);
    });
});

describe("m1 walk shape", () => {
    it("has the acceptance checks", () => {
        const m1 = scenarioByName("m1");
        expect(m1).not.toBeNull();
        expect(m1?.checks.length).toBe(6);
        for (const c of m1?.checks ?? []) expect(c.name.length).toBeGreaterThan(0);
    });
    it("steps are time-ordered and use only known command shapes", () => {
        const m1 = scenarioByName("m1");
        let prev = 0;
        for (const s of m1?.steps ?? []) {
            expect(s.t).toBeGreaterThanOrEqual(prev);
            prev = s.t;
            expect(s.cmd).toMatch(VANILLA);
        }
    });
    it("spawn steps target the calling player, never a hardcoded bot", () => {
        const m1 = scenarioByName("m1");
        const spawns = (m1?.steps ?? []).filter((s) => s.cmd.includes("summon"));
        expect(spawns.length).toBeGreaterThan(0);
        for (const s of spawns) expect(s.cmd).toContain("{player}");
    });
});

describe("m3 walk shape", () => {
    it("carries the five gate checks", () => {
        const m3 = scenarioByName("m3");
        expect(m3).not.toBeNull();
        expect(m3?.checks.length).toBe(5);
    });
    it("isolates the artillery keys and restores config", () => {
        const m3 = scenarioByName("m3");
        const cmds = (m3?.steps ?? []).map((s) => s.cmd).join("\n");
        for (const sub of ["mcagi strat zombie off", "mcagi strat creeper off", "mcagi strat skeleton off"]) {
            expect(cmds).toContain(sub);
        }
        expect(cmds).toContain("mcagi strat zombie on");
        expect(cmds).toContain("mcagi tier 3");
    });
    it("steps are time-ordered and use only known command shapes", () => {
        const m3 = scenarioByName("m3");
        let prev = 0;
        for (const s of m3?.steps ?? []) {
            expect(s.t).toBeGreaterThanOrEqual(prev);
            prev = s.t;
            expect(s.cmd).toMatch(VANILLA);
        }
    });
});

describe("m1-commands walk shape", () => {
    it("is an observation walk — no assertions", () => {
        const w = scenarioByName("m1-commands");
        expect(w?.checks).toEqual([]);
        expect(w?.steps.length).toBeGreaterThan(5);
    });
    it("exercises every config subcommand surface", () => {
        const w = scenarioByName("m1-commands");
        const cmds = (w?.steps ?? []).map((s) => s.cmd).join("\n");
        for (const sub of ["tier", "config", "strat", "dump", "schema", "reload"]) {
            expect(cmds).toContain("mcagi " + sub);
        }
    });
});
