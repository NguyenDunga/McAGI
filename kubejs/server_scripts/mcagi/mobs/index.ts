/**
 * mobs/index.ts — behavior registry (mobs/index.md). Append-only; the brain
 * resolves by MobState.type + variant at lock time. Mobs never import each
 * other. M4 appends spider/enderman; the baby raider resolves by variant.
 */
import type { MobState } from "../state/state.js";
import type { MobBehavior } from "./_types.js";
import { creeperBehavior } from "./creeper.js";
import { endermanBehavior } from "./enderman.js";
import { raiderBehavior } from "./zombie.js";
import { skeletonBehavior } from "./skeleton.js";
import { spiderBehavior } from "./spider.js";
import { zombieBehavior } from "./zombie.js";

export const BEHAVIORS: readonly MobBehavior[] = [
    zombieBehavior,
    skeletonBehavior,
    creeperBehavior,
    spiderBehavior,
    endermanBehavior,
];

/** Resolve by type; `variant` picks the profile ('baby' ⇒ raider). */
export function behaviorFor(type: string, variant = "adult"): MobBehavior | null {
    if (type === "zombie" && variant === "baby") return raiderBehavior;
    return BEHAVIORS.find((b) => b.type === type) ?? null;
}

/** Lock-time resolution from state (type + variant in one call). */
export function behaviorForMob(mob: Pick<MobState, "type" | "variant">): MobBehavior | null {
    return behaviorFor(mob.type, mob.variant);
}

export type { MobBehavior, MobCtx, Quirk } from "./_types.js";