/**
 * strat/index.ts — the STRATS registry (plans/M1/strat.plan.md).
 * brain imports this to enumerate candidates; nothing else indexes strats.
 * APPEND-ONLY: array index is the deterministic scoring tie-break
 * (highest index wins). Never reorder.
 */
import { isStratEnabled } from "../config/config.js";
import type { MobState, Role } from "../state/state.js";
import type { StratDef } from "./_types.js";
import { compositionFits } from "./composition.js";
import { babyZombie } from "./baby_zombie.js";
import { babyZombieCreeper } from "./baby_zombie_creeper.js";
import { babyZombieSkeleton } from "./baby_zombie_skeleton.js";
import { babyZombieSpider } from "./baby_zombie_spider.js";
import { babyZombieZombie } from "./baby_zombie_zombie.js";
import { creeper } from "./creeper.js";
import { creeperCreeper } from "./creeper_creeper.js";
import { endermanCreeper } from "./enderman_creeper.js";
import { endermanSkeleton } from "./enderman_skeleton.js";
import { endermanSolo } from "./enderman_solo.js";
import { endermanSquad } from "./enderman_squad.js";
import { endermanZombie } from "./enderman_zombie.js";
import { fullSquad } from "./full_squad.js";
import { dummy } from "./dummy.js";
import { skeleton } from "./skeleton.js";
import { skeletonCreeper } from "./skeleton_creeper.js";
import { skeletonSkeleton } from "./skeleton_skeleton.js";
import { skeletonSkeletonCreeper } from "./skeleton_skeleton_creeper.js";
import { skeletonZombieCreeper } from "./skeleton_zombie_creeper.js";
import { spider } from "./spider.js";
import { spiderCreeper } from "./spider_creeper.js";
import { spiderSkeleton } from "./spider_skeleton.js";
import { spiderZombie } from "./spider_zombie.js";
import { spiderZombieSkeletonSkeletonCreeper } from "./spider_zombie_skeleton_skeleton_creeper.js";
import { spiderSpider } from "./spider_spider.js";
import { zombie } from "./zombie.js";
import { zombieCreeper } from "./zombie_creeper.js";
import { zombieSkeleton } from "./zombie_skeleton.js";
import { zombieSkeletonCreeper } from "./zombie_skeleton_creeper.js";
import { zombieSkeletonSkeleton } from "./zombie_skeleton_skeleton.js";
import { zombieSkeletonSpider } from "./zombie_skeleton_spider.js";
import { zombieZombie } from "./zombie_zombie.js";
import { zombieZombieSkeletonSkeletonCreeper } from "./zombie_zombie_skeleton_skeleton_creeper.js";

// APPEND-ONLY. M2 order: dummy → zombie → skeleton → zombie_skeleton.
// M3 append: creeper-family (solo → pair → triple; index = tie-break).
// M4 append: enderman family → spider family → baby family → remaining
// v1.1 (crossfire/anvil/overwatch/set plays) → full_squad composite.
// Catalog = 32 v1.1 keys (dummy is the test probe, not catalog).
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
    // ── M4: enderman family (WP2) ──
    endermanSolo,
    endermanSquad,
    endermanSkeleton,
    endermanCreeper,
    endermanZombie,
    // ── M4: spider family (WP3) ──
    spider,
    spiderSpider,
    spiderSkeleton,
    spiderCreeper,
    spiderZombie,
    // ── M4: baby family (WP4) ──
    babyZombie,
    babyZombieSpider,
    babyZombieSkeleton,
    babyZombieZombie,
    babyZombieCreeper,
    // ── M4: remaining v1.1 (WP5) ──
    zombieSkeletonSkeleton,
    zombieZombie,
    creeperCreeper,
    skeletonSkeleton,
    zombieSkeletonSpider,
    zombieZombieSkeletonSkeletonCreeper,
    spiderZombieSkeletonSkeletonCreeper,
    zombieSkeletonCreeper,
    fullSquad,
];

export function byKey(key: string): StratDef | null {
    return STRATS.find((s) => s.key === key) ?? null;
}

export function isEnabled(strat: StratDef): boolean {
    return isStratEnabled(strat.flags);
}

/**
 * Filter registry → candidates for this composition: kill switch on AND
 * every `required` role claimable from the members' assigned roles AND the
 * key's type/variant composition matched (composition.ts — M4).
 * Returns registry order (tie-break stable).
 */
export function candidates(members: MobState[]): StratDef[] {
    const have = new Map<Role, number>();
    for (const m of members) {
        if (m.role) have.set(m.role, (have.get(m.role) ?? 0) + 1);
    }
    return STRATS.filter((s) => {
        if (!isEnabled(s)) return false;
        if (!compositionFits(s.key, members)) return false;
        let shortfall = false;
        const need = new Map<Role, number>();
        for (const r of s.required) need.set(r, (need.get(r) ?? 0) + 1);
        need.forEach((n, role) => {
            if ((have.get(role) ?? 0) < n) shortfall = true;
        }); // no iterator protocol (Rhino)
        if (shortfall) return false;
        return true;
    });
}