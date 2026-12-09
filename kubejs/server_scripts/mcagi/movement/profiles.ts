/**
 * movement/profiles.ts — per-mob physics profiles (09 matrices). The hitbox
 * table and the reach/fact predicates every squeeze and long-jump decision
 * reads. Pure constants + one-liners; parkour.ts composes them.
 */
import type { Hitbox } from "./_types.js";

/** Hitbox matrix (09 — never design against these). */
export const HITBOX: Record<string, Hitbox> = {
    zombie: { width: 0.6, height: 1.95 },
    baby: { width: 0.3, height: 0.975 },
    skeleton: { width: 0.6, height: 1.99 },
    creeper: { width: 0.6, height: 1.7 },
    spider: { width: 1.4, height: 0.9 },
    enderman: { width: 0.6, height: 2.9 },
};

/** Jump v₀ (09): the ceiling math hangs off this and MOB_GRAVITY. */
export const JUMP_POWER = 0.42;

/** Airtime of a full jump (2·v₀/g) — the longJump reach factor. */
export const AIRTIME = (2 * JUMP_POWER) / 0.08;

/** Gap fit (hitbox law): baby fits 1-wide AND 1-high; spider 1-high only;
 * adults 1-wide only. A fail is reported, never forced. */
export function gapFits(hitbox: Hitbox, gapWidth: number, gapHeight: number): boolean {
    return hitbox.width <= gapWidth + 1e-9 && hitbox.height <= gapHeight + 1e-9;
}

/** Long-jump reach = speed × airtime — a speed stat, never a scripted boost. */
export function longJumpReach(speed: number): number {
    return speed * AIRTIME;
}

/** Blast-boost window: friendly detonation with fuse ≤ 2t (VERIFY window). */
export function blastBoost(fuseTicks: number): boolean {
    return fuseTicks >= 0 && fuseTicks <= 2;
}