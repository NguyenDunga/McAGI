/**
 * strat/skeleton_creeper_creeper.ts — siege *Demolition Team* (design/16,
 * M4.5). Skeleton pins with suppression volleys so pressure keeps the
 * player near the wall being killed; chain breach (15 §2): creeper A
 * primes against a breachable face, creeper B primes mid-settle at
 * successive depth. When the fuse window closes the skeleton takes the
 * plunging lane into the room. Anchor law (VERIFY #3): lock before prime.
 */
import { current as cfg } from "../config/config.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

const FUSE_A = 30;
const FUSE_B = 45;
const PIN_TICKS = 12; // suppression window before the fuses go in
const PLUNGE_TICKS = 20; // the plunging lane into the room

export const skeletonCreeperCreeper: StratDef = {
    key: "skeleton_creeper_creeper",
    required: ["range", "demo", "demo"],
    baseWeight: 22,
    flags: "skeleton_creeper_creeper",
    steps: [
        {
            name: "suppression",
            required: ["range"],
            onEnter: (ctx) => {
                const s = ctx.member("range");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("range");
                if (!s) return true;
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, 0.05, cfg.maxNudgeSpeed));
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
            name: "chainBreach",
            required: ["demo"],
            onEnter: (ctx) => {
                const cs = ctx.members("demo");
                cs.forEach((c, i) => {
                    lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                    primeFuse(ctx.ops, c.uid, i === 0 ? FUSE_A : FUSE_B);
                    c.busy = true;
                    c.busySinceTick = ctx.tick;
                });
            },
            // both fuses burn out inside the step window — the breach is done
            run: (ctx) => ctx.squad.stepTick >= FUSE_B + 5,
            // skeleton dies, or both creepers die pre-detonation (16)
            isBroken: (ctx) => ctx.member("range") === null || ctx.members("demo").length < 2,
        },
        {
            name: "plunge",
            required: ["range"],
            onEnter: (ctx) => {
                const s = ctx.member("range");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("range");
                if (!s) return true;
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return ctx.squad.stepTick >= PLUNGE_TICKS;
            },
            isBroken: (ctx) => ctx.member("range") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};