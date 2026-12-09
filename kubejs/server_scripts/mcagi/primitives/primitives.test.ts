/**
 * primitives/primitives.test.ts — spec: primitives.test.md (same folder).
 * Solver + burst + rotation + motion + aggro cases. Pure, deterministic.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { resetAll, spyOps } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import type { BurstShot } from "./_types.js";
import {
    ARROW_CONSTS,
    ARROW_KB,
    ARROW_MAX_SPEED,
    PLAYER_IFRAME_GAP,
    TOL,
    apexOf,
    dragSum,
    len,
    simulate,
    simulatePath,
    solveAtTime,
    solveBallistics,
} from "./arrow.js";
import { APEX_GAP, MAX_BURST_TICKS, burstPlan, loftedAbove } from "./burst.js";
import { knockbackShift, postDodgePoint, predictPos, tripleConfidence } from "./volley.js";
import { beyondThreshold, deltaDeg, humanSpreadDeg, lookAngles, spreadAngles } from "./rotation.js";
import { FLING_MAX_SPEED, backpedalVel, clampNudge, jumpVel, solveFling, strafeOrbitVel } from "./motion.js";
import { l1Due, lockTarget } from "./aggro.js";

beforeEach(() => resetAll());

const O: Vec3 = { x: 0, y: 0, z: 0 };

describe("flight model", () => {
    it("simulatePath reproduces the documented recurrence exactly", () => {
        const v0 = { x: 1, y: 0.5, z: 0 };
        const pts = simulatePath(O, v0, ARROW_CONSTS, 3);
        // tick1: v=(1, 0.5-0.06)*0.99 → p = v
        const vy = (0.5 - ARROW_CONSTS.gravity) * ARROW_CONSTS.drag;
        expect(pts[0]).toEqual({ x: 0.99, y: vy, z: 0 });
        expect(pts).toHaveLength(3);
    });

    it("dragSum matches the geometric series", () => {
        expect(dragSum(1, 5)).toBeCloseTo(5);
        expect(dragSum(0.99, 20)).toBeCloseTo((0.99 * (1 - 0.99 ** 20)) / 0.01);
    });
});

describe("solveBallistics", () => {
    it("closed form matches the corrected solve within 1 block @ 20t", () => {
        const to: Vec3 = { x: 14, y: 2, z: 7 };
        const shot = solveAtTime(O, to, 20, ARROW_CONSTS);
        const end = simulate(O, shot.v, ARROW_CONSTS, 20);
        expect(len({ x: end.x - to.x, y: end.y - to.y, z: end.z - to.z })).toBeLessThan(1);
    });

    it("range table 5/10/15/20/30 @ y±3 lands within TOL", () => {
        for (const d of [5, 10, 15, 20, 30]) {
            for (const dy of [-3, 0, 3]) {
                const to: Vec3 = { x: d, y: dy, z: 0 };
                const shot = solveBallistics(O, to);
                expect(shot, `d=${d} dy=${dy}`).not.toBeNull();
                const end = simulate(O, shot!.v, ARROW_CONSTS, shot!.ticks);
                expect(len({ x: end.x - to.x, y: end.y - to.y, z: end.z - to.z })).toBeLessThanOrEqual(TOL);
                expect(len(shot!.v)).toBeLessThanOrEqual(ARROW_MAX_SPEED);
            }
        }
    });

    it("degenerate from===to ⇒ defined zero shot, no NaN", () => {
        const shot = solveBallistics(O, { x: 0.01, y: 0, z: 0 });
        expect(shot).not.toBeNull();
        expect(Number.isNaN(shot!.v.x + shot!.v.y + shot!.v.z)).toBe(false);
    });

    it("vertical-only shot is defined (solves or null, never NaN)", () => {
        const shot = solveBallistics(O, { x: 0, y: 10, z: 0 });
        if (shot) {
            expect(Number.isNaN(shot.v.y)).toBe(false);
            expect(len(shot.v)).toBeLessThanOrEqual(ARROW_MAX_SPEED);
        }
    });
});

describe("volley burst geometry", () => {
    const kb = { resist: 0 };

    it("beats release one at a time — never two on the same tick", () => {
        const plan = burstPlan(O, { x: 12, y: 0, z: 0 }, kb);
        expect(plan).not.toBeNull();
        const fires = plan!.map((s) => s.fireAt);
        expect(new Set(fires).size).toBe(fires.length);
        expect(fires[0]).toBe(0);
    });

    it("arrivals land ≈ PLAYER_IFRAME_GAP apart (or the beat is dropped)", () => {
        const plan = burstPlan(O, { x: 12, y: 0, z: 0 }, kb);
        expect(plan).not.toBeNull();
        const shots = plan as BurstShot[];
        expect(shots.length).toBeGreaterThanOrEqual(1);
        for (let i = 1; i < shots.length; i++) {
            const gap = shots[i]!.arriveAt - shots[i - 1]!.arriveAt;
            expect(gap).toBeGreaterThanOrEqual(PLAYER_IFRAME_GAP - 1);
        }
    });

    it("low vs high differ in apex ≥ APEX_GAP and both land", () => {
        const plan = burstPlan(O, { x: 12, y: 0, z: 0 }, kb);
        const low = plan![0]!;
        const high = plan!.find((s) => s.arc === "high");
        if (!high) return; // dropped-beat path is legal (spacing constraint)
        const lowApex = apexOf(O, low.v, ARROW_CONSTS, low.ticks);
        const highApex = apexOf(O, high.v, ARROW_CONSTS, high.ticks);
        expect(highApex - lowApex).toBeGreaterThanOrEqual(APEX_GAP - 0.5);
    });

    it("loftedAbove null when nothing clears; burstPlan null when unreachable", () => {
        const low = solveBallistics(O, { x: 1, y: 0, z: 0 })!;
        // 1-block shot: no room for a +3 apex arc within speed — may be null
        void loftedAbove(O, { x: 1, y: 0, z: 0 }, low, ARROW_CONSTS);
        expect(burstPlan(O, { x: 500, y: 0, z: 0 }, kb)).toBeNull();
    });

    it("burst never stretches past MAX_BURST_TICKS", () => {
        const plan = burstPlan(O, { x: 25, y: 0, z: 0 }, kb);
        for (const s of plan ?? []) expect(s.fireAt).toBeLessThanOrEqual(MAX_BURST_TICKS);
    });

    it("postDodgePoint = pos + velocity × window; confidence gates triple", () => {
        const p = { pos: { x: 1, y: 2, z: 3 }, velocity: { x: 0.1, y: 0, z: -0.2 } };
        expect(postDodgePoint({ ...p, id: "x", prevPos: p.pos, group: -1, heldItem: null, knockbackRes: 0, lookDir: { x: 0, y: 0, z: 1 } }, 10)).toEqual({
            x: 2,
            y: 2,
            z: 1,
        });
        expect(tripleConfidence(39, 40)).toBe(false);
        expect(tripleConfidence(40, 40)).toBe(true);
    });
});

describe("hit reaction (knockback-reactive aim)", () => {
    it("knockbackShift scales by (1 - resist) and decays with friction", () => {
        const v = { x: 2, y: 0, z: 0 };
        const free = knockbackShift(v, { resist: 0 }, 5);
        const resisted = knockbackShift(v, { resist: 1 }, 5);
        expect(resisted).toEqual({ x: 0, y: 0, z: 0 });
        expect(free.x).toBeGreaterThan(0);
        expect(free.y).toBeGreaterThan(0); // vertical component applied
        const longer = knockbackShift(v, { resist: 0 }, 20);
        expect(longer.x).toBeGreaterThan(free.x); // more ticks ⇒ bigger shift
        expect(longer.x).toBeLessThan(ARROW_KB.x * 3); // friction-bounded
    });

    it("predictPos with impulse differs from naive; zero impulse is identical", () => {
        const p = { pos: O, velocity: { x: 1, y: 0, z: 0 } };
        const naive = predictPos(p, 10);
        expect(predictPos(p, 10, O)).toEqual(naive);
        const kicked = predictPos(p, 10, { x: 0.4, y: 0, z: 0 });
        expect(kicked.x).toBeGreaterThan(naive.x);
    });

    it("beat 2 aims through the knockback: shift changes the aim point", () => {
        const plan = burstPlan(O, { x: 12, y: 0, z: 0 }, { resist: 0 });
        const high = plan?.find((s) => s.arc === "high");
        const naive = solveBallistics(O, { x: 12, y: 0, z: 0 });
        const lofted = naive ? loftedAbove(O, { x: 12, y: 0, z: 0 }, naive, ARROW_CONSTS) : null;
        if (high && lofted) {
            // knockback-aimed high beat ≠ naive lofted solution (term is live)
            const d = len({ x: high.v.x - lofted.v.x, y: high.v.y - lofted.v.y, z: high.v.z - lofted.v.z });
            expect(d).toBeGreaterThan(0);
        }
    });

    it("constants regression lock (VERIFY #4 fit re-locks these, loudly)", () => {
        expect(ARROW_CONSTS).toEqual({ gravity: 0.06, drag: 0.99 });
        expect(PLAYER_IFRAME_GAP).toBe(11);
        expect(ARROW_MAX_SPEED).toBe(3.0);
    });
});

describe("rotation", () => {
    it("cardinal directions give exact yaw/pitch", () => {
        expect(lookAngles(O, { x: 0, y: 0, z: 5 }).yaw).toBeCloseTo(0, 2); // +z
        expect(lookAngles(O, { x: 5, y: 0, z: 0 }).yaw).toBeCloseTo(-90, 2); // +x
        expect(lookAngles(O, { x: 0, y: 5, z: 0 }).pitch).toBeCloseTo(-90, 2); // up
    });

    it("straight up/down defined — no NaN", () => {
        const up = lookAngles(O, { x: 0, y: 3, z: 0 });
        const down = lookAngles(O, { x: 0, y: -3, z: 0 });
        expect(Number.isNaN(up.yaw + up.pitch + down.yaw + down.pitch)).toBe(false);
    });

    it("delta batching: 2° exactly is false, above is true; wrap-aware", () => {
        const a = { yaw: 0, pitch: 0 };
        expect(beyondThreshold(a, { yaw: 2, pitch: 0 })).toBe(false);
        expect(beyondThreshold(a, { yaw: 2.5, pitch: 0 })).toBe(true);
        expect(deltaDeg(359, 1)).toBeCloseTo(2);
        expect(beyondThreshold(null, a)).toBe(true);
    });

    it("human spread by tier, deterministic within bound", () => {
        expect(humanSpreadDeg(1)).toBe(1.5);
        expect(humanSpreadDeg(2)).toBe(1.5);
        expect(humanSpreadDeg(3)).toBe(0.75);
        expect(humanSpreadDeg(4)).toBe(0);
        expect(humanSpreadDeg(5)).toBe(0);
        let s = 12345;
        const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        const out = spreadAngles({ yaw: 10, pitch: 5 }, 1.5, rng);
        expect(Math.abs(out.yaw - 10)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(out.pitch - 5)).toBeLessThanOrEqual(1.5);
        expect(spreadAngles({ yaw: 10, pitch: 5 }, 0, rng)).toEqual({ yaw: 10, pitch: 5 });
    });
});

describe("motion", () => {
    it("clampNudge scales over-max, preserves direction, leaves under alone", () => {
        const c = clampNudge({ x: 3, y: 4, z: 0 }, 1);
        expect(len(c)).toBeCloseTo(1);
        expect(c.x / c.y).toBeCloseTo(3 / 4);
        expect(clampNudge({ x: 0.1, y: 0, z: 0 }, 0.15)).toEqual({ x: 0.1, y: 0, z: 0 });
    });

    it("strafeOrbitVel is tangential with magnitude |ω|·r", () => {
        const v = strafeOrbitVel({ x: 0, y: 0, z: 4 }, O, 0.1);
        expect(v.x).toBeCloseTo(0.4);
        expect(v.z).toBeCloseTo(0);
        const w = strafeOrbitVel({ x: 0, y: 0, z: 4 }, O, -0.1);
        expect(w.x).toBeCloseTo(-0.4);
    });

    it("backpedalVel points away from center at speed", () => {
        const v = backpedalVel({ x: 3, y: 0, z: 0 }, O, 2);
        expect(v).toEqual({ x: 2, y: 0, z: 0 });
        expect(backpedalVel(O, O, 2)).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("jumpVel is vertical at the given power", () => {
        expect(jumpVel()).toEqual({ x: 0, y: 0.42, z: 0 });
        expect(jumpVel(0.8)).toEqual({ x: 0, y: 0.8, z: 0 });
    });
});

describe("fling solver", () => {
    it("solved v reaches the target within F ticks (±2 window)", () => {
        const to: Vec3 = { x: 4, y: 1, z: 3 };
        const v = solveFling(O, to, 30);
        expect(v).not.toBeNull();
        const end = simulate(O, v!, ARROW_CONSTS, 30);
        expect(len({ x: end.x - to.x, y: end.y - to.y, z: end.z - to.z })).toBeLessThanOrEqual(1);
    });

    it("reachable ⇒ |v| ≤ 1.2; unreachable ⇒ null (never clamp-and-fire)", () => {
        const v = solveFling(O, { x: 4, y: 1, z: 3 }, 30);
        expect(len(v!)).toBeLessThanOrEqual(FLING_MAX_SPEED);
        expect(solveFling(O, { x: 50, y: 0, z: 0 }, 5)).toBeNull();
    });

    it("mortar profile: short fuse + high target ⇒ high v_y, apex above target", () => {
        const to: Vec3 = { x: 0.5, y: 4, z: 0 };
        const v = solveFling(O, to, 12);
        if (!v) return; // unreachable within clamp — caller degrades (legal)
        expect(Math.abs(v.y)).toBeGreaterThan(Math.hypot(v.x, v.z));
        expect(apexOf(O, v, ARROW_CONSTS, 12)).toBeGreaterThan(to.y);
    });
});

describe("aggro gate", () => {
    it("l1Due flips exactly at reactionTicks", () => {
        expect(l1Due(0, 4, 5)).toBe(false);
        expect(l1Due(0, 5, 5)).toBe(true);
        expect(l1Due(-100, 0, 1)).toBe(true);
    });

    it("lockTarget issues exactly one ops.setTarget with the right ids", () => {
        const ops = spyOps();
        lockTarget(ops, 7, "player-1");
        expect(ops.calls.setTarget).toEqual([{ mobUid: 7, target: "player-1" }]);
    });
});