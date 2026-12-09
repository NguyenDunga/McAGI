/**
 * mobs/index.ts — behavior registry (mobs/index.md). Append-only; the brain
 * resolves by MobState.type + variant at lock time. Mobs never import each
 * other. M3/M4 append creeper/spider/enderman (+ variant profiles).
 */
import type { MobBehavior } from "./_types.js";
import { creeperBehavior } from "./creeper.js";
import { skeletonBehavior } from "./skeleton.js";
import { zombieBehavior } from "./zombie.js";

export const BEHAVIORS: readonly MobBehavior[] = [zombieBehavior, skeletonBehavior, creeperBehavior];

export function behaviorFor(type: string): MobBehavior | null {
    return BEHAVIORS.find((b) => b.type === type) ?? null;
}

export type { MobBehavior, MobCtx, Quirk } from "./_types.js";