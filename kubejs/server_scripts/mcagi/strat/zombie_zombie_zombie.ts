/**
 * strat/zombie_zombie_zombie.ts — triple *Pincer Mill* (design/16, M4.5).
 * Three 120° lanes: a rotating pincer — whichever side is faced, another
 * is closing. Alternating body-blocks with staggered knockback spin the
 * player around the squad centroid. Terrain hook: on ledgeNear/lavaNear
 * the mill's outer arc IS the herding wheel (radius grows) and knockback
 * finishes over the edge. Ghosting law: slots are math over
 * allies-as-nonexistent.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos } from "../mobs/spider.js";
import { lockOnPlayer } from "../mobs/zombie.js";
import type { StratDef } from "./_types.js";

const RADIUS = 2.5;
const WHEEL_BONUS = 1; // hazard ⇒ the outer arc herds over the edge

export const zombieZombieZombie: StratDef = {
    key: "zombie_zombie_zombie",
    required: ["shield", "shield", "shield"],
    baseWeight: 22,
    flags: "zombie_zombie_zombie",
    steps: [
        {
            name: "mill",
            required: ["shield"],
            onEnter: (ctx) => {
                for (const z of ctx.members("shield")) lockOnPlayer(ctx.ops, z, ctx.target.id);
            },
            run: (ctx) => {
                const zs = ctx.members("shield");
                if (zs.length < 3) return true;
                const hazard = ctx.terrain.lavaNear > 0 || ctx.terrain.ledgeNear > 0;
                const r = hazard ? RADIUS + WHEEL_BONUS : RADIUS;
                zs.forEach((z, i) => {
                    const slot = slotPos(ctx.target.pos, orbitSlot(i, 3), r);
                    ctx.ops.setMotion(z.uid, holdSlotVel(z.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // rotating pressure loops until timeout (loop law)
            },
            // two of three lose LOS ⇒ the mill is broken (16)
            isBroken: (ctx) => ctx.members("shield").length < 2,
        },
    ],
};