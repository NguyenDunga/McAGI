/**
 * strat/spider_spider.ts — pair *Twin Wrap* (design/05). Two spiders take
 * OPPOSITE orbit slots (0 and π at r=2) — surround geometry. Ghosting: slot
 * math treats allies as nonexistent; the weave is legal and expected.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const spiderSpider: StratDef = {
    key: "spider_spider",
    required: ["flank", "flank"],
    baseWeight: 20,
    flags: "spider_spider",
    steps: [
        {
            name: "twinWrap",
            required: ["flank", "flank"],
            onEnter: (ctx) => {
                for (const s of ctx.members("flank")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const spiders = ctx.members("flank");
                if (spiders.length < 2) return true;
                spiders.forEach((s, i) => {
                    if (watched(s.pos, ctx.target.pos, ctx.target.lookDir)) return; // freeze-aware
                    const slot = slotPos(ctx.target.pos, orbitSlot(i, 2));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.members("flank").length < 2,
        },
    ],
};