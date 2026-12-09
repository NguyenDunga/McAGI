/**
 * strat/spider_zombie.ts — pair *Pincer* (design/05). Zombie anvil-pins the
 * front (body-block steers); the spider takes the wrap slot on the flank
 * the anvil doesn't cover. Freeze-aware: zero pushes while watched.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { laneBlockPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const spiderZombie: StratDef = {
    key: "spider_zombie",
    required: ["flank", "shield"],
    baseWeight: 20,
    flags: "spider_zombie",
    steps: [
        {
            name: "pincer",
            required: ["flank", "shield"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("flank");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("flank");
                if (!z || !s) return true;
                const lane = laneBlockPoint(ctx.target.pos, z.pos, 0.35);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                if (!watched(s.pos, ctx.target.pos, ctx.target.lookDir)) {
                    const slot = slotPos(ctx.target.pos, orbitSlot(0, 1) + Math.PI / 2);
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                }
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.member("flank") === null || ctx.member("shield") === null,
        },
    ],
};