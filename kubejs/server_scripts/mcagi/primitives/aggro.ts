/**
 * primitives/aggro.ts — L1: forced targeting (design/03). Thin by design:
 * the reaction gate is a pure predicate; execution is ops.setTarget.
 * No cooldown ownership here (shared contract: MobState.techCd, design/11).
 */
import type { EntityOps } from "./_types.js";

/** Reaction-latency gate (03 L1): due once `reactionTicks` elapsed since
 * the last injection. Vanilla overrides lose to the next pass. */
export function l1Due(lastTick: number, tick: number, reactionTicks: number): boolean {
    return tick - lastTick >= reactionTicks;
}

/** Force-target a player (null clears). The whole of L1 — the plan wins
 * within reaction latency; nothing else happens here. */
export function lockTarget(ops: EntityOps, mobUid: number, targetPlayerId: string | null): void {
    ops.setTarget(mobUid, targetPlayerId);
}