/**
 * strat/skeleton_creeper.ts — pair *Airburst + Line-clear* (design/05, M3).
 * Skeleton pins with volley pressure; creeper primes (40t) frozen; the
 * skeleton arrow-strikes it — motion-at-impact arcs it to the player's
 * predicted position (airburst). coverInLane > 0 ⇒ line-clear: detonate the
 * cover block instead, then a free L2 shot through the new lane.
 * Anchor law (VERIFY #3): L1 lock BEFORE every prime.
 */
import { current as cfg } from "../config/config.js";
import type { PlayerState, Vec3 } from "../state/state.js";
import { dropBurst, eyeOf, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { laneBlockPoint } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { solveBallistics } from "../primitives/arrow.js";
import { prime as primeFuse, remainingFuse, strikeDelay } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef } from "./_types.js";

const FUSE = 40;
const FLIGHT_ESTIMATE = 10;
const STRIKE_AT = strikeDelay(FUSE, FLIGHT_ESTIMATE) ?? 0;
const ORBIT_OMEGA = 0.05;
const PIN_TICKS = 12; // pressure window before the fuse goes in

/** Aim selector (pure): line-clear hits the cover in the shot lane;
 * airburst hits the player's predicted position. */
export function burstAim(coverInLane: number, target: PlayerState, skelPos: Vec3, ticks: number): Vec3 {
    return coverInLane > 0
        ? laneBlockPoint(target.pos, skelPos, 0.5)
        : predictPos(target, ticks);
}

export const skeletonCreeper: StratDef = {
    key: "skeleton_creeper",
    required: ["range", "demo"],
    baseWeight: 20,
    flags: "skeleton_creeper",
    steps: [
        {
            name: "pin",
            required: ["range"],
            onEnter: (ctx) => {
                const s = ctx.member("range");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("range");
                if (!s) return true;
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return ctx.squad.stepTick >= PIN_TICKS;
            },
            isBroken: (ctx) => ctx.member("range") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
        {
            name: "prime",
            required: ["demo"],
            onEnter: (ctx) => {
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
            name: "airburst",
            required: ["range"],
            run: (ctx) => {
                const s = ctx.member("range");
                const c = ctx.member("demo");
                if (!s || !c) return true;
                if (ctx.tick - c.busySinceTick < STRIKE_AT) return false;
                const from = eyeOf(s);
                const arrow = solveBallistics(from, c.pos);
                if (!arrow) return false; // never fire blind
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                const v = solveFling(c.pos, burstAim(ctx.terrain.coverInLane, ctx.target, s.pos, remaining), remaining);
                if (!v) return false; // retry as the fuse burns
                ctx.ops.shootArrow(s.uid, from, arrow.v); // the strike (motion-at-impact)
                ctx.ops.setMotion(c.uid, v);
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};