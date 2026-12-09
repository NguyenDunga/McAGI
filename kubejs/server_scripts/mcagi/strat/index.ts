/**
 * strat/index.ts — the STRATS registry (plans/M1/strat.plan.md).
 * brain imports this to enumerate candidates; nothing else indexes strats.
 * APPEND-ONLY: array index is the deterministic scoring tie-break
 * (highest index wins). Never reorder.
 */
import { isStratEnabled } from "../config/config.js";
import type { MobState, Role } from "../state/state.js";
import type { StratDef } from "./_types.js";
import { dummy } from "./dummy.js";
import { skeleton } from "./skeleton.js";
import { zombie } from "./zombie.js";
import { zombieSkeleton } from "./zombie_skeleton.js";
import { creeper } from "./creeper.js";
import { zombieCreeper } from "./zombie_creeper.js";
import { skeletonCreeper } from "./skeleton_creeper.js";
import { skeletonSkeletonCreeper } from "./skeleton_skeleton_creeper.js";
import { skeletonZombieCreeper } from "./skeleton_zombie_creeper.js";

// APPEND-ONLY. M2 order: dummy → zombie → skeleton → zombie_skeleton.
// M3 append: creeper-family (solo → pair → triple; index = tie-break).
export const STRATS: readonly StratDef[] = [
    dummy,
    zombie,
    skeleton,
    zombieSkeleton,
    creeper,
    zombieCreeper,
    skeletonCreeper,
    skeletonSkeletonCreeper,
    skeletonZombieCreeper,
];

export function byKey(key: string): StratDef | null {
    return STRATS.find((s) => s.key === key) ?? null;
}

export function isEnabled(strat: StratDef): boolean {
    return isStratEnabled(strat.flags);
}

/**
 * Filter registry → candidates for this composition: kill switch on AND
 * every `required` role claimable from the members' assigned roles.
 * Returns registry order (tie-break stable).
 */
export function candidates(members: MobState[]): StratDef[] {
    const have = new Map<Role, number>();
    for (const m of members) {
        if (m.role) have.set(m.role, (have.get(m.role) ?? 0) + 1);
    }
    return STRATS.filter((s) => {
        if (!isEnabled(s)) return false;
        const need = new Map<Role, number>();
        for (const r of s.required) need.set(r, (need.get(r) ?? 0) + 1);
        for (const [role, n] of need) {
            if ((have.get(role) ?? 0) < n) return false;
        }
        return true;
    });
}
