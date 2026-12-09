/**
 * state/state.test.ts — spec: state.test.md (same folder).
 * Pure; imports state.ts + harness only.
 */
import { describe, expect, it, beforeEach } from "vitest";
import {
    consumeTech,
    isTechReady,
    mobs,
    phaseOf,
    players,
    reset,
    sampleVelocity,
    squads,
    telemetryLog,
    TECH_KEYS,
    zeroTerrain,
    type TechKey,
} from "./state.js";
import { makeMob, makePlayer, makeSquad, resetAll } from "../../../../tests/harness.js";

beforeEach(() => resetAll());

describe("uid / phase", () => {
    it("phaseOf(uid) = uid % 4", () => {
        for (let uid = 0; uid < 1000; uid++) {
            expect(phaseOf(uid)).toBe(uid % 4);
        }
    });

    it("uids are unique and monotonic via makeMob", () => {
        const a = makeMob("zombie");
        const b = makeMob("zombie");
        expect(b.uid).toBe(a.uid + 1);
        expect(mobs.size).toBe(2);
    });
});

describe("tech cooldown contract (design/11)", () => {
    it("fresh mob is ready for every TechKey", () => {
        const m = makeMob("skeleton");
        for (const key of TECH_KEYS) {
            expect(isTechReady(m, key as TechKey)).toBe(true);
        }
    });

    it("consumeTech sets base × mult; ready again after decrement", () => {
        const m = makeMob("skeleton");
        consumeTech(m, "volley", 20, 0.5);
        expect(m.techCd.get("volley")).toBe(10);
        expect(isTechReady(m, "volley")).toBe(false);
        m.techCd.set("volley", 0);
        expect(isTechReady(m, "volley")).toBe(true);
    });

    it("consuming one key never gates another", () => {
        const m = makeMob("creeper");
        consumeTech(m, "prime", 30, 1);
        expect(isTechReady(m, "fling")).toBe(true);
    });
});

describe("reset()", () => {
    it("empties all maps, log, and counters", () => {
        makeMob("zombie");
        makeMob("skeleton");
        makePlayer();
        makeSquad([makeMob("zombie")]);
        telemetryLog.push({ strat: "x", score: 1, outcome: "o", durationTicks: 2 });
        reset();
        expect(mobs.size).toBe(0);
        expect(squads.size).toBe(0);
        expect(players.size).toBe(0);
        expect(telemetryLog.length).toBe(0);
        expect(makeMob("zombie").uid).toBe(0); // counters rewound
    });
});

describe("invariant fixtures (02)", () => {
    it("makeSquad satisfies the structural invariants", () => {
        const mobsList = [makeMob("zombie"), makeMob("skeleton"), makeMob("zombie")];
        const squad = makeSquad(mobsList);
        const leaderUid = Math.min(...mobsList.map((m) => m.uid));
        expect(squad.leader).toBe(`mob-${leaderUid}`);
        expect(squad.members).toContain(squad.leader);
        for (const id of squad.members) {
            expect(mobs.get(id)?.squadId).toBe(squad.id);
        }
        expect(squad.phase).toBe("scoring");
        expect(squad.terrain).toEqual(zeroTerrain());
        expect(squad.group).toEqual([]);
        expect(squad.assignments.size).toBe(0);
    });

    it("zeroTerrain() is all-zero and equal across calls", () => {
        expect(zeroTerrain()).toEqual(zeroTerrain());
    });
});

describe("velocity sampling", () => {
    it("velocity = pos − prevPos, prevPos rolls forward", () => {
        const p = makePlayer("p1", { x: 0, y: 0, z: 0 });
        p.pos = { x: 1, y: -2, z: 3 };
        const v = sampleVelocity(p);
        expect(v).toEqual({ x: 1, y: -2, z: 3 });
        expect(p.prevPos).toEqual({ x: 1, y: -2, z: 3 });
        expect(sampleVelocity(p)).toEqual({ x: 0, y: 0, z: 0 });
    });
});
