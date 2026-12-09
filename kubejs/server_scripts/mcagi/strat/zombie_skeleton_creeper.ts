/**
 * strat/zombie_skeleton_creeper.ts — triple *Siege Trio* (design/05).
 * Zombie anvil-pins toward the skeleton's lane; skeleton suppresses with
 * volleys down it; creeper primes frozen; terrain picks the finisher —
 * trapdoor (hazard) or zombie melee-strike launch. Anchor law (VERIFY #3).
 */
import { current as cfg } from "../config/config.js";
import type { MobState } from "../state/state.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { anvilPoint, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse, remainingFuse } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef, StepCtx } from "./_types.js";

const FUSE = 35;
const OMEGA = 0.05;

export const zombieSkeletonCreeper: StratDef = {
    key: "zombie_skeleton_creeper",
    required: ["shield", "range", "demo"],
    baseWeight: 22,
    flags: "zombie_skeleton_creeper",
    steps: [
        {
            name: "siege",
            required: ["shield", "range"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                if (z) lockTarget(ctx.ops, z.uid, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                if (!z || !s) return true;
                // anvil steers toward the skeleton's lane (away from open space)
                ctx.ops.setMotion(z.uid, slideVel(z.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, 1), cfg.maxNudgeSpeed));
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return ctx.squad.stepTick >= 10; // pressure window, then the fuse
            },
            isBroken: (ctx) => ctx.member("shield") === null || ctx.member("range") === null,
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
            name: "finisher",
            required: ["shield"],
            run: (ctx) => finisher(ctx, ctx.member("shield"), ctx.member("demo")),
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};

/** Terrain picks: trapdoor under the feet on hazard, else zombie launch. */
function finisher(ctx: StepCtx, z: MobState | null, c: MobState | null): boolean {
    if (!z || !c) return true;
    if (ctx.tick - c.busySinceTick < 6) return false;
    const hazard = ctx.terrain.lavaNear > 0 || ctx.terrain.ledgeNear > 0;
    const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
    const aim = hazard
        ? { x: ctx.target.pos.x, y: ctx.target.pos.y - 1, z: ctx.target.pos.z }
        : predictPos(ctx.target, remaining);
    const v = solveFling(c.pos, aim, remaining);
    if (!v) return false; // retry as the fuse burns
    ctx.ops.setMotion(c.uid, v); // motion-at-impact (zombie melee strike)
    return true;
}