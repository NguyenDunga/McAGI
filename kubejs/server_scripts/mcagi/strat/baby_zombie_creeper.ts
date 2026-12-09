/**
 * strat/baby_zombie_creeper.ts — pair *Live Screen* (design/05). The creeper
 * primes; the baby screens between player and fuse — hissi-panic escape is
 * met by baby speed re-occupying the gap; the fuse wins. Anchor law
 * (VERIFY #3): L1 lock before the prime.
 */
import { current as cfg } from "../config/config.js";
import { dartVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

const FUSE = 30;

function tickRng(tick: number): () => number {
    return () => {
        const s = Math.sin(tick * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    };
}

export const babyZombieCreeper: StratDef = {
    key: "baby_zombie_creeper",
    required: ["flank", "demo"],
    baseWeight: 20,
    flags: "baby_zombie_creeper",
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
            name: "liveScreen",
            required: ["flank"],
            onEnter: (ctx) => {
                const b = ctx.member("flank");
                if (b) lockTarget(ctx.ops, b.uid, ctx.target.id);
            },
            run: (ctx) => {
                const b = ctx.member("flank");
                const c = ctx.member("demo");
                if (!b || !c) return true;
                // screen the gap: dart to the midpoint between player and fuse
                const mid = { x: (ctx.target.pos.x + c.pos.x) / 2, y: ctx.target.pos.y, z: (ctx.target.pos.z + c.pos.z) / 2 };
                ctx.ops.setMotion(b.uid, dartVel(b.pos, mid, cfg.maxNudgeSpeed * 2, tickRng(ctx.tick)));
                return false; // the fuse or timeout decides (loop law)
            },
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("flank") === null,
        },
    ],
};