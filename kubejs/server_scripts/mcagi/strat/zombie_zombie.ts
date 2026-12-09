/**
 * strat/zombie_zombie.ts — pair *Anvil* (design/05). Both zombies approach
 * staggered ~90° apart so the player is herded BETWEEN them; alternating
 * body-block slides do the steering (vanilla knockback completes it).
 * Terrain hook: hazard-adjacent strats steer the shove toward the hazard.
 */
import { current as cfg } from "../config/config.js";
import type { MobState } from "../state/state.js";
import { anvilPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import type { StratDef, StepCtx } from "./_types.js";

function pair(ctx: StepCtx): [MobState | null, MobState | null] {
    const zs = ctx.members("shield");
    return [zs[0] ?? null, zs[1] ?? null];
}

export const zombieZombie: StratDef = {
    key: "zombie_zombie",
    required: ["shield", "shield"],
    baseWeight: 20,
    flags: "zombie_zombie",
    steps: [
        {
            name: "anvil",
            required: ["shield", "shield"],
            onEnter: (ctx) => {
                for (const z of ctx.members("shield")) lockOnPlayer(ctx.ops, z, ctx.target.id);
            },
            run: (ctx) => {
                const [a, b] = pair(ctx);
                if (!a || !b) return true;
                // alternate: one slides to the +side, the other to the −side —
                // the player is squeezed between the two body-blocks
                const phase = ctx.tick % 2 === 0 ? 1 : -1;
                ctx.ops.setMotion(a.uid, slideVel(a.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, phase), cfg.maxNudgeSpeed));
                ctx.ops.setMotion(b.uid, slideVel(b.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, (-phase as 1 | -1)), cfg.maxNudgeSpeed));
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.members("shield").length < 2,
        },
    ],
};