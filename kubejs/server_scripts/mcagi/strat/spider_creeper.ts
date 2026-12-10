/**
 * strat/spider_creeper.ts — pair *Fuse Center* (design/05). The creeper
 * primes frozen at the center; spiders hold wrap slots that keep the player
 * near it — the surround is the funnel. Anchor law (VERIFY #3): L1 lock
 * before the prime; the hiss does the kill (no striker in this composition).
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import { funnelCenter } from "./siege.js";
import type { StratDef } from "./_types.js";

const FUSE = 30;

export const spiderCreeper: StratDef = {
    key: "spider_creeper",
    required: ["flank", "demo"],
    baseWeight: 20,
    flags: "spider_creeper",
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
            name: "fuseCenter",
            required: ["flank"],
            onEnter: (ctx) => {
                for (const s of ctx.members("flank")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const spiders = ctx.members("flank");
                if (spiders.length === 0) return true;
                // M4.5 (16): the wrap center prefers a breach mouth when one
                // exists — the fuse sits where the player must run.
                const center = funnelCenter(ctx.target.pos, ctx.terrain.structure);
                spiders.forEach((s, i) => {
                    if (watched(s.pos, ctx.target.pos, ctx.target.lookDir)) return;
                    const slot = slotPos(center, orbitSlot(i, Math.max(2, spiders.length)));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // hold until the fuse or timeout decides (loop law)
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};