/**
 * primitives/fuse.ts — L5: fuse control (fuse.md, fuse.plan.md, M3 WP1).
 * Pure; zero entity access — the only path to the world is `EntityOps`.
 * Inert ammunition: no motion helpers here, ever (03 L4 creeper exemption);
 * any creeper motion is a launcher's setMotion(solveFling(...)).
 */
import type { EntityOps } from "./_types.js";

/** Vanilla fuse expiry — the fallback-ladder fuse (18 §2). */
export const DEFAULT_FUSE = 30;

/** Charge gate (fuse.md): charged only at tier ≥ 4. */
export const CHARGE_MIN_TIER = 4;

/** Fuse left at `tick` since `primeTick` — clamped ≥ 0, never negative.
 * The launcher-side input solveFling consumes (03 L5: remaining fuse). */
export function remainingFuse(primeTick: number, fuseTicks: number, tick: number): number {
    return Math.max(0, fuseTicks - (tick - primeTick));
}

/**
 * Choreography-staggered strike (18 §2 fallback): wait this many ticks so
 * the struck creeper arrives as the fuse expires. Null when flight can't
 * beat the fuse — never late, never fire-blind (L2 doctrine shared).
 */
export function strikeDelay(fuseTicks: number, flightTicks: number, margin = 2): number | null {
    const d = fuseTicks - flightTicks - margin;
    return d < 0 ? null : d;
}

/** Charge allowed at this tier? (tiers 1–3 false, 4–5 true). */
export function chargeAllowed(tier: number): boolean {
    return tier >= CHARGE_MIN_TIER;
}

/** Thin ops passthroughs (lockTarget shape). Cooldowns are NOT owned here —
 * callers gate on isTechReady/consumeTech("prime"|"charge") (design/11). */
export function prime(ops: EntityOps, creeperUid: number, fuseTicks: number = DEFAULT_FUSE): void {
    ops.prime(creeperUid, fuseTicks);
}

export function defuse(ops: EntityOps, creeperUid: number): void {
    ops.defuse(creeperUid);
}

export function charge(ops: EntityOps, creeperUid: number, tier: number): void {
    if (chargeAllowed(tier)) ops.charge(creeperUid, true);
}