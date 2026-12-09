/**
 * primitives/fuse.test.ts — spec: fuse.test.md (same folder, M3 WP1).
 * L5 seam + fuse timing math. Pure, deterministic; no game imports.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { resetAll, spyOps } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import { ARROW_CONSTS, len, simulate } from "./arrow.js";
import { FLING_MAX_SPEED, solveFling } from "./motion.js";
import {
    CHARGE_MIN_TIER,
    DEFAULT_FUSE,
    charge,
    chargeAllowed,
    defuse,
    prime,
    remainingFuse,
    strikeDelay,
} from "./fuse.js";
import { NULL_OPS } from "./_types.js";

beforeEach(() => resetAll());

const O: Vec3 = { x: 0, y: 0, z: 0 };

describe("seam", () => {
    it("NULL_OPS includes the L5 ops as callable no-ops", () => {
        expect(() => {
            NULL_OPS.prime(1, 30);
            NULL_OPS.defuse(1);
            NULL_OPS.charge(1, true);
        }).not.toThrow();
    });

    it("prime/defuse wrappers issue exactly one ops call with the right ids", () => {
        const ops = spyOps();
        prime(ops, 7);
        expect(ops.calls.prime).toEqual([{ mobUid: 7, fuseTicks: DEFAULT_FUSE }]);
        prime(ops, 7, 40);
        expect(ops.calls.prime[1]).toEqual({ mobUid: 7, fuseTicks: 40 });
        defuse(ops, 7);
        expect(ops.calls.defuse).toEqual([{ mobUid: 7 }]);
    });
});

describe("constants (regression lock)", () => {
    it("DEFAULT_FUSE is the vanilla expiry; CHARGE_MIN_TIER is 4", () => {
        expect(DEFAULT_FUSE).toBe(30);
        expect(CHARGE_MIN_TIER).toBe(4);
    });
});

describe("fuse timing math", () => {
    it("remainingFuse: full at prime, decreases 1/tick, clamped ≥ 0", () => {
        expect(remainingFuse(0, 30, 0)).toBe(30);
        expect(remainingFuse(0, 30, 12)).toBe(18);
        expect(remainingFuse(0, 30, 30)).toBe(0);
        expect(remainingFuse(0, 30, 200)).toBe(0);
        let prev = 30;
        for (let t = 0; t <= 200; t++) {
            const r = remainingFuse(0, 30, t);
            expect(r).toBeLessThanOrEqual(prev);
            expect(r).toBeGreaterThanOrEqual(0);
            prev = r;
        }
    });

    it("strikeDelay: positive when flight beats the fuse; null when it can't", () => {
        expect(strikeDelay(30, 10)).toBe(18); // 30 − 10 − margin 2
        expect(strikeDelay(30, 10, 0)).toBe(20); // custom margin widens
        expect(strikeDelay(10, 10)).toBeNull(); // flight ≥ fuse ⇒ never late
        expect(strikeDelay(30, 29)).toBeNull();
    });

    it("solver consumes the remaining fuse — the full fuse lands late", () => {
        const to: Vec3 = { x: 4, y: 0, z: 3 };
        const remaining = 12; // struck 18t into a 30t fuse
        const v = solveFling(O, to, remaining);
        expect(v).not.toBeNull();
        expect(len(v!)).toBeLessThanOrEqual(FLING_MAX_SPEED);
        const end = simulate(O, v!, ARROW_CONSTS, remaining);
        expect(len({ x: end.x - to.x, y: end.y - to.y, z: end.z - to.z })).toBeLessThanOrEqual(1);
        // a solve given the FULL fuse instead arrives after the explosion
        const late = solveFling(O, to, 30);
        expect(late).not.toBeNull();
        const endLate = simulate(O, late!, ARROW_CONSTS, 30);
        expect(len({ x: endLate.x - to.x, y: endLate.y - to.y, z: endLate.z - to.z })).toBeLessThanOrEqual(1);
        expect(30).toBeGreaterThan(remaining); // arrival at 30t > fuse left at strike
    });
});

describe("charge gate", () => {
    it("chargeAllowed: false tiers 1–3, true tiers 4–5", () => {
        expect([1, 2, 3].map(chargeAllowed)).toEqual([false, false, false]);
        expect([4, 5].map(chargeAllowed)).toEqual([true, true]);
    });

    it("charge issues no ops call below the gate; one at/above", () => {
        const ops = spyOps();
        charge(ops, 3, 3);
        charge(ops, 3, 1);
        expect(ops.calls.charge).toHaveLength(0);
        charge(ops, 3, 4);
        charge(ops, 3, 5);
        expect(ops.calls.charge).toEqual([
            { mobUid: 3, on: true },
            { mobUid: 3, on: true },
        ]);
    });
});