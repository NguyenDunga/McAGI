/**
 * tick/tick.test.ts — spec: tick.test.md (same folder).
 * runTick with injected deps spies + harness state. Explicit tick counter.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { mobs, reset, squads } from "../state/state.js";
import { resetConfig, current } from "../config/config.js";
import {
    BUSY_TTL,
    leaderInPhase,
    runTick,
    type TickDeps,
} from "./tick.js";
void BUSY_TTL;
import { makeMob, makeSquad, type PhaseSpy } from "../../../../tests/harness.js";

function deps(over: Partial<TickDeps> = {}): TickDeps & { phases: PhaseSpy[] } {
    const phases: PhaseSpy[] = [];
    return {
        cfg: current,
        phases,
        brainPass: (phase) => phases.push({ phase }),
        rescan: () => phases.push({ phase: -2 }),
        l1Pass: () => {},
        rescoreDue: () => phases.push({ phase: -3 }),
        ...over,
    };
}

beforeEach(() => {
    reset();
    resetConfig();
});

describe("phase distribution", () => {
    it("brainPass receives tick % 4 every tick", () => {
        const d = deps();
        for (let t = 0; t < 8; t++) runTick(t, d);
        expect(d.phases.map((p) => p.phase)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
    });
});

describe("leader-phase rule", () => {
    it("leaderInPhase matches only the leader's uid % 4", () => {
        const a = makeMob("zombie"); // uid 0 → phase 0
        const b = makeMob("zombie"); // uid 1 → phase 1
        const squad = makeSquad([a, b]);
        expect(leaderInPhase(squad, 0)).toBe(true);
        expect(leaderInPhase(squad, 1)).toBe(false);
        squad.leader = b.id;
        expect(leaderInPhase(squad, 1)).toBe(true);
    });
});

describe("rescan clock", () => {
    it("fires exactly every rescanInterval ticks, never between", () => {
        const d = deps();
        for (let t = 0; t < 81; t++) runTick(t, d);
        const rescans = d.phases.filter((p) => p.phase === -2);
        expect(rescans).toHaveLength(2); // t=40, t=80 (t=0 excluded)
    });
});

describe("rescore clock", () => {
    it("rescoreCd decrements only in the leader's phase; 0 ⇒ one rescoreDue", () => {
        const leader = makeMob("zombie"); // uid 0 → phase 0
        const squad = makeSquad([leader]);
        squad.rescoreCd = 2;
        const d = deps();
        for (let t = 0; t < 4; t++) runTick(t, d); // only t=0 is leader phase
        expect(squad.rescoreCd).toBe(1);
        for (let t = 4; t < 8; t++) runTick(t, d); // t=4 leader phase → 0
        expect(squad.rescoreCd).toBe(0);
        expect(d.phases.filter((p) => p.phase === -3)).toHaveLength(1);
    });
});

describe("busy TTL (14)", () => {
    it("stale busy (>200t) is cleared by the sweep; fresh busy untouched", () => {
        const stale = makeMob("zombie");
        stale.busy = true;
        stale.busySinceTick = 0;
        const fresh = makeMob("zombie");
        fresh.busy = true;
        fresh.busySinceTick = 150;
        runTick(201, deps()); // stale age 201 > 200; fresh age 51
        expect(stale.busy).toBe(false);
        expect(fresh.busy).toBe(true);
        runTick(351, deps()); // fresh age 201 > 200
        expect(fresh.busy).toBe(false);
    });

    it("sweep runs even when disabled (fail-open)", () => {
        current.enabled = false;
        const m = makeMob("zombie");
        m.busy = true;
        m.busySinceTick = 0;
        runTick(500, deps());
        expect(m.busy).toBe(false);
    });
});

describe("L1 reaction gate", () => {
    it("executing-squad mobs pass L1 at most once per reactionTicks", () => {
        current.reactionTicks = 3;
        const m = makeMob("zombie");
        const squad = makeSquad([m]);
        squad.phase = "executing";
        let calls = 0;
        const d = deps({ l1Pass: () => calls++ });
        for (let t = 0; t < 12; t++) runTick(t, d);
        expect(calls).toBeGreaterThanOrEqual(3);
        expect(calls).toBeLessThanOrEqual(5); // 12 ticks / 3t gate, ±1
        void mobs;
        void squads;
    });
});

describe("tech cooldown decay (M2)", () => {
    it("techCd ticks down once per runTick and never goes negative", () => {
        const m = makeMob("zombie");
        m.techCd.set("volley", 3);
        runTick(1, deps());
        expect(m.techCd.get("volley")).toBe(2);
        runTick(2, deps());
        runTick(3, deps());
        expect(m.techCd.get("volley")).toBe(0);
        runTick(4, deps());
        expect(m.techCd.get("volley")).toBe(0);
    });

    it("decay runs even when disabled (fail-open, same sweep as busy)", () => {
        current.enabled = false;
        const m = makeMob("zombie");
        m.techCd.set("volley", 2);
        runTick(10, deps());
        expect(m.techCd.get("volley")).toBe(1);
    });
});

describe("isolation", () => {
    it("runTick mutates nothing outside state + deps spies", () => {
        makeMob("zombie");
        const before = JSON.stringify([...mobs.entries()]);
        runTick(7, deps());
        expect(JSON.stringify([...mobs.entries()])).toBe(before);
    });
});
