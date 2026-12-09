/**
 * strat/skeleton_zombie_creeper.ts — triple *Air Bomb* (design/05, M3).
 * Mortar lob: zombie cannon (high v_y pop), skeleton steer (arrow-strike
 * horizontal nudge), overhead drop; coverInLane ⇒ aim at the cover block.
 * Anchor law (VERIFY #3): L1 lock BEFORE the prime.
 */
import { current as cfg } from "../config/config.js";
import type { PlayerState, Vec3 } from "../state/state.js";
import { dropBurst, eyeOf, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import { solveBallistics } from "../primitives/arrow.js";
import { prime as primeFuse, remainingFuse, strikeDelay } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef } from "./_types.js";

const FUSE = 45;
const STRIKE_AT = strikeDelay(FUSE, 10) ?? 0; // cannon schedule
const STEER_DELAY = 3; // phases between cannon and steer
const CANNON_RISE = 3; // mortar pop height above the creeper
const ORBIT_OMEGA = 0.05;

/** Cannon aim (pure): near-vertical pop, biased toward the player. */
export function cannonAim(from: Vec3, target: Vec3): Vec3 {
    return {
        x: from.x + (target.x - from.x) * 0.15,
        y: from.y + CANNON_RISE,
        z: from.z + (target.z - from.z) * 0.15,
    };
}

/** Steer aim (pure): horizontal nudge — halfway to the prediction. */
export function steerAim(from: Vec3, target: PlayerState, ticks: number): Vec3 {
    const p = predictPos(target, ticks);
    return { x: from.x + (p.x - from.x) * 0.5, y: from.y, z: from.z + (p.z - from.z) * 0.5 };
}

export const skeletonZombieCreeper: StratDef = {
    key: "skeleton_zombie_creeper",
    required: ["range", "shield", "demo"],
    baseWeight: 22,
    flags: "skeleton_zombie_creeper",
    steps: [
        {
            name: "prime",
            required: ["demo"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                if (z) lockTarget(ctx.ops, z.uid, ctx.target.id); // anchor first (#3)
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
                const c = ctx.member("demo");
                if (!c) return;
                lockTarget(ctx.ops, c.uid, ctx.target.id);
                primeFuse(ctx.ops, c.uid, FUSE);
                c.busy = true;
                c.busySinceTick = ctx.tick;
            },
            run: () => true,
            isBroken: (ctx) => ctx.member("demo") === null,
        },
        {
            name: "cannon",
            required: ["shield"],
            run: (ctx) => {
                const z = ctx.member("shield");
                const c = ctx.member("demo");
                if (!z) return true;
                if (!c) return true;
                if (ctx.tick - c.busySinceTick < STRIKE_AT) return false;
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                const aim = ctx.terrain.coverInLane > 0 ? ctx.target.pos : cannonAim(c.pos, ctx.target.pos);
                const v = solveFling(c.pos, aim, remaining);
                if (!v) return false; // never fire blind — retry as the fuse burns
                ctx.ops.setMotion(c.uid, v); // melee strike: motion-at-impact
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("shield") === null,
        },
        {
            name: "steer",
            required: ["range"],
            run: (ctx) => {
                const s = ctx.member("range");
                const c = ctx.member("demo");
                if (!s || !c) return true;
                if (ctx.squad.stepTick < STEER_DELAY) return false;
                const from = eyeOf(s);
                const arrow = solveBallistics(from, c.pos);
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                const v = arrow ? solveFling(c.pos, steerAim(c.pos, ctx.target, remaining), remaining) : null;
                if (!arrow || !v) return false; // in-flight solve missed — retry
                ctx.ops.shootArrow(s.uid, from, arrow.v); // the steer strike
                ctx.ops.setMotion(c.uid, v);
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
        {
            name: "pressure",
            required: ["range"],
            // range pressure while the bomb falls; timeout = loop-law escape.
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
                return false;
            },
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("range") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};