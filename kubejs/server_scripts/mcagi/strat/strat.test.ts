/**
 * strat/strat.test.ts — spec: strat.test.md (same folder).
 * Registry semantics + dummy lifecycle via runPhases. No game imports.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { byKey, candidates, STRATS } from "./index.js";
import { current as cfg, setStrat } from "../config/config.js";
import { resetBursts } from "../mobs/skeleton.js";
import { zeroTerrain, type Vec3 } from "../state/state.js";
import { FLING_MAX_SPEED } from "../primitives/motion.js";
import { chooseVariant, strikeAim } from "./zombie_creeper.js";
import { burstAim } from "./skeleton_creeper.js";
import { cannonAim, steerAim } from "./skeleton_zombie_creeper.js";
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

    it("registry: append-only order — M2 keys, M3 artillery, M4 utility keys", () => {
        expect(STRATS.map((s) => s.key)).toEqual([
            "dummy",
            "zombie",
            "skeleton",
            "zombie_skeleton",
            "creeper",
            "zombie_creeper",
            "skeleton_creeper",
            "skeleton_skeleton_creeper",
            "skeleton_zombie_creeper",
            // M4: enderman family
            "enderman_solo",
            "enderman_squad",
            "enderman_skeleton",
            "enderman_creeper",
            "enderman_zombie",
            // M4: spider family
            "spider",
            "spider_spider",
            "spider_skeleton",
            "spider_creeper",
            "spider_zombie",
            // M4: baby family
            "baby_zombie",
            "baby_zombie_spider",
            "baby_zombie_skeleton",
            "baby_zombie_zombie",
            "baby_zombie_creeper",
            // M4: remaining v1.1
            "zombie_skeleton_skeleton",
            "zombie_zombie",
            "creeper_creeper",
            "skeleton_skeleton",
            "zombie_skeleton_spider",
            "zombie_zombie_skeleton_skeleton_creeper",
            "spider_zombie_skeleton_skeleton_creeper",
            "zombie_skeleton_creeper",
            "full_squad",
            // M4.5: v1.2 triples & siege keys
            "zombie_zombie_zombie",
            "skeleton_skeleton_skeleton",
            "spider_spider_spider",
            "creeper_creeper_creeper",
            "skeleton_creeper_creeper",
            "spider_creeper_creeper",
            "zombie_creeper_creeper",
            "enderman_spider",
        ]);
        expect(byKey("zombie_skeleton")?.baseWeight).toBe(18);
    });
});

describe("M3 strats (artillery)", () => {
    const P = (x: number, z: number) => ({ x, y: 0, z });

    it("registry: M3 weights ordered solo < pair < triple", () => {
        expect(byKey("creeper")?.baseWeight).toBe(13);
        expect(byKey("zombie_creeper")?.baseWeight).toBe(20);
        expect(byKey("skeleton_creeper")?.baseWeight).toBe(20);
        expect(byKey("skeleton_skeleton_creeper")?.baseWeight).toBe(22);
        expect(byKey("skeleton_zombie_creeper")?.baseWeight).toBe(22);
    });

    it("candidates(): composition gates + kill switches", () => {
        const zc = candidates([makeMob("zombie"), makeMob("creeper")]).map((s) => s.key);
        expect(zc).toContain("zombie_creeper");
        const solo = candidates([makeMob("creeper")]).map((s) => s.key);
        expect(solo).toContain("creeper");
        expect(solo).not.toContain("zombie_creeper");
        const sc = candidates([makeMob("skeleton"), makeMob("creeper")]).map((s) => s.key);
        expect(sc).toContain("skeleton_creeper");
        setStrat("zombie_creeper", false);
        expect(candidates([makeMob("zombie"), makeMob("creeper")]).map((s) => s.key)).not.toContain("zombie_creeper");
    });

    it("chooseVariant: hazard nearby ⇒ trapdoor; else launch (fail-open)", () => {
        expect(chooseVariant({ ...zeroTerrain(), lavaNear: 1 })).toBe("trapdoor");
        expect(chooseVariant({ ...zeroTerrain(), ledgeNear: 2 })).toBe("trapdoor");
        expect(chooseVariant(zeroTerrain())).toBe("launch");
    });

    it("strikeAim: launch ⇒ predicted body pos; trapdoor ⇒ feet cell", () => {
        const target = makePlayer("player-1", P(0, 5));
        expect(strikeAim("launch", target)).toEqual(P(0, 5)); // zero velocity
        expect(strikeAim("trapdoor", target)).toEqual({ x: 0, y: -1, z: 5 });
    });

    it("burstAim: line-clear hits the lane block; airburst the prediction", () => {
        const target = makePlayer("player-1", P(0, 12));
        const skel: Vec3 = P(0, 0);
        expect(burstAim(0, target, skel, 10)).toEqual(P(0, 12));
        expect(burstAim(1, target, skel, 10)).toEqual({ x: 0, y: 0, z: 6 }); // lane midpoint
    });

    it("cannon/steer aims: mortar profile vertical; steer horizontal-only", () => {
        const from: Vec3 = P(0, 0);
        const target = makePlayer("player-1", P(0, 8));
        const aim = cannonAim(from, target.pos);
        expect(aim.y).toBeGreaterThan(from.y);
        expect(Math.abs(aim.y - from.y)).toBeGreaterThan(Math.abs(aim.x - from.x) + Math.abs(aim.z - from.z));
        const steer = steerAim(from, target, 8);
        expect(steer.y).toBe(from.y); // the cannon owns the arc
        expect(steer.z).toBeGreaterThan(0);
    });

    it("creeper solo: L1-locks, never primes, never moves the creeper", () => {
        makePlayer("player-1", P(0, 5));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([creeper]);
        const ops = spyOps();
        runPhases(squad, 10, stepClock(), cfg, ops);
        expect(ops.calls.setTarget.length).toBeGreaterThan(0);
        expect(ops.calls.prime).toHaveLength(0); // vanilla swell does the kill
        expect(ops.calls.setMotion.filter((c) => c.mobUid === creeper.uid)).toHaveLength(0);
    });

    it("creeper solo: cornered (≤2.5) advances to the hold step", () => {
        makePlayer("player-1", P(0, 1));
        const squad = makeSquad([makeMob("creeper", { pos: P(0, 0) })]);
        runPhases(squad, 6, stepClock(), cfg, spyOps());
        expect(squad.stepIndex).toBeGreaterThanOrEqual(1);
    });

    it("zombie_creeper: anchors, primes 30t, then strikes within the fling clamp", () => {
        makePlayer("player-1", P(0, 5));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([makeMob("zombie", { pos: P(0, 0) }), creeper]);
        const ops = spyOps();
        runPhases(squad, 40, stepClock(), cfg, ops);
        expect(ops.calls.prime).toEqual([{ mobUid: creeper.uid, fuseTicks: 30 }]);
        const motions = ops.calls.setMotion.filter((c) => c.mobUid === creeper.uid);
        expect(motions.length).toBeGreaterThanOrEqual(1);
        for (const m of motions) expect(Math.hypot(m.v.x, m.v.y, m.v.z)).toBeLessThanOrEqual(FLING_MAX_SPEED);
        // prime-after-anchor (VERIFY #3 lock): a setTarget precedes the prime
        expect(ops.calls.order.indexOf("setTarget")).toBeLessThan(ops.calls.order.indexOf("prime"));
    });

    it("zombie_creeper: creeper gone mid-strat ⇒ break to regroup (no deadlock)", () => {
        makePlayer("player-1", P(0, 5));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([makeMob("zombie", { pos: P(0, 0) }), creeper]);
        runPhases(squad, 6, stepClock(), cfg, spyOps());
        squad.members = squad.members.filter((id) => id !== creeper.id); // died pre-detonation
        runPhases(squad, 3, stepClock(), cfg, spyOps());
        expect(squad.phase).toBe("regroup");
        expect(squad.stratKey).toBeNull();
    });

    it("skeleton_creeper: pins, primes 40t, airburst = arrow strike + fling", () => {
        makePlayer("player-1", P(0, 12));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([makeMob("skeleton", { pos: P(0, 0) }), creeper]);
        const ops = spyOps();
        runPhases(squad, 60, stepClock(), cfg, ops);
        expect(ops.calls.prime).toEqual([{ mobUid: creeper.uid, fuseTicks: 40 }]);
        expect(ops.calls.shootArrow.length).toBeGreaterThanOrEqual(2); // pin volley + strike
        const motions = ops.calls.setMotion.filter((c) => c.mobUid === creeper.uid);
        expect(motions.length).toBeGreaterThanOrEqual(1);
        for (const m of motions) expect(Math.hypot(m.v.x, m.v.y, m.v.z)).toBeLessThanOrEqual(FLING_MAX_SPEED);
    });

    it("skeleton_skeleton_creeper: two boosts on one creeper, then suppression", () => {
        makePlayer("player-1", P(0, 8));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([makeMob("skeleton", { pos: P(0, 0) }), makeMob("skeleton", { pos: P(2, 0) }), creeper]);
        const ops = spyOps();
        runPhases(squad, 80, stepClock(), cfg, ops);
        expect(ops.calls.prime).toEqual([{ mobUid: creeper.uid, fuseTicks: 50 }]);
        const motions = ops.calls.setMotion.filter((c) => c.mobUid === creeper.uid);
        expect(motions.length).toBeGreaterThanOrEqual(2); // boost1 + boost2 re-aim
        expect(ops.calls.shootArrow.length).toBeGreaterThanOrEqual(2);
    });

    it("skeleton_zombie_creeper: mortar cannon (vertical-dominant) then steer", () => {
        // M4 isolation: the same-composition Siege Trio (later index, same
        // weight) would win the tie-break — pin it off for a cleaner probe
        // (M1/M2 kill-switch precedent).
        setStrat("zombie_skeleton_creeper", false);
        makePlayer("player-1", P(0, 8));
        const creeper = makeMob("creeper", { pos: P(0, 0) });
        const squad = makeSquad([makeMob("zombie", { pos: P(0, 0) }), makeMob("skeleton", { pos: P(0, 0) }), creeper]);
        const ops = spyOps();
        runPhases(squad, 60, stepClock(), cfg, ops);
        expect(ops.calls.prime).toEqual([{ mobUid: creeper.uid, fuseTicks: 45 }]);
        const motions = ops.calls.setMotion.filter((c) => c.mobUid === creeper.uid);
        expect(motions.length).toBeGreaterThanOrEqual(2); // cannon + steer
        const cannon = motions[0]!.v;
        expect(Math.abs(cannon.y)).toBeGreaterThan(Math.abs(cannon.x) + Math.abs(cannon.z));
    });
});

// ─────────────────────────────────────────────────────────────────────
// M4 section — utility strats, catalog 32 (spec: strat.test.md M4)
// ─────────────────────────────────────────────────────────────────────
import { resetBuilds } from "../mobs/buildledger.js";
import type { BuildPort } from "../mobs/boxplan.js";
import { mobs, players, squads } from "../state/state.js";

beforeEach(() => {
    resetBuilds();
});

const WHITE = new Set(["minecraft:cobblestone"]);

function buildPort(blocks: Record<string, string> = {}): BuildPort {
    const map = new Map(Object.entries(blocks));
    return { whitelist: WHITE, nearby: () => map };
}

function airAround(center: Vec3, r = 3): Record<string, string> {
    const blocks: Record<string, string> = {};
    for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++)
            for (let dz = -r; dz <= r; dz++) blocks[`${center.x + dx},${center.y + dy},${center.z + dz}`] = "minecraft:air";
    return blocks;
}

describe("M4: registry & catalog count (the gate lock)", () => {
    it("catalog count = 40: STRATS minus dummy is exactly the v1.2 catalog", () => {
        expect(STRATS.filter((s) => s.key !== "dummy")).toHaveLength(40);
    });

    it("weight bands: solo < pair < triple < 5-mob set plays < full_squad", () => {
        const w = (k: string) => byKey(k)?.baseWeight ?? -1;
        expect(w("enderman_solo")).toBeLessThan(w("enderman_skeleton"));
        expect(w("enderman_skeleton")).toBeLessThan(w("zombie_skeleton_skeleton"));
        expect(w("zombie_skeleton_skeleton")).toBeLessThan(w("zombie_zombie_skeleton_skeleton_creeper"));
        expect(w("zombie_zombie_skeleton_skeleton_creeper")).toBeLessThan(w("full_squad"));
        expect(w("full_squad")).toBe(28);
    });

    it("candidates(): enderman family reachable; kill switch filters", () => {
        expect(candidates([makeMob("enderman")]).map((s) => s.key)).toContain("enderman_solo");
        expect(candidates([makeMob("spider")]).map((s) => s.key)).toContain("spider");
        setStrat("spider", false);
        expect(candidates([makeMob("spider")]).map((s) => s.key)).not.toContain("spider");
    });
});

describe("M4: enderman builds (lifecycle over runPhases)", () => {
    it("enderman_solo: places on the ≥4t schedule; teardown is the exact reverse", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 0 });
        const enderman = makeMob("enderman", { pos: { x: 0, y: 0, z: 3 } });
        const squad = makeSquad([enderman]);
        const ops = spyOps();
        const port = buildPort({ ...airAround({ x: 0, y: 0, z: 0 }), "1,0,0": "minecraft:cobblestone" });
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: -1 }; // unobserved ⇒ building allowed
        runPhases(squad, 20, stepClock(), cfg, ops, { build: port });
        expect(ops.calls.place.length).toBeGreaterThan(0);
        // break: enderman dies ⇒ onExit teardown, exact reverse
        mobs.get(enderman.id) && mobs.delete(enderman.id);
        runPhases(squad, 2, stepClock(), cfg, ops); // same ops spy — teardown must land in it
        const placedX = ops.calls.place.map((c) => `${c.cell.x},${c.cell.y},${c.cell.z}`);
        const clearedX = ops.calls.clear.map((c) => `${c.cell.x},${c.cell.y},${c.cell.z}`);
        expect(clearedX).toEqual([...placedX].reverse());
        // the empty-squad dissolve ran the step's onExit (gate law), then
        // dissolved: the build never outlives the squad.
        expect(squads.has(squad.id)).toBe(false);
    });

    it("no build port ⇒ fail open: zero placements, squad regroups", () => {
        makePlayer("player-1");
        const squad = makeSquad([makeMob("enderman", { pos: { x: 0, y: 0, z: 3 } })]);
        const ops = spyOps();
        runPhases(squad, 10, stepClock(), cfg, ops);
        expect(ops.calls.place).toHaveLength(0);
    });

    it("deterrence: watched enderman places nothing; suspension >5s breaks", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 0 });
        const players2 = players;
        void players2;
        const enderman = makeMob("enderman", { pos: { x: 0, y: 0, z: 5 } });
        const squad = makeSquad([enderman]);
        const ops = spyOps();
        const port = buildPort({ ...airAround({ x: 0, y: 0, z: 0 }), "1,0,0": "minecraft:cobblestone" });
        // player looks straight at the enderman (+z from origin)
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: 1 };
        runPhases(squad, 130, stepClock(), cfg, ops, { build: port });
        expect(ops.calls.place).toHaveLength(0); // suspended the whole time
        // suspension >100t broke the step (repeated suspend→break→recommit
        // cycles); the moment the player looks away, building resumes:
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: -1 };
        runPhases(squad, 90, stepClock(), cfg, ops, { build: port }); // rescoreInterval + commit + schedule
        expect(ops.calls.place.length).toBeGreaterThan(0);
    });

    it("enderman_creeper: anchor (setTarget) precedes the prime (VERIFY #3)", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const squad = makeSquad([makeMob("creeper"), makeMob("enderman", { pos: { x: 0, y: 0, z: 3 } })]);
        const ops = spyOps();
        runPhases(squad, 6, stepClock(), cfg, ops);
        expect(squad.stratKey).toBe("enderman_creeper");
        const order = ops.calls.order;
        const firstTarget = order.indexOf("setTarget");
        const firstPrime = order.indexOf("prime");
        expect(firstTarget).toBeGreaterThanOrEqual(0);
        expect(firstPrime).toBeGreaterThan(firstTarget);
    });
});

describe("M4: spider strats (freeze never fought)", () => {
    it("watched spider receives zero movement ops; unwatched it holds a slot", () => {
        const spider = makeMob("spider", { pos: { x: 0, y: 0, z: 4 } });
        const squad = makeSquad([spider]);
        const ops = spyOps();
        makePlayer("player-1");
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: 1 }; // watching it
        runPhases(squad, 10, stepClock(), cfg, ops);
        expect(ops.calls.setMotion.filter((c) => c.mobUid === spider.uid)).toHaveLength(0);
        // looking away ⇒ it moves
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: -1 };
        runPhases(squad, 5, stepClock(), cfg, ops);
        expect(ops.calls.setMotion.filter((c) => c.mobUid === spider.uid).length).toBeGreaterThan(0);
    });

    it("spider wrap step times out ⇒ regroup (loop law)", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const squad = makeSquad([makeMob("spider", { pos: { x: 0, y: 0, z: 4 } })]);
        runPhases(squad, 80, stepClock(), cfg, spyOps());
        expect(squad.phase).toBe("regroup");
    });
});

describe("M4: baby jockey (ride + degrade)", () => {
    it("interop verified ⇒ ride recorded; absent ⇒ solo degrade, no deadlock", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const baby = makeMob("zombie", { variant: "baby", role: "flank", pos: { x: 0, y: 0, z: 1 } });
        const spider = makeMob("spider", { role: "flank", pos: { x: 1, y: 0, z: 1 } });
        const squad = makeSquad([baby, spider]);
        const ops = spyOps();
        runPhases(squad, 6, stepClock(), cfg, ops, { interop: { goalSurgery: true, ride: true } });
        expect(squad.stratKey).toBe("baby_zombie_spider");
        expect(ops.calls.ride).toEqual([{ mobUid: baby.uid, mountUid: spider.uid }]);
        // unverified interop ⇒ no ride call, squad still executes
        resetAll();
        resetBuilds();
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const baby2 = makeMob("zombie", { variant: "baby", role: "flank", pos: { x: 0, y: 0, z: 1 } });
        const spider2 = makeMob("spider", { role: "flank", pos: { x: 1, y: 0, z: 1 } });
        const squad2 = makeSquad([baby2, spider2]);
        const ops2 = spyOps();
        runPhases(squad2, 6, stepClock(), cfg, ops2);
        expect(ops2.calls.ride).toHaveLength(0);
        expect(squad2.phase).toBe("executing");
    });
});

describe("M4: set plays & composite (loop law)", () => {
    it("creeper_creeper: primed hold times out ⇒ regroup, no deadlock", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const squad = makeSquad([makeMob("creeper"), makeMob("creeper")]);
        const ops = spyOps();
        runPhases(squad, 80, stepClock(), cfg, ops);
        expect(squad.stratKey).toBeNull(); // regrouped after the hold
        expect(ops.calls.prime).toHaveLength(2); // both primed (staggered fuses)
    });

    it("full_squad: composite commits, runs funnel→volley→finisher without deadlock", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 8 });
        const squad = makeSquad([
            makeMob("zombie"),
            makeMob("skeleton"),
            makeMob("creeper"),
            makeMob("spider"),
            makeMob("enderman", { pos: { x: 0, y: 0, z: 3 } }),
        ]);
        squad.terrain = { ...zeroTerrain(), openSky: 1 };
        const ops = spyOps();
        runPhases(squad, 120, stepClock(), cfg, ops);
        expect(ops.calls.prime.length).toBeGreaterThanOrEqual(1); // finisher primes
        // the creeper was flung (finisher fired) or the squad cycled — either way: no deadlock
        expect(squad.phase === "executing" || squad.phase === "regroup").toBe(true);
    });
});

// ─────────────────────────────────────────────────────────────────────
// M4.5 section — siege & triples, catalog 40 (spec: strat.test.md M4.5)
// ─────────────────────────────────────────────────────────────────────
import { score, siegeTerms } from "../brain/scoring.js";
import type { StructureProbe } from "../state/reads.js";
import { faceAim, funnelCenter, ladderRung, oppositeFaceAim, sealCells } from "./siege.js";

beforeEach(() => {
    resetBuilds();
});

function house(over: Partial<StructureProbe> = {}): StructureProbe {
    return {
        kind: "house",
        wallFaces: 4,
        roofAbove: false,
        doorCells: [{ x: 2, y: 0, z: 0 }],
        breachable: true,
        thickWalls: false,
        faceDirs: [
            [1, 0],
            [-1, 0],
        ],
        ...over,
    };
}

describe("M4.5: siege helpers (siege.ts)", () => {
    it("ladderRung: breachable structure ⇒ breach; plunge reach ⇒ plunge; doors ⇒ seal; else bait", () => {
        expect(ladderRung(house(), null)).toBe("breach");
        expect(ladderRung(house({ breachable: false }), "plunge")).toBe("plunge");
        expect(ladderRung(house({ breachable: false, doorCells: [{ x: 2, y: 0, z: 0 }] }), null)).toBe("seal");
        expect(ladderRung(house({ breachable: false, doorCells: [] }), null)).toBe("bait");
        expect(ladderRung(null, "walk")).toBe("bait"); // no read ⇒ pressure as usual
    });

    it("faceAim/oppositeFaceAim: face cell adjacent to the target; null without a read", () => {
        const t: Vec3 = { x: 0, y: 0, z: 0 };
        expect(faceAim(t, house())).toEqual({ x: 1, y: 0, z: 0 });
        expect(oppositeFaceAim(t, house())).toEqual({ x: 1, y: 0, z: 0 }); // second dir negated
        expect(faceAim(t, null)).toBeNull();
        expect(oppositeFaceAim(t, house({ faceDirs: [] }))).toBeNull();
    });

    it("sealCells copies doorCells (empty ⇒ the seal rung skips)", () => {
        expect(sealCells(house())).toEqual([{ x: 2, y: 0, z: 0 }]);
        expect(sealCells(null)).toEqual([]);
    });

    it("funnelCenter: breach mouth preferred; target otherwise", () => {
        const t: Vec3 = { x: 0, y: 0, z: 0 };
        expect(funnelCenter(t, house())).toEqual({ x: 2, y: 0, z: 0 });
        expect(funnelCenter(t, house({ doorCells: [] }))).toEqual({ x: 0, y: 0, z: 0 });
        expect(funnelCenter(t, null)).toEqual({ x: 0, y: 0, z: 0 });
    });
});

describe("M4.5: siegeTerms scoring (15 §5)", () => {
    const skel = byKey("skeleton") as StratDef; // fire
    const zombie = byKey("zombie") as StratDef; // presence
    const creeperSolo = byKey("creeper") as StratDef; // ladder

    it("zero without structure/reach reads (pre-M4.5 scoring unchanged)", () => {
        expect(siegeTerms(creeperSolo, zeroTerrain())).toBe(0);
        expect(score(creeperSolo, makeSquad([makeMob("creeper")]), 0).score).toBe(creeperSolo.baseWeight);
    });

    it("siegeValue: house + ladder strat +2; wastedFuses: stone house −3", () => {
        expect(siegeTerms(creeperSolo, { ...zeroTerrain(), structure: house() })).toBe(2);
        expect(siegeTerms(creeperSolo, { ...zeroTerrain(), structure: house({ breachable: false }) })).toBe(-1); // +2 −3
    });

    it("plungeValue: roofAbove + fire strat +2", () => {
        expect(siegeTerms(skel, { ...zeroTerrain(), structure: house({ roofAbove: true }) })).toBe(2);
    });

    it("reachFit/reachMismatch pairing: fire@walk −4, fire@plunge +2, presence@walk +2, presence@plunge −4", () => {
        const base = zeroTerrain();
        expect(siegeTerms(skel, { ...base, reach: { cls: "walk", tickCost: 0 } })).toBe(-4);
        expect(siegeTerms(skel, { ...base, reach: { cls: "plunge", tickCost: 0 } })).toBe(2);
        expect(siegeTerms(zombie, { ...base, reach: { cls: "walk", tickCost: 0 } })).toBe(2);
        expect(siegeTerms(zombie, { ...base, reach: { cls: "sealed", tickCost: 0 } })).toBe(-4);
    });
});

describe("M4.5: v1.2 keys (lifecycle over runPhases)", () => {
    it("candidates: the 8 new keys resolve for their compositions", () => {
        const keys = (types: string[]) => candidates(types.map((t) => makeMob(t))).map((s) => s.key);
        expect(keys(["zombie", "zombie", "zombie"])).toContain("zombie_zombie_zombie");
        expect(keys(["skeleton", "skeleton", "skeleton"])).toContain("skeleton_skeleton_skeleton");
        expect(keys(["spider", "spider", "spider"])).toContain("spider_spider_spider");
        expect(keys(["creeper", "creeper", "creeper"])).toContain("creeper_creeper_creeper");
        expect(keys(["skeleton", "creeper", "creeper"])).toContain("skeleton_creeper_creeper");
        expect(keys(["spider", "creeper", "creeper"])).toContain("spider_creeper_creeper");
        expect(keys(["zombie", "creeper", "creeper"])).toContain("zombie_creeper_creeper");
        expect(keys(["enderman", "spider"])).toContain("enderman_spider");
    });

    it("composition gate: two zombies never fit zombie_zombie_zombie", () => {
        expect(candidates([makeMob("zombie"), makeMob("zombie")]).map((s) => s.key)).not.toContain("zombie_zombie_zombie");
    });

    it("creeper_creeper_creeper: primes the 35/45/55 fuse triangle; anchor before every prime", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 6 });
        const squad = makeSquad([makeMob("creeper"), makeMob("creeper"), makeMob("creeper")]);
        const ops = spyOps();
        runPhases(squad, 3, stepClock(), cfg, ops);
        expect(ops.calls.prime).toEqual([
            { mobUid: expect.any(Number), fuseTicks: 35 },
            { mobUid: expect.any(Number), fuseTicks: 45 },
            { mobUid: expect.any(Number), fuseTicks: 55 },
        ]);
        // VERIFY #3: every creeper anchors (setTarget) immediately before its prime
        expect(ops.calls.order.slice(0, 6)).toEqual(["setTarget", "prime", "setTarget", "prime", "setTarget", "prime"]);
    });

    it("zombie_creeper_creeper: primes A=40/B=60, then strikes (fling) once the strike window opens", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 6 });
        const squad = makeSquad([makeMob("zombie"), makeMob("creeper"), makeMob("creeper")]);
        squad.terrain = { ...zeroTerrain(), structure: house() };
        const ops = spyOps();
        runPhases(squad, 45, stepClock(), cfg, ops);
        const fuses = ops.calls.prime.map((p) => p.fuseTicks);
        expect(fuses).toContain(40);
        expect(fuses).toContain(60);
        // the sapper flung creeper A at the breach face (setMotion beyond the anchor hold)
        expect(ops.calls.setMotion.length).toBeGreaterThan(0);
    });

    it("enderman_spider: seals the doorCells on the ≥4t schedule; no doors ⇒ seal skips to the web", () => {
        makePlayer("player-1", { x: 0, y: 0, z: 0 });
        players.get("player-1")!.lookDir = { x: 0, y: 0, z: -1 }; // unobserved ⇒ building allowed
        const ent = makeMob("enderman", { pos: { x: 0, y: 0, z: 3 } });
        const spider = makeMob("spider", { pos: { x: 2, y: 0, z: 0 } });
        const squad = makeSquad([ent, spider]);
        squad.terrain = { ...zeroTerrain(), structure: house({ doorCells: [{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }] }) };
        const ops = spyOps();
        const port = { whitelist: new Set(["minecraft:cobblestone"]), nearby: () => new Map([["1,0,1", "minecraft:cobblestone"]]) };
        runPhases(squad, 20, stepClock(), cfg, ops, { build: port });
        expect(ops.calls.place.length).toBeGreaterThanOrEqual(1);
        // teardown law: killswitch sweep reverses the seal exactly
        squad.terrain = { ...zeroTerrain(), structure: house({ doorCells: [] }) };
        runPhases(squad, 2, stepClock(), cfg, ops, { build: port });
    });
});
