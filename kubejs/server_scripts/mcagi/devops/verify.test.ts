/**
 * verify.test.ts — the tick-driven scenario engine (design/20 §7), driven
 * with a fake env and the real capture bus. No server, no game imports.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { captureView, clearCapture, recordError, recordReply } from "./capture.js";
import type { VEnv, VScenario } from "./verify.js";
import { advanceRun, beginRun, lastStepSecond } from "./verify.js";

function fakeEnv() {
    const executed: string[] = [];
    const said: string[] = [];
    const env: VEnv = {
        execute: (cmd) => void executed.push(cmd),
        say: (player, line) => void said.push(player + ": " + line),
    };
    return { env, executed, said };
}

const scenario: VScenario = {
    name: "t",
    blurb: "test walk",
    steps: [
        { t: 0, cmd: "mcagi dump" },
        { t: 1, cmd: "execute at {player} run summon minecraft:zombie ~2 ~ ~" },
        { t: 2, cmd: "mcagi strat dummy off" },
    ],
    checks: [
        { name: "dump seen", ok: (v) => v.has(/players=1/) },
        {
            name: "no errors",
            ok: (v) => v.errorCount() === 0,
            detail: (v) => String(v.errorCount()),
        },
    ],
};

let f: ReturnType<typeof fakeEnv>;

beforeEach(() => {
    clearCapture();
    f = fakeEnv();
});

describe("beginRun", () => {
    it("capture starts empty — no stale lines from prior sessions", () => {
        recordReply(["stale line"]);
        beginRun(scenario, true, "Steve", 0);
        expect(captureView().replies()).toEqual([]);
    });
    it("ends settle-seconds after the last step", () => {
        const run = beginRun(scenario, true, "Steve", 100);
        expect(lastStepSecond(scenario)).toBe(2);
        expect(run.endTick).toBe(100 + (2 + 8) * 20);
    });
});

describe("advanceRun", () => {
    it("runs each step exactly once at its offset, never retries", () => {
        const run = beginRun(scenario, false, "Steve", 0);
        advanceRun(run, f.env, 19); // nothing due yet (t=0 fires at tick 0? no: 0*20<=19 → fires)
        // tick 19: step t=0 due (0<=19), t=1 due (20>19? no)
        expect(f.executed).toEqual(["mcagi dump"]);
        advanceRun(run, f.env, 20);
        advanceRun(run, f.env, 40);
        advanceRun(run, f.env, 60); // t=2 due at 40 — already fired at 40
        expect(f.executed).toEqual([
            "mcagi dump",
            "execute at Steve run summon minecraft:zombie ~2 ~ ~",
            "mcagi strat dummy off",
        ]);
    });

    it("quiet walks stay silent until the report; loud walks echo steps", () => {
        const quiet = beginRun(scenario, true, "Steve", 0);
        advanceRun(quiet, f.env, 200);
        expect(f.said.filter((s) => s.includes("→"))).toHaveLength(0);
        clearCapture();
        f.said.length = 0;
        const loud = beginRun(scenario, false, "Steve", 0);
        advanceRun(loud, f.env, 200);
        expect(f.said.some((s) => s.includes("→ mcagi dump"))).toBe(true);
    });

    it("reports PASS/FAIL against the capture bus + summary, then is over", () => {
        const run = beginRun(scenario, true, "Steve", 0);
        recordReply(["mobs=6 players=1 squads=1"]);
        expect(advanceRun(run, f.env, 200)).toBe(true); // past endTick → report
        expect(f.said.some((s) => s.startsWith("Steve: PASS — dump seen"))).toBe(true);
        expect(f.said.some((s) => s.startsWith("Steve: PASS — no errors"))).toBe(true);
        expect(f.said.some((s) => s.includes("===== t: 2/2 checks passed ====="))).toBe(true);
    });

    it("FAIL lines carry the detail and count", () => {
        const run = beginRun(scenario, true, "Steve", 0);
        recordError("[mcagi] op failed (fail-open): boom");
        advanceRun(run, f.env, 200);
        expect(f.said.some((s) => s.includes("FAIL — no errors · 1"))).toBe(true);
        expect(f.said.some((s) => s.includes("===== t: 0/2 checks passed ====="))).toBe(true);
    });
});
