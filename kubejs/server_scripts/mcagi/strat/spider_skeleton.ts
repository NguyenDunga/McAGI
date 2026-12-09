/**
 * strat/spider_skeleton.ts — pair *Pin & Snipe* (design/05). Skeleton pins
 * with keep-range volleys; the spider wraps a flank slot so the player
 * cannot face both. One looping step (loop law: repeating beats live in
 * ONE step — a never-completing step starves everything behind it).
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const ORBIT_OMEGA = 0.05;

export const spiderSkeleton: StratDef = {
    key: "spider_skeleton",
    required: ["flank", "range"],
    baseWeight: 20,
    flags: "spider_skeleton",
    steps: [
        {
            name: "pinAndSnipe",
            required: ["flank", "range"],
            onEnter: (ctx) => {
                const s = ctx.member("flank");
                const k = ctx.member("range");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
                if (k) lockTarget(ctx.ops, k.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("flank");
                const k = ctx.member("range");
                if (!s || !k) return true;
                if (!watched(s.pos, ctx.target.pos, ctx.target.lookDir)) {
                    const slot = slotPos(ctx.target.pos, orbitSlot(0, 1));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                }
                ctx.ops.setMotion(k.uid, rangeVel(k.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(k, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(k.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(k.uid, due.from, due.shot.v);
                }
                return false;
            },
            isBroken: (ctx) => ctx.member("flank") === null || ctx.member("range") === null,
            onExit: (ctx) => {
                const k = ctx.member("range");
                if (k) dropBurst(k.uid);
            },
        },
    ],
};