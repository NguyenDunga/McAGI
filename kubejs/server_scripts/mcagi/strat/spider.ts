/**
 * strat/spider.ts — solo *Wrapper* (design/05). Gaze-lurk is free (vanilla
 * freeze); unwatched, the spider holds a wrap slot at r=2 around the player
 * and closes; on adjacency the vanilla leap does the damage (L1 lock only,
 * no effects, no kit pushes while watched — R3-12).
 */
import { current as cfg } from "../config/config.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos, watched } from "../mobs/spider.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const spider: StratDef = {
    key: "spider",
    required: ["flank"],
    baseWeight: 13,
    flags: "spider",
    steps: [
        {
            name: "wrap",
            required: ["flank"],
            onEnter: (ctx) => {
                const s = ctx.member("flank");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("flank");
                if (!s) return true;
                if (!watched(s.pos, ctx.target.pos, ctx.target.lookDir)) {
                    const slot = slotPos(ctx.target.pos, orbitSlot(0, 1));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                }
                // watched ⇒ stand still (gaze-lurk: the vanilla freeze is free)
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => ctx.member("flank") === null,
        },
    ],
};