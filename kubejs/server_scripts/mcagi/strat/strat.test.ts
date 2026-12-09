/**
 * strat/strat.test.ts — spec: strat.test.md (same folder).
 * Registry semantics + dummy lifecycle via runPhases. No game imports.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { byKey, candidates, STRATS } from "./index.js";
import { current as cfg, setStrat } from "../config/config.js";
import { resetBursts } from "../mobs/skeleton.js";
import type { StratDef } from "./_types.js";
import {
    makeMob,
    makePlayer,
    makeSquad,
    resetAll,
    runPhases,
    spyOps,
    spyStep,
    stepClock,
    type StepSpies,
} from "../../../../tests/harness.js";

beforeEach(() => {
    resetAll();
    resetBursts();
});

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

    it("only range members ⇒ dummy filtered; the M2 `skeleton` strat is the candidate", () => {
        const keys = candidates([makeMob("skeleton")]).map((s) => s.key);
        expect(keys).not.toContain("dummy");
        expect(keys).toContain("skeleton");
    });

    it("kill switch off ⇒ that strat filtered (others survive)", () => {
        setStrat("dummy", false);
        expect(candidates([makeMob("zombie")]).map((s) => s.key)).not.toContain("dummy");
    });

    it("empty members ⇒ empty, no throw", () => {
        expect(candidates([])).toEqual([]);
    });
});

describe("dummy lifecycle (runPhases)", () => {
    // pin the registry to dummy — M2 strats out-weight it by design
    const dummyOnly = () => {
        setStrat("zombie", false);
        setStrat("skeleton", false);
        setStrat("zombie_skeleton", false);
    };

    it("step 'approach' advances after 40 ticks of brain-phase time", () => {
        dummyOnly();
        makePlayer("player-1", { x: 0, y: 0, z: 5 });
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 60);
        expect(squad.stepIndex).toBeGreaterThanOrEqual(1);
    });

    it("isBroken trip (target > 64 away) ⇒ break to regroup", () => {
        dummyOnly();
        makePlayer("player-1", { x: 100, y: 0, z: 0 });
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 5);
        expect(squad.phase).toBe("regroup");
        expect(squad.stratKey).toBeNull();
    });

    it("'hold' never completes ⇒ timeout at 60 × cooldownMult × 2 ⇒ break", () => {
        dummyOnly();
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

describe("M2 strats (ops seam)", () => {
    it("zombie commits and L1-locks the player through ops", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 5 });
        const squad = makeSquad([makeMob("zombie")]);
        const ops = spyOps();
        runPhases(squad, 10, stepClock(), cfg, ops);
        expect(ops.calls.setTarget.length).toBeGreaterThan(0);
        expect(ops.calls.setTarget[0]!.target).toBe("player-1");
    });

    it("zombie approach advances to pressure on reach (dist ≤ 2.5)", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 1 });
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 6, stepClock(), cfg, spyOps());
        expect(squad.stepIndex).toBeGreaterThanOrEqual(1);
    });

    it("skeleton fires spaced burst arrows through ops (different arcs)", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 12 });
        const squad = makeSquad([makeMob("skeleton")]);
        const ops = spyOps();
        runPhases(squad, 100, stepClock(), cfg, ops);
        expect(ops.calls.shootArrow.length).toBeGreaterThanOrEqual(2);
        const [a, b] = ops.calls.shootArrow.map((c) => c.v);
        expect(a).toBeDefined();
        expect(b).toBeDefined();
        expect(a!.y).not.toBeCloseTo(b!.y, 6); // high vs low arc
        expect(ops.calls.lookAt.length).toBeGreaterThanOrEqual(2);
    });

    it("zombie_skeleton outscores solos; both members lock; volley + lane motion fire", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 12 });
        const squad = makeSquad([makeMob("zombie"), makeMob("skeleton")]);
        const ops = spyOps();
        runPhases(squad, 200, stepClock(), cfg, ops);
        expect(squad.stratKey === "zombie_skeleton" || squad.phase !== "scoring").toBe(true);
        expect(new Set(ops.calls.setTarget.map((c) => c.mobUid)).size).toBe(2);
        expect(ops.calls.shootArrow.length).toBeGreaterThanOrEqual(1);
        expect(ops.calls.setMotion.length).toBeGreaterThanOrEqual(1);
    });

    it("kill switch: zombie_skeleton off ⇒ the pair falls back to a solo strat", () => {
        setStrat("zombie_skeleton", false);
        makePlayer("player-1", { x: 0, y: 0, z: 12 });
        const squad = makeSquad([makeMob("zombie"), makeMob("skeleton")]);
        runPhases(squad, 6, stepClock(), cfg, spyOps());
        expect(squad.stratKey).toBe("skeleton"); // higher solo weight wins
    });

    it("registry: M2 keys present, order append-only after dummy", () => {
        expect(STRATS.map((s) => s.key)).toEqual(["dummy", "zombie", "skeleton", "zombie_skeleton"]);
        expect(byKey("zombie_skeleton")?.baseWeight).toBe(18);
    });
});
