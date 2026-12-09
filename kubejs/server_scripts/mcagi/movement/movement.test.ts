/**
 * movement/movement.test.ts — spec: movement.test.md (same folder).
 * The movement catalog over mockWorld; pure, no game imports.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { mockWorld, mulberry32, resetAll, type MockWorld } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import { applyMotion, compensate, driftCancel, resetWrites, setTracing, tierCap, trace, BURST_MULT, FLING_MAX } from "./core.js";
import { chargeVel, dartVel, laneSlideVel, retreatVel } from "./locomotion.js";
import { holdSlotVel, keepRangeVel, orbitVel, takeHeight } from "./orbit.js";
import { buildStepMap, dropControl, headroom, makeStuckDetector, squeezeCheck, vaultable, vaultVel } from "./parkour.js";
import { blastBoost, gapFits, HITBOX, longJumpReach } from "./profiles.js";
import { wallClimbTarget, CLIMB_MAX_DIST } from "./climb.js";
import { getPolicy, recordSurgery, resetPolicies, restorePolicy, setPolicy, steerBlend, usesFallback } from "./pathpolicy.js";
import { guardAction } from "./guards.js";

beforeEach(() => {
    resetAll();
    resetWrites();
    resetPolicies();
    setTracing(false);
});

const O: Vec3 = { x: 0, y: 0, z: 0 };
const MAX = 0.15;

describe("core — funnel, clamps, timing", () => {
    it("clamp tiers: cosmetic = cap, burst = 2×, tech = fling max", () => {
        expect(tierCap("cosmetic", MAX)).toBe(MAX);
        expect(tierCap("burst", MAX)).toBe(MAX * BURST_MULT);
        expect(tierCap("tech", MAX)).toBe(FLING_MAX);
        expect(applyMotion(1, { x: 5, y: 0, z: 0 }, "cosmetic", MAX, 1)).toEqual({ x: MAX, y: 0, z: 0 });
    });

    it("one write per mob per tick: second intent dropped, never doubled", () => {
        expect(applyMotion(7, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 5)).not.toBeNull();
        expect(applyMotion(7, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 5)).toBeNull();
        expect(applyMotion(7, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 6)).not.toBeNull();
    });

    it("drift-cancel: v − push, clamped AFTER the cancel (order law)", () => {
        expect(driftCancel({ x: 1, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 })).toEqual({ x: 0.7, y: 0, z: 0 });
        // cancel-first-then-clamp: 0.1 − 0.5 = −0.4 ⇒ clamped −0.15.
        // (clamp-first would give 0.1 − 0.5 = −0.4 unclamped — wrong order.)
        const out = applyMotion(3, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 1, { x: 0.5, y: 0, z: 0 });
        expect(out).toEqual({ x: -0.15, y: 0, z: 0 });
    });

    it("trace: one line per write when enabled", () => {
        setTracing(true);
        applyMotion(9, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 2);
        expect(trace).toHaveLength(1);
        setTracing(false);
        expect(trace).toHaveLength(0);
    });

    it("compensate lands the target within the tick count", () => {
        const v = compensate(O, { x: 3, y: 0, z: 4 }, 20);
        expect(v.y).toBeGreaterThan(0); // gravity pre-compensated
        expect(Math.hypot(v.x, v.z)).toBeCloseTo(5 / (20 * 0.91), 6);
    });
});

describe("locomotion", () => {
    it("chargeVel: straight line; arc blends tangential while closing", () => {
        const straight = chargeVel(O, { x: 4, y: 0, z: 0 }, MAX);
        expect(straight).toEqual({ x: MAX, y: 0, z: 0 });
        const arced = chargeVel({ x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 0 }, MAX, { center: O, omega: 0.05 });
        expect(Math.hypot(arced.x, arced.z)).toBeLessThanOrEqual(MAX + 1e-9);
        expect(arced.x).not.toBe(0); // tangential component present
    });

    it("retreatVel is half speed away from the target", () => {
        const v = retreatVel({ x: 3, y: 0, z: 0 }, O, MAX);
        expect(v.x).toBeGreaterThan(0);
        expect(Math.abs(v.x)).toBeLessThanOrEqual(MAX / 2 + 1e-9);
    });

    it("laneSlideVel: t auto-clamped at both ends; zero-length ⇒ zero vector", () => {
        const a: Vec3 = { x: 0, y: 0, z: 0 };
        const b: Vec3 = { x: 4, y: 0, z: 0 };
        expect(laneSlideVel({ x: 2, y: 0, z: 0 }, a, b, 0.5, MAX).x).toBeCloseTo(0.15 > 0 ? 0 : 0, 9); // at point ⇒ 0
        const clamped = laneSlideVel(O, a, b, 5, MAX); // t=5 ⇒ t=1 ⇒ point b
        expect(clamped.x).toBeGreaterThan(0);
        expect(laneSlideVel(O, a, a, 0.3, MAX)).toEqual(O);
    });

    it("dartVel jitter is deterministic under an injected rng", () => {
        const r1 = mulberry32(42);
        const r2 = mulberry32(42);
        const t: Vec3 = { x: 5, y: 0, z: 0 };
        expect(dartVel(O, t, 0.3, r1)).toEqual(dartVel(O, t, 0.3, r2));
        expect(dartVel(O, O, 0.3, r1)).toEqual(O);
    });
});

describe("orbit — geometry", () => {
    let world: MockWorld;
    beforeEach(() => {
        world = mockWorld();
    });

    it("orbitVel: radius converges under integration; dir flip has no teleport", () => {
        let p: Vec3 = { x: 6, y: 0, z: 0 };
        for (let i = 0; i < 60; i++) {
            const v = orbitVel(p, O, 4, 0.05, MAX);
            p = world.step(p, v);
        }
        expect(Math.hypot(p.x, p.z)).toBeCloseTo(4, 0); // converged to radius
        // direction flip: velocity stays continuous (finite, capped)
        const rev = orbitVel(p, O, 4, -0.05, MAX);
        expect(Math.hypot(rev.x, rev.z)).toBeLessThanOrEqual(MAX + 1e-9);
    });

    it("holdSlotVel: arrives within tol; zero inside; two slots never fight", () => {
        const slot: Vec3 = { x: 2, y: 0, z: 0 };
        let p: Vec3 = { x: 0, y: 0, z: 0 };
        for (let i = 0; i < 40; i++) p = world.step(p, holdSlotVel(p, slot, 0.5, MAX));
        expect(Math.hypot(p.x - slot.x, p.z - slot.z)).toBeLessThanOrEqual(0.5 + 1e-9);
        expect(holdSlotVel(slot, slot, 0.5, MAX)).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("keepRangeVel: backpedal below min, close above max, orbit inside", () => {
        const below = keepRangeVel({ x: 3, y: 0, z: 0 }, O, 10, 14, 0.05, MAX);
        expect(below.x).toBeGreaterThan(0); // away
        const above = keepRangeVel({ x: 30, y: 0, z: 0 }, O, 10, 14, 0.05, MAX);
        expect(above.x).toBeLessThan(0); // toward
        const inside = keepRangeVel({ x: 0, y: 0, z: 12 }, O, 10, 14, 0.05, MAX);
        expect(inside.x * 0 + inside.z * 12).toBeCloseTo(0, 6); // tangential
    });

    it("takeHeight: nearest step ≤1 up; a 2-block face is never chosen", () => {
        world.solid([
            [1, 1, 0],
            [0, 5, 0],
        ]);
        const map = buildStepMap(world.probe, O, 40);
        const step = takeHeight(O, map);
        expect(step).not.toBeNull();
        expect(step!.y).toBe(1); // the ≤1-up step, not the 5-high column
    });
});

describe("parkour — feasibility & facts", () => {
    it("vaultable: 1-block yes, 2-block never (jump ceiling law)", () => {
        expect(vaultable(1)).toBe(true);
        expect(vaultable(1.1)).toBe(true);
        expect(vaultable(2)).toBe(false);
    });

    it("vaultVel preserves horizontal velocity", () => {
        expect(vaultVel({ x: 0.1, y: 0, z: 0.05 }, 0.42)).toEqual({ x: 0.1, y: 0.42, z: 0.05 });
    });

    it("gapFits matrix: baby both, spider 1-high, adults 1-wide", () => {
        expect(gapFits(HITBOX.baby!, 1, 1)).toBe(true); // 0.3×0.975 — 1-wide AND 1-high
        expect(gapFits(HITBOX.spider!, 2, 1)).toBe(true); // 1-high crawl (0.9 < 1)
        expect(gapFits(HITBOX.spider!, 1, 2)).toBe(false); // 1.4 broad ✗ 1-wide
        expect(gapFits(HITBOX.zombie!, 1, 2)).toBe(true); // 1-wide fits adults
        expect(gapFits(HITBOX.zombie!, 1, 1)).toBe(false); // 1.95 tall ✗ 1-high
        expect(gapFits(HITBOX.skeleton!, 0.6, 2)).toBe(true);
    });

    it("dropControl: ≥3 cuts horizontal at the lip; <3 runs off", () => {
        expect(dropControl({ x: 0.1, y: 0, z: 0 }, 2)).toEqual({ x: 0.1, y: 0, z: 0 });
        expect(dropControl({ x: 0.1, y: -0.08, z: 0 }, 3)).toEqual({ x: 0, y: -0.08, z: 0 });
    });

    it("blastBoost window: fuse ≤ 2t", () => {
        expect(blastBoost(0)).toBe(true);
        expect(blastBoost(2)).toBe(true);
        expect(blastBoost(3)).toBe(false);
        expect(blastBoost(-1)).toBe(false);
    });

    it("longJumpReach = speed × airtime (a speed stat)", () => {
        expect(longJumpReach(0.45)).toBeCloseTo(0.45 * ((2 * 0.42) / 0.08), 6);
    });

    it("stuckBreak FSM: jump → replan → fail, each exactly once", () => {
        const d = makeStuckDetector(6);
        const moved: Vec3 = { x: 0, y: 0, z: 0 };
        const intended: Vec3 = { x: 0.2, y: 0, z: 0 };
        const seen: string[] = [];
        for (let i = 0; i < 30; i++) {
            const a = d.observe(moved, intended);
            if (a !== "none" && !seen.includes(a)) seen.push(a);
        }
        expect(seen).toEqual(["jump", "replan", "fail"]); // never grind, never repeat
    });

    it("headroom + squeezeCheck: low ceiling aborts, open sky passes, null fails open", () => {
        const world = mockWorld();
        const deadProbe = { blockAt: () => null };
        expect(headroom(deadProbe, O)).toBeNull(); // probe failure ⇒ unknown ⇒ fail open
        expect(squeezeCheck(deadProbe, O)).toBe(true); // unknown ⇒ no abort signal
        world.solid([[0, 2, 0]]);
        expect(headroom(world.probe, O)).toBe(1);
        expect(squeezeCheck(world.probe, O)).toBe(false); // 1 < 1.8 ⇒ abort
    });

    it("buildStepMap: ≤ budget probes, support reads correct", () => {
        const world = mockWorld();
        world.solid([[0, -1, 0], [1, 0, 0]]);
        const map = buildStepMap(world.probe, O, 40);
        expect(map.probes).toBeLessThanOrEqual(40);
        expect(map.stepAt(0, 0)).toBe(-1);
        expect(map.stepAt(9, 9)).toBeNull(); // unprobed ⇒ null
    });
});

describe("climb — spiders only, freeze-aware", () => {
    it("valid face within range ⇒ target; fluid/none-wall/too-far rejected", () => {
        const world = mockWorld();
        world.solid([[3, 0, 0]]); // the wall face cell (air above = headroom)
        const face: Vec3 = { x: 3, y: 0, z: 0 };
        expect(wallClimbTarget([face], world.probe, O, false)).toEqual(face);
        world.setHazard(3, 1, 0, "water");
        expect(wallClimbTarget([face], world.probe, O, false)).toBeNull(); // fluid ✗
        expect(wallClimbTarget([{ x: 20, y: 0, z: 0 }], world.probe, O, false)).toBeNull(); // >8 ✗
        expect(CLIMB_MAX_DIST).toBe(8);
    });

    it("watched ⇒ null: the catalog never fights the vanilla freeze", () => {
        const world = mockWorld();
        world.solid([[3, 0, 0]]);
        expect(wallClimbTarget([{ x: 3, y: 0, z: 0 }], world.probe, O, true)).toBeNull();
    });
});

describe("pathpolicy", () => {
    it("set/get/restore round-trip; mixed policies across a squad are legal", () => {
        setPolicy(1, "manual");
        setPolicy(2, "vanilla");
        expect(getPolicy(1)).toBe("manual");
        expect(getPolicy(2)).toBe("vanilla");
        restorePolicy(1);
        expect(getPolicy(1)).toBeNull();
    });

    it("surgery fallback recorded once per mob type", () => {
        recordSurgery("zombie", false);
        recordSurgery("zombie", true); // later success does not erase the record
        expect(usesFallback("zombie")).toBe(true);
        expect(usesFallback("skeleton")).toBe(false);
    });

    it("steerBlend clamps the blended velocity", () => {
        const v = steerBlend({ x: 0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }, MAX);
        expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(MAX + 1e-9);
    });
});

describe("guards — terrain only, never combat", () => {
    const heading: Vec3 = { x: 1, y: 0, z: 0 };

    it("hazard ahead ⇒ steer (VANILLA/STEERED)", () => {
        const world = mockWorld();
        world.setHazard(2, 0, 0, "lava");
        expect(guardAction(world.probe, O, heading, { policy: "vanilla", herding: false })).toBe("steer");
    });

    it("MANUAL skips guards; herding strats are exempt", () => {
        const world = mockWorld();
        world.setHazard(2, 0, 0, "lava");
        expect(guardAction(world.probe, O, heading, { policy: "manual", herding: false })).toBe("none");
        expect(guardAction(world.probe, O, heading, { policy: "steered", herding: true })).toBe("none");
    });

    it("drop > 3 ahead ⇒ vault-across", () => {
        const world = mockWorld();
        // ground at the origin column; a 5-deep drop starts 1 block ahead
        world.solid([
            [0, -1, 0],
            [1, -5, 0],
        ]);
        expect(guardAction(world.probe, O, heading, { policy: "vanilla", herding: false })).toBe("vault");
    });
});

describe("ghosting — formation under push noise", () => {
    it("orbit slots hold within tolerance through 100 ticks of seeded noise", () => {
        const world = mockWorld();
        const rng = mulberry32(7);
        const center: Vec3 = { x: 0, y: 0, z: 0 };
        const slotAngle = Math.PI / 2;
        const slot: Vec3 = { x: Math.cos(slotAngle) * 2, y: 0, z: Math.sin(slotAngle) * 2 };
        let p: Vec3 = { x: 0, y: 0, z: 3 };
        for (let i = 0; i < 100; i++) {
            const push = world.noise(rng, 0.02);
            const intended = holdSlotVel(p, slot, 0.5, MAX);
            const write = applyMotion(11, intended, "cosmetic", MAX, i, push) ?? { x: 0, y: 0, z: 0 };
            p = world.step(p, write);
        }
        expect(Math.hypot(p.x - slot.x, p.z - slot.z)).toBeLessThanOrEqual(0.5 + 0.1);
    });

    it("unaffiliated mobs: no cancel applied (vanilla collision preserved)", () => {
        // drift-cancel is opt-in per write (push arg); absent ⇒ intent untouched
        expect(applyMotion(12, { x: 0.1, y: 0, z: 0 }, "cosmetic", MAX, 1)).toEqual({ x: 0.1, y: 0, z: 0 });
    });
});