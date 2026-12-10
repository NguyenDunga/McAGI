/**
 * strat/spider_creeper_creeper.ts — siege *No Safe Side* (design/16,
 * M4.5). Spiders wrap and hold — the wrap IS the anchor. Two creepers
 * prime at opposite sides of the wrap center (staggered 40/50t), frozen
 * and hissing on two bearings; panic-retreat from either hiss is met by
 * spider leaps re-centering on the other fuse. Structure variant (15): on
 * kind='house' the wrap center prefers the breach mouth — the fuse sits
 * where the player must run. Anchor law (VERIFY #3): lock before prime.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import { funnelCenter } from "./siege.js";
import type { StratDef } from "./_types.js";

const FUSE_A = 40;
const FUSE_B = 50;

export const spiderCreeperCreeper: StratDef = {
    key: "spider_creeper_creeper",
    required: ["flank", "demo", "demo"],
    baseWeight: 22,
    flags: "spider_creeper_creeper",
    steps: [
        {
            name: "prime",
            required: ["demo"],
            onEnter: (ctx) => {
                if (ctx.members("flank").length < 2) return; // a spider must live pre-prime
                const cs = ctx.members("demo");
                cs.forEach((c, i) => {
                    lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                    primeFuse(ctx.ops, c.uid, i === 0 ? FUSE_A : FUSE_B);
                    c.busy = true;
                    c.busySinceTick = ctx.tick;
                });
            },
            run: () => true, // primed = frozen; the wrap step holds the geometry
            // a spider dies pre-prime, or either creeper dies pre-detonation
            isBroken: (ctx) => ctx.members("flank").length < 2 || ctx.members("demo").length < 2,
        },
        {
            name: "wrap",
            required: ["flank"],
            onEnter: (ctx) => {
                for (const s of ctx.members("flank")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const spiders = ctx.members("flank");
                if (spiders.length === 0) return true;
                // breach-mouth preference: the wrap center where the player runs
                const center = funnelCenter(ctx.target.pos, ctx.terrain.structure);
                spiders.forEach((s, i) => {
                    if (watched(s.pos, ctx.target.pos, ctx.target.lookDir)) return;
                    const slot = slotPos(center, orbitSlot(i, Math.max(2, spiders.length)));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // the pincer metronome holds (loop law)
            },
            isBroken: (ctx) => ctx.members("flank").length < 2 || ctx.members("demo").length < 2,
        },
    ],
};