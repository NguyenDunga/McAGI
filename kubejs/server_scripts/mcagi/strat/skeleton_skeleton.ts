/**
 * strat/skeleton_skeleton.ts — pair *Overwatch Rotation* (design/05).
 * Two skeletons at staggered range bands alternate volley pressure — when
 * one is drawing, the other covers. Ghosting: orbits may overlap; the
 * fire solutions are computed collision-free.
 */
import { current as cfg } from "../config/config.js";
import { dropBurst, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import { keepRangeVel } from "../movement/orbit.js";
import type { StratDef } from "./_types.js";

const BANDS: Array<[number, number]> = [
    [10, 14], // primary anchor band (05 skeleton)
    [14, 18], // overwatch band — staggered so lanes diverge
];
const OMEGA = 0.05;

export const skeletonSkeleton: StratDef = {
    key: "skeleton_skeleton",
    required: ["range", "range"],
    baseWeight: 20,
    flags: "skeleton_skeleton",
    steps: [
        {
            name: "overwatch",
            required: ["range", "range"],
            onEnter: (ctx) => {
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const skels = ctx.members("range");
                if (skels.length < 2) return true;
                skels.forEach((s, i) => {
                    const [min, max] = BANDS[i] as [number, number];
                    ctx.ops.setMotion(s.uid, keepRangeVel(s.pos, ctx.target.pos, min, max, i === 0 ? OMEGA : -OMEGA, cfg.maxNudgeSpeed));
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
            isBroken: (ctx) => ctx.members("range").length < 2,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
    ],
};