/**
 * brain/brain.test.ts — spec: brain.test.md
 * (lifted 1:1 from tests/commit-loop.md). The M1 acceptance suite.
 * Pure logic over mock state via runPhases — no game imports.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mobs, players, squads, type MobState } from "../state/state.js";
import { current, setStrat } from "../config/config.js";
import { bindRoles, preferredRole } from "./roles.js";
import { rescan, selfHeal } from "./index.js";
import { STRATS } from "../strat/index.js";
import type { StratDef } from "../strat/_types.js";
import {
    makeMob,
    makePlayer,
    makeSquad,
    resetAll,
    runPhases,
    spyStep,
    type HarnessMob,
    type StepSpies,
} from "../../../../tests/harness.js";

/** Throwaway registry injection (registry is append-only in prod, cast here). */
const registry = STRATS as StratDef[];
const injected: StratDef[] = [];
function injectStrat(strat: StratDef): void {
    injected.push(strat);
    registry.push(strat);
}
afterEach(() => {
    registry.length -= injected.length;
    injected.length = 0;
    resetAll();
});

// M4 isolation: the probe strats here predate the real catalog — real strats
// out-weight them (M2 precedent, extended to the 32-key registry), so this
// M1 suite runs against a dummy-only registry.
beforeEach(() => {
    for (const s of STRATS) {
        if (s.key !== "dummy") setStrat(s.key, false);
    }
});

function spyStrat(key: string, steps: StratDef["steps"]): StratDef {
    return { key, required: ["shield"], baseWeight: 10, steps, flags: key };
}

describe("detection & binding", () => {
    it("rescan joins nearest squad within cohesion, under cap", () => {
        current.cohesionRadius = 10;
        current.squadCap = 3;
        const leader = makeMob("zombie", { pos: { x: 0, y: 0, z: 0 } });
        const squad = makeSquad([leader], null);
        const rando = makeMob("zombie", { pos: { x: 5, y: 0, z: 0 } });
        rescan(current);
        expect(rando.squadId).toBe(squad.id);
        expect(squad.members).toContain(rando.id);
    });

    it("cap enforcement: over-cap mob stays unaffiliated", () => {
        current.squadCap = 1;
        const leader = makeMob("zombie", { pos: { x: 0, y: 0, z: 0 } });
        makeSquad([leader], null);
        const rando = makeMob("zombie", { pos: { x: 1, y: 0, z: 0 } });
        rescan(current);
        expect(rando.squadId).toBe(-1);
    });

    it("founds a new squad within 24 of a player; beyond that stays vanilla", () => {
        const near = makeMob("zombie", { pos: { x: 20, y: 0, z: 0 } });
        const far = makeMob("zombie", { pos: { x: 500, y: 0, z: 0 } });
        makePlayer("player-1", { x: 0, y: 0, z: 0 });
        rescan(current);
        expect(near.squadId).not.toBe(-1);
        expect(far.squadId).toBe(-1);
    });

    it("role binding by preference; ties uid-first; 'any' claims last", () => {
        const z = makeMob("zombie");
        const s = makeMob("skeleton");
        const ok = bindRoles([s, z], ["shield", "range"]); // order shuffled on purpose
        expect(ok).toBe(true);
        expect(z.role).toBe("shield");
        expect(s.role).toBe("range");
    });

    it("skeleton cannot fill shield — bindRoles false", () => {
        const s = makeMob("skeleton");
        expect(bindRoles([s], ["shield"])).toBe(false);
    });

    it("baby zombie claims flank — role 'raider' never exists (11)", () => {
        const baby = makeMob("zombie", { variant: "baby" });
        expect(preferredRole(baby)).toBe("flank");
        expect(bindRoles([baby], ["flank"])).toBe(true);
        expect(baby.role).toBe("flank");
    });

    it("selfHeal: drops dead members, leader death → lowest-uid survivor", () => {
        const a = makeMob("zombie");
        const b = makeMob("zombie");
        const squad = makeSquad([a, b]);
        mobs.delete(a.id); // leader dies
        selfHeal();
        expect(squad.members).toEqual([b.id]);
        expect(squad.leader).toBe(b.id);
    });

    it("selfHeal: unrepairable squad (all dead) dissolves", () => {
        const a = makeMob("zombie");
        const squad = makeSquad([a]);
        mobs.delete(a.id);
        selfHeal();
        expect(squads.has(squad.id)).toBe(false);
    });

    it("selfHeal: double affiliation repaired (first squad id wins)", () => {
        const m = makeMob("zombie");
        const s1 = makeSquad([m]);
        const s2 = makeSquad([makeMob("zombie")]); // separate squad
        m.squadId = s2.id; // corrupted: also claimed by s2
        s2.members.push(m.id);
        selfHeal();
        expect(m.squadId).toBe(s1.id); // s1 (lower id) wins
        expect(s2.members).not.toContain(m.id);
    });
});

