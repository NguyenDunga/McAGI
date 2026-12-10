/**
 * strat/catalog.ts — the STRATS registry array (split from index.ts by the
 * size rule, M4.5). APPEND-ONLY: array index is the deterministic scoring
 * tie-break (highest index wins). Never reorder. index.ts owns the query
 * surface (byKey/isEnabled/candidates) and re-exports STRATS.
 */
import type { StratDef } from "./_types.js";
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
import { zombieZombieZombie } from "./zombie_zombie_zombie.js";
import { skeletonSkeletonSkeleton } from "./skeleton_skeleton_skeleton.js";
import { spiderSpiderSpider } from "./spider_spider_spider.js";
import { creeperCreeperCreeper } from "./creeper_creeper_creeper.js";
import { skeletonCreeperCreeper } from "./skeleton_creeper_creeper.js";
import { spiderCreeperCreeper } from "./spider_creeper_creeper.js";
import { zombieCreeperCreeper } from "./zombie_creeper_creeper.js";
import { endermanSpider } from "./enderman_spider.js";

// APPEND-ONLY. M2 order: dummy â†’ zombie â†’ skeleton â†’ zombie_skeleton.
// M3 append: creeper-family (solo â†’ pair â†’ triple; index = tie-break).
// M4 append: enderman family â†’ spider family â†’ baby family â†’ remaining
// v1.1 (crossfire/anvil/overwatch/set plays) â†’ full_squad composite.
// M4.5 append: v1.2 triples â†’ siege keys (catalog = 40; dummy is the test
// probe, not catalog). Never reorder â€” index is the deterministic tie-break.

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
    // â”€â”€ M4: enderman family (WP2) â”€â”€
    endermanSolo,
    endermanSquad,
    endermanSkeleton,
    endermanCreeper,
    endermanZombie,
    // â”€â”€ M4: spider family (WP3) â”€â”€
    spider,
    spiderSpider,
    spiderSkeleton,
    spiderCreeper,
    spiderZombie,
    // â”€â”€ M4: baby family (WP4) â”€â”€
    babyZombie,
    babyZombieSpider,
    babyZombieSkeleton,
    babyZombieZombie,
    babyZombieCreeper,
    // â”€â”€ M4: remaining v1.1 (WP5) â”€â”€
    zombieSkeletonSkeleton,
    zombieZombie,
    creeperCreeper,
    skeletonSkeleton,
    zombieSkeletonSpider,
    zombieZombieSkeletonSkeletonCreeper,
    spiderZombieSkeletonSkeletonCreeper,
    zombieSkeletonCreeper,
    fullSquad,
    // â”€â”€ M4.5: v1.2 triples & siege keys (catalog 40) â”€â”€
    zombieZombieZombie,
    skeletonSkeletonSkeleton,
    spiderSpiderSpider,
    creeperCreeperCreeper,
    skeletonCreeperCreeper,
    spiderCreeperCreeper,
    zombieCreeperCreeper,
    endermanSpider,
];
