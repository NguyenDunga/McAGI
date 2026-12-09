/**
 * movement/parkour.ts — traversal kit (09). Detection is probe-based and
 * cheap; action is *timing*, never teleport. Every failure is reported
 * upward (false/reason) — the kit never silently re-routes.
 * Hard facts: jump ceiling ≈ 1.10 blocks; hitbox matrix decides squeezes.
 */
import type { Vec3 } from "../state/state.js";
import { JUMP_CEILING } from "./core.js";
import type { MoveProbe, StepMap } from "./_types.js";

/** 1-block vault yes; a 2-block jump never (09 hard fact). */
export function vaultable(obstacleHeight: number): boolean {
    return obstacleHeight <= JUMP_CEILING;
}

/** Vault: jump at the takeoff window, horizontal velocity preserved. */
export function vaultVel(v: Vec3, power: number): Vec3 {
    return { x: v.x, y: power, z: v.z };
}

/** Drop control: ≤3 b run off; ≥3 b cut horizontal velocity at the lip. */
export function dropControl(v: Vec3, dropHeight: number): Vec3 {
    if (dropHeight < 3) return { ...v };
    return { x: 0, y: v.y, z: 0 };
}

/** Headroom above `pos` in blocks (probe run upward; null = probe failure). */
export function headroom(probe: MoveProbe, pos: Vec3, maxY = 4): number | null {
    let air = 0;
    for (let y = 1; y <= maxY; y++) {
        const s = probe.blockAt(Math.floor(pos.x), Math.floor(pos.y) + y, Math.floor(pos.z));
        if (s === null) return null; // fail-open: unknown ⇒ no abort signal
        if (s.solid) return air;
        air++;
    }
    return air;
}

/** Squeeze abort: headroom < 1.8 above the intent vector ⇒ report false.
 * No crouch hacks — the caller re-routes (09 law). */
export function squeezeCheck(probe: MoveProbe, pos: Vec3): boolean {
    const h = headroom(probe, pos);
    return h === null || h >= 1.8;
}

/** Stuck-break FSM (09): divergence window → one jump → one replan → fail.
 * Never grind: each stage fires exactly once (latched). */
export interface StuckDetector {
    /** per-tick observation; intended = intended displacement this tick */
    observe(moved: Vec3, intended: Vec3): "none" | "jump" | "replan" | "fail";
    reset(): void;
}

export function makeStuckDetector(stuckTicks: number, minDisp = 0.05): StuckDetector {
    let stuck = 0;
    let stage: 0 | 1 | 2 | 3 = 0; // 0 tracking · 1 jumped · 2 replanned · 3 failed
    return {
        observe(moved, intended) {
            const intentLen = Math.hypot(intended.x, intended.z);
            const gotLen = Math.hypot(moved.x, moved.z);
            const stuckNow = intentLen > minDisp && gotLen < minDisp;
            stuck = stuckNow ? stuck + 1 : 0;
            if (stage === 3) return "fail";
            if (stuck < stuckTicks) return "none";
            if (stage === 0) {
                stage = 1;
                stuck = 0;
                return "jump";
            }
            if (stage === 1) {
                stage = 2;
                stuck = 0;
                return "replan";
            }
            stage = 3;
            return "fail";
        },
        reset() {
            stuck = 0;
            stage = 0;
        },
    };
}

/** Build the local StepMap: the highest solid support y in [baseY−2,
 * baseY+1] per column in a ±2 radius around `pos`, hard-capped at `budget`
 * probes (08 law — counting fake asserted). Upward range included so
 * takeHeight sees ≤1-up steps. */
export function buildStepMap(probe: MoveProbe, pos: Vec3, budget = 40): StepMap {
    const map = new Map<string, number | null>();
    const cx = Math.floor(pos.x);
    const cz = Math.floor(pos.z);
    const baseY = Math.floor(pos.y);
    let probes = 0;
    for (let dx = -2; dx <= 2 && probes < budget; dx++) {
        for (let dz = -2; dz <= 2 && probes < budget; dz++) {
            probes++;
            let support: number | null = null;
            for (let y = baseY + 1; y >= baseY - 2; y--) {
                const s = probe.blockAt(cx + dx, y, cz + dz);
                if (s !== null && s.solid) {
                    support = y;
                    break;
                }
            }
            map.set(`${cx + dx},${cz + dz}`, support);
        }
    }
    return { stepAt: (x, z) => map.get(`${x},${z}`) ?? null, probes };
}