describe("commit & execution", () => {
    it("missing required role ⇒ nothing commits (squad retries on rescoreCd)", () => {
        makePlayer("player-1");
        const squad = makeSquad([makeMob("skeleton")]); // no shield
        runPhases(squad, 5);
        expect(squad.phase).toBe("scoring");
        expect(squad.stratKey).toBeNull();
        expect(squad.rescoreCd).toBeGreaterThan(0);
    });

    it("live path: unbound members take preference roles ⇒ dummy commits", () => {
        makePlayer("player-1");
        const zs = [makeMob("zombie"), makeMob("zombie"), makeMob("zombie")];
        const squad = makeSquad(zs);
        for (const m of zs) m.role = null; // live squads start unbound (deadlock fix)
        runPhases(squad, 3);
        expect(squad.stratKey).toBe("dummy");
        expect(squad.phase).toBe("executing");
    });

    it("onEnter/onExit exactly-once on advance-to-end and regroup", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        injectStrat(spyStrat("lifecycle_probe", [spyStep("only", { runResult: true, spies })]));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 3);
        expect(spies.enter).toBe(1);
        expect(spies.exit).toBe(1);
        expect(squad.phase).toBe("regroup");
    });

    it("isBroken checked BEFORE run; break runs onExit exactly once", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        injectStrat(spyStrat("broken_probe", [spyStep("s", { brokenResult: true, spies })]));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 2);
        expect(spies.run).toBe(0); // isBroken short-circuits run
        expect(spies.exit).toBe(1);
        expect(squad.phase).toBe("regroup");
        expect(squad.stratKey).toBeNull();
    });

    it("timeout at 60 × cooldownMult × timeoutMult ⇒ break", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        injectStrat(spyStrat("timeout_probe", [spyStep("s", { timeoutMult: 1, spies })]));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 61 + 1); // 1 commit phase + 61 executing phases > 60 limit
        expect(squad.phase).toBe("regroup");
        expect(spies.exit).toBe(1);
    });

    it("all-empty steps complete instantly (no deadlock)", () => {
        injectStrat(spyStrat("empty_probe", []));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 2);
        expect(squad.phase).toBe("regroup");
    });
});

describe("break / regroup / dissolve", () => {
    it("kill switch flip changes the committed strat post-composition-change", () => {
        injectStrat(spyStrat("aa_first", [spyStep("s", { runResult: false })])); // index lower
        injectStrat(spyStrat("bb_second", [spyStep("s", { runResult: false })])); // index higher
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 2);
        expect(squad.stratKey).toBe("bb_second"); // tie → highest registry index
        current.strats.bb_second = false;
        squad.phase = "regroup";
        squad.rescoreCd = 0;
        runPhases(squad, 2);
        expect(squad.stratKey).toBe("aa_first");
    });

    it("leader death mid-step ⇒ lowest-uid survivor leads, loop continues", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        injectStrat(spyStrat("leader_probe", [spyStep("s", { runResult: true, spies })]));
        makePlayer("player-1");
        const a = makeMob("zombie");
        const b = makeMob("zombie");
        const squad = makeSquad([a, b]);
        runPhases(squad, 1); // commit
        mobs.delete(a.id); // leader dies mid-strat
        runPhases(squad, 1);
        expect(squad.leader).toBe(b.id);
        expect(squad.phase).toBe("regroup"); // step completed despite transfer
        expect(spies.exit).toBe(1);
    });

    it("all-LOS-false ⇒ dissolve", () => {
        const a = makeMob("zombie");
        a.lastSeenTarget = false;
        const squad = makeSquad([a]);
        runPhases(squad, 1);
        expect(squads.has(squad.id)).toBe(false);
        expect(a.squadId).toBe(-1);
    });

    it("target quit ⇒ dissolve", () => {
        const squad = makeSquad([makeMob("zombie")], "player-1");
        players.delete("player-1");
        runPhases(squad, 1);
        expect(squads.has(squad.id)).toBe(false);
    });
});

describe("failure injection (14)", () => {
    it("run() throws ⇒ caught, strat breaks, onExit ran, logged", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        injectStrat(spyStrat("throw_probe", [spyStep("s", { throwOnRun: true, spies })]));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 3);
        expect(squad.phase).toBe("regroup");
        expect(spies.exit).toBe(1);
        expect(log).toHaveBeenCalledTimes(1);
        log.mockRestore();
    });

    it("isBroken() throws ⇒ same guard path", () => {
        const spies: StepSpies = { enter: 0, exit: 0, run: 0, broken: 0 };
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        injectStrat(spyStrat("throw_b_probe", [spyStep("s", { throwOnBroken: true, spies })]));
        makePlayer("player-1");
        const squad = makeSquad([makeMob("zombie")]);
        runPhases(squad, 2);
        expect(squad.phase).toBe("regroup");
        expect(spies.exit).toBe(1);
        log.mockRestore();
    });

    it("enabled=false sweep: squads dissolved, busy cleared, no-op after", () => {
        const a: HarnessMob = makeMob("zombie");
        a.busy = true;
        const squad = makeSquad([a]);
        current.enabled = false;
        runPhases(squad, 2);
        expect(squads.size).toBe(0);
        expect(a.busy).toBe(false);
        expect(a.squadId).toBe(-1);
        current.enabled = true;
        runPhases(squad, 2); // stale id — harmless no-op
        expect(squads.size).toBe(0);
        void mobs;
    });
});
