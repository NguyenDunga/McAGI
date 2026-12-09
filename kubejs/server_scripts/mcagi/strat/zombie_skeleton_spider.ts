/**
 * strat/zombie_skeleton_spider.ts — triple *Anvil Funnel* (design/05).
 * Zombie anvil-pressures the player toward a natural wall; spider takes the
 * wrap slot on the open flank; skeleton volleys down the funnel the anvil
 * is feeding. One looping step (loop law).
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { anvilPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const OMEGA = 0.05;

export const zombieSkeletonSpider: StratDef = {
    key: "zombie_skeleton_spider",
    required: ["shield", "range", "flank"],
    baseWeight: 22,
    flags: "zombie_skeleton_spider",
    steps: [
        {
            name: "anvilFunnel",
            required: ["shield", "range", "flank"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                const p = ctx.member("flank");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
                if (p) lockTarget(ctx.ops, p.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                const p = ctx.member("flank");
                if (!z || !s || !p) return true;
                ctx.ops.setMotion(z.uid, slideVel(z.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, 1), cfg.maxNudgeSpeed));
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, OMEGA, cfg.maxNudgeSpeed));
                if (!watched(p.pos, ctx.target.pos, ctx.target.lookDir)) {
                    const slot = slotPos(ctx.target.pos, orbitSlot(0, 1) + Math.PI);
                    ctx.ops.setMotion(p.uid, holdSlotVel(p.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                }
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return false;
            },
            isBroken: (ctx) =>
                ctx.member("shield") === null || ctx.member("range") === null || ctx.member("flank") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};