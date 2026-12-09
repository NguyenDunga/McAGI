/**
 * strat/spider_zombie_skeleton_skeleton_creeper.ts — 5-mob *Full Web*
 * (design/05). Spiders take wrap orbit slots around the player; the zombie
 * anvil-pins the front; two skeletons volley; the creeper primes at the
 * center. The web tightens until the fuse or the timeout decides.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { anvilPoint, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

const FUSE = 45;
const OMEGA = 0.05;

export const spiderZombieSkeletonSkeletonCreeper: StratDef = {
    key: "spider_zombie_skeleton_skeleton_creeper",
    required: ["flank", "shield", "range", "range", "demo"],
    baseWeight: 26,
    flags: "spider_zombie_skeleton_skeleton_creeper",
    steps: [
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
            name: "fullWeb",
            required: ["flank", "shield", "range"],
            onEnter: (ctx) => {
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
                const z = ctx.member("shield");
                if (z) lockTarget(ctx.ops, z.uid, ctx.target.id);
                for (const p of ctx.members("flank")) lockTarget(ctx.ops, p.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const skels = ctx.members("range");
                const spiders = ctx.members("flank");
                if (!z || skels.length === 0) return true;
                ctx.ops.setMotion(z.uid, slideVel(z.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, 1), cfg.maxNudgeSpeed));
                spiders.forEach((p, i) => {
                    if (watched(p.pos, ctx.target.pos, ctx.target.lookDir)) return; // freeze-aware
                    const slot = slotPos(ctx.target.pos, orbitSlot(i, Math.max(2, spiders.length)));
                    ctx.ops.setMotion(p.uid, holdSlotVel(p.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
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
                return false; // the web holds; fuse or timeout decides (loop law)
            },
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("shield") === null,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
    ],
};