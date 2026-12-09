/**
 * strat/baby_zombie_skeleton.ts — pair *Screen & Pierce* (design/05).
 * The baby harass-darts to commit the player's aim; the skeleton fires the
 * moment the player commits to the baby — solver treats allies as
 * nonexistent (the baby never occludes the lane; ghosting law).
 */
import { current as cfg } from "../config/config.js";
import { dartVel } from "../mobs/zombie.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const ORBIT_OMEGA = 0.05;

function tickRng(tick: number): () => number {
    return () => {
        const s = Math.sin(tick * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    };
}

export const babyZombieSkeleton: StratDef = {
    key: "baby_zombie_skeleton",
    required: ["flank", "range"],
    baseWeight: 20,
    flags: "baby_zombie_skeleton",
    steps: [
        {
            name: "screenAndPierce",
            required: ["flank", "range"],
            onEnter: (ctx) => {
                const b = ctx.member("flank");
                const s = ctx.member("range");
                if (b) lockTarget(ctx.ops, b.uid, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const b = ctx.member("flank");
                const s = ctx.member("range");
                if (!b || !s) return true;
                ctx.ops.setMotion(b.uid, dartVel(b.pos, ctx.target.pos, cfg.maxNudgeSpeed * 2, tickRng(ctx.tick)));
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.member("flank") === null || ctx.member("range") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};