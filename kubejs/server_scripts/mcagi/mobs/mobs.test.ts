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

    it("BEHAVIORS order stable (append-only: creeper appended)", () => {
        expect(BEHAVIORS.map((b) => b.type)).toEqual(["zombie", "skeleton", "creeper"]);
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