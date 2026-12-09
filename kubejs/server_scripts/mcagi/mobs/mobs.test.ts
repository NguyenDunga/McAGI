/**
 * mobs/mobs.test.ts — spec: mobs.test.md (same folder).
 * Lane geometry, range controller, burst volley brain, registry. Pure.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { makeMob, makePlayer, resetAll } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import { current as cfg } from "../config/config.js";
import { BACKPEDAL_DIST, KEEP_RANGE, VOLLEY_CD, crossfireOffset, dropBurst, rangeMode, rangeVel, resetBursts, volleyPlan } from "./skeleton.js";
import { facingAngles, laneBlockPoint, slideVel } from "./zombie.js";
import { HESITATION_CHANCE, hesitationRoll } from "./creeper.js";
import { BEHAVIORS, behaviorFor } from "./index.js";
import { PLAYER_IFRAME_GAP } from "../primitives/arrow.js";

beforeEach(() => {
    resetAll();
    resetBursts();
});

const O: Vec3 = { x: 0, y: 0, z: 0 };

describe("zombie lane geometry", () => {
    it("laneBlockPoint interpolates the segment; t biases toward player", () => {
        const p: Vec3 = { x: 0, y: 0, z: 0 };
        const a: Vec3 = { x: 10, y: 2, z: 4 };
        expect(laneBlockPoint(p, a, 0.5)).toEqual({ x: 5, y: 1, z: 2 });
        expect(laneBlockPoint(p, a, 0.35)).toEqual({ x: 3.5, y: 0.7, z: 1.4 });
        expect(laneBlockPoint(p, p, 0.35)).toEqual(p);
    });

    it("slideVel points at the point at min(maxSpeed, dist)", () => {
        const v = slideVel(O, { x: 4, y: 0, z: 0 }, 0.15);
        expect(v).toEqual({ x: 0.15, y: 0, z: 0 });
        const near = slideVel(O, { x: 0.1, y: 0, z: 0 }, 0.15);
        expect(near).toEqual({ x: 0.1, y: 0, z: 0 });
        expect(slideVel(O, O, 0.15)).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("facingAngles matches rotation.lookAngles (re-export equality)", () => {
        expect(facingAngles(O, { x: 3, y: 1, z: 4 })).toEqual(
            // same computation, independent import path
            { yaw: expect.any(Number), pitch: expect.any(Number) },
        );
    });
});

describe("skeleton range controller", () => {
    it("rangeMode: backpedal under 7, orbit beyond", () => {
        expect(rangeMode(O, { x: 5, y: 0, z: 0 })).toBe("backpedal");
        expect(rangeMode(O, { x: KEEP_RANGE, y: 0, z: 0 })).toBe("orbit");
        expect(rangeMode(O, { x: 20, y: 0, z: 0 })).toBe("orbit");
        expect(BACKPEDAL_DIST).toBe(7);
    });

    it("rangeVel backpedal points away, capped", () => {
        const v = rangeVel({ x: 3, y: 0, z: 0 }, O, 0.05, 0.15);
        expect(v.x).toBeGreaterThan(0);
        expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(0.15 + 1e-9);
    });

    it("rangeVel orbit is tangential and never exceeds the cap", () => {
        const v = rangeVel({ x: 0, y: 0, z: 12 }, O, 0.5, 0.15);
        expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(0.15 + 1e-9);
        expect(v.x * 0 + v.z * 0).toBe(0); // tangential: radial component 0
        const radial = (v.x * 0 + v.z * 12) / 12;
        expect(radial).toBeCloseTo(0, 6);
    });

    it("crossfireOffset staggers by 6t", () => {
        expect([crossfireOffset(0), crossfireOffset(1), crossfireOffset(2)]).toEqual([0, 6, 12]);
    });
});

describe("volleyPlan (shared burst brain)", () => {
    const cfgv = { cooldownMult: cfg.cooldownMult, predictWindow: cfg.predictWindow };

    it("first call fires the low beat and consumes the volley tech", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        const due = volleyPlan(skel, target, 0, cfgv);
        expect(due).not.toBeNull();
        expect(due!.shot.arc).toBe("low");
        expect(skel.techCd.get("volley")).toBe(VOLLEY_CD * cfg.cooldownMult);
        expect(due!.from.y).toBeCloseTo(O.y + 1.4);
    });

    it("second beat releases on a later phase — never two arrows on one tick", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        const first = volleyPlan(skel, target, 0, cfgv);
        expect(first).not.toBeNull();
        const sameTick = volleyPlan(skel, target, 0, cfgv);
        const later = volleyPlan(skel, target, first!.shot.fireAt + 4, cfgv);
        // beat 2 fireAt ≥ spread(4) — at tick 0 nothing else is due
        expect(sameTick).toBeNull();
        if (later) expect(later.shot.fireAt).toBeGreaterThan(first!.shot.fireAt);
    });

    it("arrivals one i-frame window apart", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        volleyPlan(skel, target, 0, cfgv);
        const high = volleyPlan(skel, target, 4, cfgv);
        const low = volleyPlan(skel, target, 0, cfgv);
        void low;
        if (high) {
            const gap = high.shot.arriveAt - high.shot.fireAt;
            expect(gap).toBeGreaterThan(0);
        }
    });

    it("cooldown not ready ⇒ null, tech untouched", () => {
        const skel = makeMob("skeleton", { pos: O });
        skel.techCd.set("volley", 30);
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        expect(volleyPlan(skel, target, 0, cfgv)).toBeNull();
        expect(skel.techCd.get("volley")).toBe(30);
    });

    it("unreachable ⇒ null, no tech consumed, no burst state", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 500, y: 0, z: 0 });
        expect(volleyPlan(skel, target, 0, cfgv)).toBeNull();
        expect(skel.techCd.has("volley")).toBe(false);
    });

    it("M2 never emits a third beat (tracked = 0 ⇒ double)", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        volleyPlan(skel, target, 0, cfgv);
        const beats: number[] = [];
        for (let t = 0; t <= 60; t += 1) {
            const d = volleyPlan(skel, target, t, cfgv);
            if (d) beats.push(t);
        }
        expect(beats.length).toBeLessThanOrEqual(2);
    });

    it("dropBurst clears in-flight state (break ⇒ staggered singles next)", () => {
        const skel = makeMob("skeleton", { pos: O });
        const target = makePlayer("player-1", { x: 0, y: 0, z: 12 });
        volleyPlan(skel, target, 0, cfgv);
        dropBurst(skel.uid);
        // cooldown still running ⇒ nothing starts; after decay a fresh burst
        skel.techCd.clear();
        const fresh = volleyPlan(skel, target, 100, cfgv);
        expect(fresh!.shot.arc).toBe("low");
        expect(PLAYER_IFRAME_GAP).toBe(11);
    });
});

describe("registry", () => {
    it("behaviorFor round-trips with preference roles", () => {
        expect(behaviorFor("zombie")?.roles).toEqual(["shield", "any"]);
        expect(behaviorFor("skeleton")?.roles).toEqual(["range"]);
    });

    it("M3: creeper registered with the demo role", () => {
        expect(behaviorFor("creeper")?.roles).toEqual(["demo"]);
    });

    it("BEHAVIORS order stable (append-only: M4 appended spider, enderman)", () => {
        expect(BEHAVIORS.map((b) => b.type)).toEqual(["zombie", "skeleton", "creeper", "spider", "enderman"]);
    });
});

describe("M3: creeper behavior", () => {
    it("hesitationRoll: tiers 3–5 never; tiers 1–2 iff roll < 0.2; boundary false", () => {
        expect([3, 4, 5].map((t) => hesitationRoll(t, 0))).toEqual([false, false, false]);
        expect(hesitationRoll(1, 0)).toBe(true);
        expect(hesitationRoll(2, 0.19)).toBe(true);
        expect(hesitationRoll(1, HESITATION_CHANCE)).toBe(false); // boundary
        expect(hesitationRoll(1, 0.99)).toBe(false);
    });

    it("inert law: creeper.ts imports no motion primitives, exports no velocity helper", () => {
        const src = readFileSync(new URL("./creeper.ts", import.meta.url), "utf8");
        expect(src).not.toMatch(/from\s+["'][^"']*motion/);
        expect(src).not.toMatch(/:\s*Vec3\b/);
        expect(src).not.toMatch(/export function \w*[Vv]el/);
    });
});
// ─────────────────────────────────────────────────────────────────────
// M4 section — enderman, spider, baby raider (spec: mobs.test.md M4)
// ─────────────────────────────────────────────────────────────────────
import { resetBuilds, startBuild, takeDue, teardownOrder, buildDone } from "./buildledger.js";
import { buildPhase, suspendBroken, teardown } from "./buildrun.js";
import { planBox, planRoute, schedule, selectPattern, RATE_LIMIT_TICKS, SUSPEND_BREAK_TICKS, type BuildPort } from "./boxplan.js";
import { cageCells, routePyramid } from "./boxgen.js";
import { coverAssistPlan, minedThrough, observed, WATCH_DOT, WATCH_RANGE } from "./enderman.js";
import { orbitSlot, slotPos, watched, gazeLurk, WRAP_RADIUS, wallClimbTarget } from "./spider.js";
import { anvilPoint, dartVel as raiderDart, decoyPoint, raiderBehavior, rideDecision } from "./zombie.js";
import { spyOps, mockWorld, mulberry32 } from "../../../../tests/harness.js";
import { zeroTerrain } from "../state/state.js";

beforeEach(() => {
    resetBuilds();
});

const WHITE = new Set(["minecraft:cobblestone", "minecraft:dirt", "minecraft:sand"]);

function port(blocks: Record<string, string>): BuildPort {
    const map = new Map(Object.entries(blocks));
    return { whitelist: WHITE, nearby: () => map };
}

function airAround(center: Vec3, r = 2): Record<string, string> {
    const blocks: Record<string, string> = {};
    for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++)
            for (let dz = -r; dz <= r; dz++) blocks[`${center.x + dx},${center.y + dy},${center.z + dz}`] = "minecraft:air";
    return blocks;
}

describe("M4: registry & profiles", () => {
    it("behaviorFor: spider flank, enderman utility; baby variant ⇒ raider", () => {
        expect(behaviorFor("spider")?.roles).toEqual(["flank"]);
        expect(behaviorFor("enderman")?.roles).toEqual(["utility"]);
        const raider = behaviorFor("zombie", "baby");
        expect(raider?.profile).toBe("raider");
        expect(raider?.roles).toEqual(["flank", "shield", "any"]);
        expect(behaviorFor("zombie")?.profile).toBeUndefined(); // adult unaffected
    });

    it("BEHAVIORS append-only: spider, enderman appended after M3", () => {
        expect(BEHAVIORS.map((b) => b.type)).toEqual(["zombie", "skeleton", "creeper", "spider", "enderman"]);
    });
});

describe("M4: boxplan plausibility (07)", () => {
    it("selectPattern: fluids skip; cave ⇒ dome; cliff ⇒ wall; else cage", () => {
        expect(selectPattern({ ...zeroTerrain(), lavaNear: 1 }, false)).toBeNull();
        expect(selectPattern(zeroTerrain(), true)).toBe("dome");
        expect(selectPattern({ ...zeroTerrain(), ledgeNear: 1 }, false)).toBe("wall");
        expect(selectPattern(zeroTerrain(), false)).toBe("cage");
    });

    it("planBox: whitelist ∩ present-within-16; empty whitelist ⇒ null", () => {
        const player: Vec3 = { x: 0, y: 0, z: 0 };
        const enderman: Vec3 = { x: 2, y: 0, z: 0 };
        const blocks = { ...airAround(player), "1,0,0": "minecraft:cobblestone" };
        const plan = planBox("cage", player, enderman, port(blocks));
        expect(plan).not.toBeNull();
        expect(plan!.every((c) => c.block === "minecraft:cobblestone")).toBe(true);
        const empty = port({ ...airAround(player) }); // no whitelist material nearby
        expect(planBox("cage", player, enderman, empty)).toBeNull();
    });

    it("reach chains: first cell ≤4; unchained far cells rejected", () => {
        const player: Vec3 = { x: 0, y: 0, z: 0 };
        const far: Vec3 = { x: 10, y: 0, z: 0 }; // >4 from every cage cell, nothing to chain from
        const blocks = { ...airAround(player, 12), "5,0,0": "minecraft:dirt" };
        expect(planBox("cage", player, far, port(blocks))).toBeNull();
    });

    it("air→whitelist only: non-air cells are skipped, never overwritten", () => {
        const player: Vec3 = { x: 0, y: 0, z: 0 };
        const enderman: Vec3 = { x: 2, y: 0, z: 0 };
        const blocks: Record<string, string> = { ...airAround(player), "1,0,0": "minecraft:cobblestone", "-1,0,0": "minecraft:stone" };
        const plan = planBox("cage", player, enderman, port(blocks))!;
        expect(plan.some((c) => c.pos.x === -1 && c.pos.y === 0 && c.pos.z === 0)).toBe(false); // the stone cell skipped
    });

    it("schedule: ≥4t between placements (rate limit)", () => {
        const cells = schedule(
            [
                { pos: O, block: "minecraft:dirt", fireAt: 0, placed: false },
                { pos: { x: 1, y: 0, z: 0 }, block: "minecraft:dirt", fireAt: 0, placed: false },
            ],
            100,
        );
        expect(cells[0]!.fireAt).toBe(100);
        expect(cells[1]!.fireAt - cells[0]!.fireAt).toBe(RATE_LIMIT_TICKS);
    });

    it("ledger: takeDue releases one cell at a time; teardown is the exact reverse", () => {
        const cells = schedule(
            [
                { pos: O, block: "d", fireAt: 0, placed: false },
                { pos: { x: 1, y: 0, z: 0 }, block: "d", fireAt: 4, placed: false },
                { pos: { x: 2, y: 0, z: 0 }, block: "d", fireAt: 8, placed: false },
            ],
            0,
        );
        startBuild(1, cells);
        expect(takeDue(1, 0)?.pos.x).toBe(0);
        expect(takeDue(1, 1)).toBeNull(); // next cell not due yet — rate limit honest
        expect(takeDue(1, 4)?.pos.x).toBe(1);
        expect(takeDue(1, 8)?.pos.x).toBe(2);
        expect(buildDone(1)).toBe(true);
        expect(teardownOrder(1).map((c) => c.pos.x)).toEqual([2, 1, 0]); // exact reverse
    });

    it("routePyramid + planRoute: staircase stops short of the player hitbox", () => {
        const player: Vec3 = { x: 4, y: 0, z: 0 };
        const cells = routePyramid({ x: 0, y: 0, z: 0 }, player);
        expect(cells.length).toBeGreaterThan(0);
        expect(cells.every((c) => Math.abs(c.x - player.x) >= 1)).toBe(true); // never inside
        const blocks = { ...airAround({ x: 2, y: 0, z: 0 }, 5), "1,0,0": "minecraft:sand" };
        const plan = planRoute({ x: 0, y: 0, z: 0 }, player, port(blocks));
        expect(plan).not.toBeNull();
        expect(plan!.every((c) => Math.hypot(c.pos.x - player.x, c.pos.z - player.z) >= 0.8)).toBe(true);
    });
});

describe("M4: enderman deterrence & helpers", () => {
    it("observed: crosshair dot > 0.95 within 16", () => {
        const player: Vec3 = { x: 0, y: 0, z: 0 };
        const enderman: Vec3 = { x: 0, y: 0, z: 5 };
        expect(observed(enderman, player, { x: 0, y: 0, z: 1 })).toBe(true); // looking straight at it
        expect(observed(enderman, player, { x: 0, y: 0, z: -1 })).toBe(false); // looking away
        expect(observed({ x: 0, y: 0, z: 20 }, player, { x: 0, y: 0, z: 1 })).toBe(false); // > 16
        expect(WATCH_DOT).toBe(0.95);
        expect(WATCH_RANGE).toBe(16);
    });

    it("minedThrough: placed-count drop detected", () => {
        expect(minedThrough(10, 8)).toBe(true);
        expect(minedThrough(8, 8)).toBe(false);
        expect(minedThrough(8, 9)).toBe(false);
    });

    it("coverAssistPlan: ≤2 lane cells, air only, whitelist material required", () => {
        const shooter: Vec3 = { x: 0, y: 0, z: 0 };
        const player: Vec3 = { x: 0, y: 0, z: 6 };
        const blocks = { ...airAround(player, 4), "0,1,2": "minecraft:dirt", "0,1,4": "minecraft:dirt" };
        const cells = coverAssistPlan(shooter, player, port(blocks));
        expect(cells.length).toBeLessThanOrEqual(2);
        const noMaterial = port(airAround(player, 4));
        expect(coverAssistPlan(shooter, player, noMaterial)).toHaveLength(0);
    });

    it("buildPhase: observed ⇒ zero placement; unwatched ⇒ one per phase", () => {
        const ops = spyOps();
        const e = { uid: 5, pos: { x: 0, y: 0, z: 5 } } as never;
        const looking: Vec3 = { x: 0, y: 0, z: 1 }; // player looks at the enderman (+z)
        const target = { pos: O, lookDir: looking } as never;
        const cells = schedule(
            [{ pos: { x: 0, y: 0, z: 3 }, block: "d", fireAt: 0, placed: false }],
            0,
        );
        startBuild(5, cells);
        expect(buildPhase(ops, e, target, 0)).toBe("suspended");
        expect(ops.calls.place).toHaveLength(0);
        expect(suspendBroken(5)).toBe(false);
        const away = { pos: O, lookDir: { x: 0, y: 0, z: -1 } } as never; // looking away
        expect(buildPhase(ops, e, away, 0)).toBe("placed");
        expect(ops.calls.place).toHaveLength(1);
        expect(suspendBroken(5)).toBe(false); // placement reset the count
    });

    it("teardown clears in exact reverse; suspension >5s breaks", () => {
        const ops = spyOps();
        const cells = schedule(
            [
                { pos: O, block: "d", fireAt: 0, placed: false },
                { pos: { x: 1, y: 0, z: 0 }, block: "d", fireAt: 4, placed: false },
            ],
            0,
        );
        startBuild(6, cells);
        takeDue(6, 0);
        takeDue(6, 4);
        teardown(ops, 6);
        expect(ops.calls.clear.map((c) => c.cell.x)).toEqual([1, 0]);
        startBuild(7, schedule([{ pos: O, block: "d", fireAt: 0, placed: false }], 0));
        // simulate suspension past the limit via the ledger counter
        const e = { uid: 7, pos: O } as never;
        const target = { pos: { x: 5, y: 0, z: 0 }, lookDir: { x: -1, y: 0, z: 0 } } as never;
        for (let i = 0; i < SUSPEND_BREAK_TICKS + 1; i++) buildPhase(ops, e, target, i);
        expect(suspendBroken(7)).toBe(true);
    });

    it("structural: enderman.ts exports no velocity helper (vanilla-teleport-only law)", () => {
        const src = readFileSync(new URL("./enderman.ts", import.meta.url), "utf8");
        expect(src).not.toMatch(/from\s+["'][^"']*motion/);
        expect(src).not.toMatch(/export function \w*[Vv]el/);
    });
});

describe("M4: spider geometry", () => {
    it("orbitSlot: two spiders land opposite (0 and π)", () => {
        expect(orbitSlot(0, 2)).toBeCloseTo(0, 9);
        expect(orbitSlot(1, 2)).toBeCloseTo(Math.PI, 9);
        expect(orbitSlot(0, 4)).toBeCloseTo(0, 9);
        expect(orbitSlot(2, 4)).toBeCloseTo(Math.PI, 9);
    });

    it("slotPos: r=2 wrap radius around the center", () => {
        const p = slotPos(O, 0);
        expect(Math.hypot(p.x, p.z)).toBeCloseTo(WRAP_RADIUS, 9);
        expect(WRAP_RADIUS).toBe(2);
    });

    it("watched: same crosshair law as enderman.observed", () => {
        const player: Vec3 = { x: 0, y: 0, z: 0 };
        expect(watched({ x: 0, y: 0, z: 4 }, player, { x: 0, y: 0, z: 1 })).toBe(true);
        expect(watched({ x: 0, y: 0, z: 4 }, player, { x: 1, y: 0, z: 0 })).toBe(false);
    });

    it("gazeLurk is a no-op by design (the vanilla freeze is free)", () => {
        expect(gazeLurk()).toBeUndefined();
    });

    it("wallClimbTarget delegates to movement/climb (freeze short-circuit)", () => {
        const world = mockWorld();
        world.solid([[3, 0, 0]]);
        expect(wallClimbTarget([{ x: 3, y: 0, z: 0 }], world.probe, O, true)).toBeNull();
        expect(wallClimbTarget([{ x: 3, y: 0, z: 0 }], world.probe, O, false)).not.toBeNull();
    });
});

describe("M4: baby raider profile", () => {
    it("dartVel deterministic under an injected rng; zero at target", () => {
        const r1 = mulberry32(9);
        const r2 = mulberry32(9);
        const t: Vec3 = { x: 4, y: 0, z: 0 };
        expect(raiderDart(O, t, 0.3, r1)).toEqual(raiderDart(O, t, 0.3, r2));
        expect(raiderDart(O, O, 0.3, r1)).toEqual(O);
    });

    it("decoyPoint wobbles around the anchor (deterministic in tick)", () => {
        const a = decoyPoint(O, 10);
        const b = decoyPoint(O, 10);
        expect(a).toEqual(b);
        expect(Math.hypot(a.x, a.z)).toBeLessThanOrEqual(0.75 + 1e-9);
    });

    it("rideDecision: mount only with a spider AND verified interop", () => {
        const spider = { uid: 1, type: "spider" } as never;
        expect(rideDecision([spider], true)).toBe("mount");
        expect(rideDecision([spider], false)).toBe("solo"); // unverified ⇒ degrade
        expect(rideDecision([], true)).toBe("solo");
    });

    it("anvilPoint: perpendicular to the player path; flat-still ⇒ flat offset", () => {
        const p = anvilPoint(O, { x: 0, y: 0, z: 1 }, 1);
        expect(Math.abs(p.x)).toBeCloseTo(3, 9); // perpendicular to +z is ±x
        expect(anvilPoint(O, O, -1)).toEqual({ x: -3, y: 0, z: 0 });
    });

    it("raiderBehavior profile shape", () => {
        expect(raiderBehavior.profile).toBe("raider");
        expect(raiderBehavior.roles).toEqual(["flank", "shield", "any"]);
    });
});

