/**
 * strat/spider_spider_spider.ts — triple *Triple Web* (design/16, M4.5).
 * Three 120° orbit slots at r=2 — the wrap has no gaps: every escape
 * bearing has a web on it. Gaze-freeze rhythm rotates: only the watched
 * spider freezes, the other two advance in its window (the vanilla freeze
 * is exploited, never fought). Siege interplay (15 §6 rung 3): on seal-out
 * the seams get leap slots — strat/enderman_spider owns the seal itself.
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const spiderSpiderSpider: StratDef = {
    key: "spider_spider_spider",
    required: ["flank", "flank", "flank"],
    baseWeight: 22,
    flags: "spider_spider_spider",
    steps: [
        {
            name: "tripleWeb",
            required: ["flank"],
            onEnter: (ctx) => {
                for (const s of ctx.members("flank")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const spiders = ctx.members("flank");
                if (spiders.length < 3) return true;
                spiders.forEach((s, i) => {
                    if (watched(s.pos, ctx.target.pos, ctx.target.lookDir)) return; // freeze rhythm
                    const slot = slotPos(ctx.target.pos, orbitSlot(i, 3));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // gapless wrap holds until timeout (loop law)
            },
            // two of three lose contact ⇒ regroup to the pair geometry (16)
            isBroken: (ctx) => ctx.members("flank").length < 2,
        },
    ],
};