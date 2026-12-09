/**
 * mobs/creeper.ts — demo behavior (mobs/creeper.md, M3 WP3).
 * Inert ammunition — the one mob with ZERO movement API. This file MUST
 * NOT import primitives/motion.js or export any velocity helper (03 L4
 * creeper exemption); any creeper motion is a launcher's strike.
 */
import type { MobBehavior } from "./_types.js";

/** Hesitation quirk chance (creeper.md): tier ≤2 ⇒ 20% re-plan of a
 * pending fling before the launcher strikes. Quirk wiring is M5
 * (adaptation); M3 lands the pure predicate only. */
export const HESITATION_CHANCE = 0.2;

/** Pure predicate: true when the squad re-plans a pending fling.
 * Tiers 3–5 never hesitate; boundary roll === chance is false. */
export function hesitationRoll(tier: number, roll: number): boolean {
    return tier <= 2 && roll < HESITATION_CHANCE;
}

export const creeperBehavior: MobBehavior = {
    type: "creeper",
    roles: ["demo"],
    // No onLock/onStep in M3: strats drive the ops; the registry shape
    // is real (mobs.plan.md M2 precedent). `busy` in flight is set by the
    // striking launcher strat at strike time, not here.
};