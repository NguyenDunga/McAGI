/**
 * strat/skeleton_skeleton_skeleton.ts — triple *Rolling Barrage*
 * (design/16, M4.5). Three skeletons, volley cooldowns staggered ⅓ apart:
 * zero dead time — one draws, one looses, one repositions. Plunging fire
 * (15 §7) rides the existing high arc whenever roofAbove/coverInLane; the
 * post-dodge arrows converge from three angles. The stagger is
 * step-relative (squad.stepTick) — no module state, no clock.
 */
import { current as cfg } from "../config/config.js";
import { dropBurst, rangeVel, volleyPlan, VOLLEY_CD } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const OMEGA = 0.05;

/** ⅓ of one volley cycle — the zero-dead-time spacing (16). */
function staggerTicks(cooldownMult: number): number {
    return Math.max(1, Math.round((VOLLEY_CD * cooldownMult) / 3));
}

export const skeletonSkeletonSkeleton: StratDef = {
    key: "skeleton_skeleton_skeleton",
    required: ["range", "range", "range"],
    baseWeight: 22,
    flags: "skeleton_skeleton_skeleton",
    steps: [
        {
            name: "barrage",
            required: ["range"],
            onEnter: (ctx) => {
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const skels = ctx.members("range");
                if (skels.length < 3) return true;
                const stagger = staggerTicks(cfg.cooldownMult);
                skels.forEach((s, i) => {
                    // alternating orbit sense — three angles, one wheel
                    ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, i === 1 ? -OMEGA : OMEGA, cfg.maxNudgeSpeed));
                    if (ctx.squad.stepTick < i * stagger) return; // staggered draw
                    const due = volleyPlan(s, ctx.target, ctx.tick, {
                        cooldownMult: cfg.cooldownMult,
                        predictWindow: cfg.predictWindow,
                    });
                    if (due) {
                        ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                        ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                    }
                });
                return false; // the barrage loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.members("range").length < 3,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
    ],
};