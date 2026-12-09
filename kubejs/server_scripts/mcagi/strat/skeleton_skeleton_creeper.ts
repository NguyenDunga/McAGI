/**
 * strat/skeleton_skeleton_creeper.ts — triple *Double Boost Bomb* (design/05).
 * A strikes (low arc at the predicted pos); B re-aims the *flying* creeper
 * (in-flight correction); staggered suppression keeps the player under the
 * bomb path. Anchor law (VERIFY #3): L1 lock BEFORE the prime.
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { crossfireOffset, dropBurst, eyeOf, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import { solveBallistics } from "../primitives/arrow.js";
import { prime as primeFuse, remainingFuse, strikeDelay } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef } from "./_types.js";

const FUSE = 50;
const STRIKE_A = strikeDelay(FUSE, 10) ?? 0; // boost 1 schedule
const AIR_TIME = 8; // phases between boost 1 and the in-flight re-aim
const ORBIT_OMEGA = 0.05;

export const skeletonSkeletonCreeper: StratDef = {
    key: "skeleton_skeleton_creeper",
    required: ["range", "range", "demo"],
    baseWeight: 22,
    flags: "skeleton_skeleton_creeper",
    steps: [
        {
            name: "prime",
            required: ["demo"],
            onEnter: (ctx) => {
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
                const c = ctx.member("demo");
                if (!c) return;
                lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                primeFuse(ctx.ops, c.uid, FUSE);
                c.busy = true;
                c.busySinceTick = ctx.tick;
            },
            run: () => true,
            isBroken: (ctx) => ctx.member("demo") === null,
        },
        {
            name: "boost1",
            required: ["range"],
            run: (ctx) => {
                const c = ctx.member("demo");
                const a = ctx.members("range")[0];
                if (!a) return true;
                if (!c) return true; // gone pre-first-strike — break covers death
                if (ctx.tick - c.busySinceTick < STRIKE_A) return false;
                const from = eyeOf(a);
                const arrow = solveBallistics(from, c.pos);
                const v = arrow
                    ? solveFling(c.pos, predictPos(ctx.target, 10), remainingFuse(c.busySinceTick, FUSE, ctx.tick))
                    : null;
                if (!arrow || !v) return false; // never fire blind
                ctx.ops.shootArrow(a.uid, from, arrow.v);
                ctx.ops.setMotion(c.uid, v);
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
        {
            name: "boost2",
            required: ["range"],
            run: (ctx) => {
                const c = ctx.member("demo");
                if (!c) return true; // A's bomb landed/exploded — skip, no re-aim
                const b = ctx.members("range")[1] ?? ctx.members("range")[0];
                if (!b) return true;
                if (ctx.squad.stepTick < AIR_TIME) return false;
                const from = eyeOf(b);
                const arrow = solveBallistics(from, c.pos);
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                // in-flight re-aim: short-horizon correction onto the new
                // predicted pos — reach scales with the horizon (clamp-safe).
                const p = predictPos(ctx.target, remaining);
                const horizon = Math.max(1, Math.min(remaining, 8));
                const dx = p.x - c.pos.x;
                const dz = p.z - c.pos.z;
                const d = Math.hypot(dx, dz);
                const reach = Math.min(0.5 * d, 0.9 * horizon);
                const aim: Vec3 = {
                    x: c.pos.x + (d > 1e-9 ? (dx / d) * reach : 0),
                    y: c.pos.y,
                    z: c.pos.z + (d > 1e-9 ? (dz / d) * reach : 0),
                };
                const v = arrow ? solveFling(c.pos, aim, horizon) : null;
                if (!arrow || !v) return false; // correction missed — retry
                ctx.ops.shootArrow(b.uid, from, arrow.v);
                ctx.ops.setMotion(c.uid, v);
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
        {
            name: "suppress",
            required: ["range"],
            // staggered volleys under the bomb path; timeout = loop-law escape.
            run: (ctx) => {
                ctx.members("range").forEach((s, i) => {
                    const due = volleyPlan(s, ctx.target, ctx.tick + crossfireOffset(i), {
                        cooldownMult: cfg.cooldownMult,
                        predictWindow: cfg.predictWindow,
                    });
                    if (due) {
                        ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                        ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                    }
                    ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                });
                return false;
            },
            isBroken: (ctx) => ctx.members("range").length === 0,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
    ],
};