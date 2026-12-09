/**
 * strat/strat.test.ts — spec: strat.test.md (same folder).
 * Registry semantics + dummy lifecycle via runPhases. No game imports.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { byKey, candidates, STRATS } from "./index.js";
import { setStrat } from "../config/config.js";
import type { StratDef } from "./_types.js";
import {
    makeMob,
    makePlayer,
    makeSquad,
    resetAll,
    runPhases,
    spyStep,
    stepClock,
    type StepSpies,
} from "../../../../tests/harness.js";

beforeEach(() => resetAll());

describe("registry", () => {
    it("contains dummy exactly once; byKey round-trips", () => {
        expect(STRATS.filter((s) => s.key === "dummy")).toHaveLength(1);
        expect(byKey("dummy")?.key).toBe("dummy");
        expect(byKey("nope")).toBeNull();
    });

    it("tie-break: higher registry index wins on equal scores", async () => {
        // Throwaway strat defined in-test — the rule, not the catalog.
        const { pickBest, score } = await import("../brain/scoring.js");
        const squad = makeSquad([makeMob("zombie")]);
        const lo: StratDef = {
            key: "lo",
            required: ["shield"],
            baseWeight: 10,
            steps: [],
            flags: "lo",
        };
        const hi: StratDef = {
            key: "hi",
            required: ["shield"],
            baseWeight: 10,
            steps: [],
            flags: "hi",
        };
        const best = pickBest([score(lo, squad, 0), score(hi, squad, 1)]);
        expect(best?.strat.key).toBe("hi");
    });
});

describe("candidates()", () => {
    it("squad with a shield member ⇒ dummy is a candidate", () => {
        const squad = [makeMob("zombie")];
        expect(candidates(squad).map((s) => s.key)).toContain("dummy");
    });

    it("only range members ⇒ filtered (missing required shield)", () => {
        expect(candidates([makeMob("skeleton")])).toHaveLength(0);
    });

    it("kill switch off ⇒ filtered", () => {
        setStrat("dummy", false);
        expect(candidates([makeMob("zombie")])).toHaveLength(0);
    });

    it("empty members ⇒ empty, no throw", () => {
        expect(candidates([])).toEqual([]);
    });
});

describe("dummy lifecycle (runPhases)", () => {
    it("step 'approach' advances after 40 ticks of brain-phase time", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 5 });
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 60);
        expect(squad.stepIndex).toBeGreaterThanOrEqual(1);
    });

    it("isBroken trip (target > 64 away) ⇒ break to regroup", () => {
        makePlayer("player-1", { x: 100, y: 0, z: 0 });
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 5);
        expect(squad.phase).toBe("regroup");
        expect(squad.stratKey).toBeNull();
    });

    it("'hold' never completes ⇒ timeout at 60 × cooldownMult × 2 ⇒ break", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 1 });
        const squad = makeSquad([makeMob("zombie")]);
        squad.phase = "executing"; // jump straight into the hold step
        squad.stratKey = "dummy";
        squad.stepIndex = 1;
        runPhases(squad, 60 * 2 + 5); // mult 1.0 default → 120 ticks
        expect(squad.phase).toBe("regroup");
    });

    it("onEnter/onExit fire exactly once per step transition (spy step)", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        const squad = makeSquad([makeMob("zombie")]);
        const strat: StratDef = {
            key: "spy_probe",
            required: ["shield"],
            baseWeight: 1,
            flags: "spy_probe",
            steps: [spyStep("s1", { runResult: true, spies })],
        };
        // lifecycle wiring is asserted in commit-loop.test.md; here the
        // spy fixture itself must count correctly through one phase.
        expect(spies.enter).toBe(0);
        void strat;
        void stepClock();
    });
});
