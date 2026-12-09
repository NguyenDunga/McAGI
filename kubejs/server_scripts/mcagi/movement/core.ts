/**
 * movement/core.ts — the raw-write funnel (M4 WP1). The ONLY movement file
 * importing primitives/motion.js: clamp tier per write, one write per mob
 * per tick, drift-cancel (ghosting), trace. Pure — main.ts binds the write
 * to the entity in the brain phase (post-tick, VERIFY #8).
 */
import type { Vec3 } from "../state/state.js";
import { clampNudge } from "../primitives/motion.js";
import type { ClampTier } from "./_types.js";

export { jumpVel } from "../primitives/motion.js";

/** Burst allowance: ≤2× the cosmetic cap (09 caps). */
export const BURST_MULT = 2;

/** Tech ceiling — the L4 fling cap (primitives/motion owns the value). */
export const FLING_MAX = 1.2;

/** Mob physics constants (09): jump ceiling ≈ 1.10 = 0.42²/(2·0.08).
 * Fitted once (M0 telemetry class); arena fit swaps numbers, never shape. */
export const MOB_GRAVITY = 0.08;
export const MOB_H_DRAG = 0.91;
export const JUMP_CEILING = 1.1;

/** Cap for a clamp tier (09): cosmetic = maxNudgeSpeed, burst = 2×, tech = fling. */
export function tierCap(tier: ClampTier, maxNudge: number): number {
    if (tier === "burst") return maxNudge * BURST_MULT;
    if (tier === "tech") return FLING_MAX;
    return maxNudge;
}

/** Drift-cancel (ghosting): subtract the teammate-push delta from the
 * intent. Clamp ordering law: cancel FIRST, clamp after (ghosting suite). */
export function driftCancel(intended: Vec3, push: Vec3): Vec3 {
    return { x: intended.x - push.x, y: intended.y - push.y, z: intended.z - push.z };
}

/** Drag/gravity compensation: the velocity that lands `to` in `ticks`
 * (shared solver helper — constants above, fitted once). */
export function compensate(from: Vec3, to: Vec3, ticks: number): Vec3 {
    const t = Math.max(1, ticks);
    return {
        x: (to.x - from.x) / (t * MOB_H_DRAG),
        y: (to.y - from.y) / t + 0.5 * MOB_GRAVITY * t,
        z: (to.z - from.z) / (t * MOB_H_DRAG),
    };
}

/** One-write-per-tick ledger (skeleton-bursts precedent: module state,
 * reset hook for tests). */
const lastWrite = new Map<number, number>();

export function resetWrites(): void {
    lastWrite.clear();
}

/** Verbose-dump trace (09): one line per write when enabled. */
export const trace: string[] = [];
let tracing = false;

export function setTracing(on: boolean): void {
    tracing = on;
    if (!on) trace.length = 0;
}

/**
 * The single funnel to L4. Returns the velocity to write, or `null` when
 * this mob already wrote this tick (one-write-per-tick law — the second
 * intent is dropped, never double-written).
 */
export function applyMotion(
    mobUid: number,
    v: Vec3,
    tier: ClampTier,
    maxNudge: number,
    tick: number,
    push?: Vec3,
): Vec3 | null {
    if (lastWrite.get(mobUid) === tick) return null;
    const intended = push ? driftCancel(v, push) : v;
    const out = clampNudge(intended, tierCap(tier, maxNudge));
    lastWrite.set(mobUid, tick);
    if (tracing) trace.push(`uid=${mobUid} t=${tick} tier=${tier} v=${out.x},${out.y},${out.z}`);
    return out;
}