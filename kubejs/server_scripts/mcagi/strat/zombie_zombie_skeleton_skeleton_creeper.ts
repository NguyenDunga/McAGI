/**
 * strat/zombie_zombie_skeleton_skeleton_creeper.ts — 5-mob *Anvil Storm*
 * (design/05). Zombies anvil-press the front; two skeletons volley and then
 * ARROW-STRIKE the primed creeper into the packed player (motion-at-impact,
 * M3 solver); the anvil closes with a bang. Anchor law (VERIFY #3).
 */
import { current as cfg } from "../config/config.js";
import type { MobState, Vec3 } from "../state/state.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { anvilPoint, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { solveBallistics } from "../primitives/arrow.js";
import { prime as primeFuse, remainingFuse } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef, StepCtx } from "./_types.js";

const FUSE = 40;
const FLIGHT_ESTIMATE = 10;
const PIN_TICKS = 12;
const OMEGA = 0.05;

export const zombieZombieSkeletonSkeletonCreeper: StratDef = {
    key: "zombie_zombie_skeleton_skeleton_creeper",
    required: ["shield", "shield", "range", "range", "demo"],
    baseWeight: 26,
    flags: "zombie_zombie_skeleton_skeleton_creeper",
    steps: [
        {
            name: "herd",
            required: ["shield", "range"],
            onEnter: (ctx) => {
                for (const z of ctx.members("shield")) lockTarget(ctx.ops, z.uid, ctx.target.id);
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const zs = ctx.members("shield");
                const skels = ctx.members("range");
                if (zs.length === 0 || skels.length === 0) return true;
                zs.forEach((z, i) => {
                    ctx.ops.setMotion(z.uid, slideVel(z.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, i === 0 ? 1 : -1), cfg.maxNudgeSpeed));
                });
                for (const s of skels) {
                    ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, OMEGA, cfg.maxNudgeSpeed));
                    const due = volleyPlan(s, ctx.target, ctx.tick, {
                        cooldownMult: cfg.cooldownMult,
                        predictWindow: cfg.predictWindow,
                    });
                    if (due) {
                        ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                        ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                    }
                }
                return ctx.squad.stepTick >= PIN_TICKS;
            },
            isBroken: (ctx) => ctx.members("range").length === 0,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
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
            name: "launch",
            required: ["range"],
            run: (ctx) => strikeAnvilStorm(ctx, ctx.member("range"), ctx.member("demo")),
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};

function eyeOfMob(m: MobState): Vec3 {
    return { x: m.pos.x, y: m.pos.y + 1.4, z: m.pos.z };
}

function strikeAnvilStorm(ctx: StepCtx, striker: MobState | null, creeper: MobState | null): boolean {
    if (!striker || !creeper) return true;
    if (ctx.tick - creeper.busySinceTick < 6) return false; // let the fuse settle
    const from = eyeOfMob(striker);
    const arrow = solveBallistics(from, creeper.pos);
    if (!arrow) return false; // never fire blind
    const remaining = remainingFuse(creeper.busySinceTick, FUSE, ctx.tick);
    const v = solveFling(creeper.pos, predictPos(ctx.target, remaining), remaining);
    if (!v) return false; // retry as the fuse burns
    ctx.ops.shootArrow(striker.uid, from, arrow.v);
    ctx.ops.setMotion(creeper.uid, v);
    return true;
}