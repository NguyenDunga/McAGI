/**
 * strat/zombie_skeleton_skeleton.ts — triple *Crossfire* (design/05).
 * Zombie body-blocks the lane; two skeletons volley from staggered angles
 * (±15° orbit separation via distinct omegas; the 6t fire stagger is
 * arena-tuned — crossfireOffset is the sync knob when it lands).
 */
import { current as cfg } from "../config/config.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { laneBlockPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const OMEGA_A = 0.05;
const OMEGA_B = -0.043; // ≈ ±15° separation, opposite sweep

export const zombieSkeletonSkeleton: StratDef = {
    key: "zombie_skeleton_skeleton",
    required: ["shield", "range", "range"],
    baseWeight: 22,
    flags: "zombie_skeleton_skeleton",
    steps: [
        {
            name: "crossfire",
            required: ["shield", "range", "range"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const skels = ctx.members("range");
                if (!z || skels.length < 2) return true;
                const lane = laneBlockPoint(ctx.target.pos, z.pos, 0.35);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                skels.forEach((s, i) => {
                    ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, i === 0 ? OMEGA_A : OMEGA_B, cfg.maxNudgeSpeed));
                    const due = volleyPlan(s, ctx.target, ctx.tick, {
                        cooldownMult: cfg.cooldownMult,
                        predictWindow: cfg.predictWindow,
                    });
                    if (due) {
                        ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                        ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                    }
                });
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.member("shield") === null || ctx.members("range").length < 2,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
    ],
};

