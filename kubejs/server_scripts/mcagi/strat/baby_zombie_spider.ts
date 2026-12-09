/**
 * strat/baby_zombie_spider.ts — pair *Ride & Raid* (design/05). The baby
 * mounts the spider (vanilla jockey form, VERIFY #7) — one fast leaping
 * assault unit; on spider death the baby degrades to solo raid via regroup.
 * Interop unverified ⇒ solo from the start (never crash, 14).
 */
import { current as cfg } from "../config/config.js";
import type { MobState } from "../state/state.js";
import { chargeVel } from "../movement/locomotion.js";
import { dartVel, rideDecision } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef, StepCtx } from "./_types.js";

function tickRng(tick: number): () => number {
    return () => {
        const s = Math.sin(tick * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    };
}

function split(ctx: StepCtx): { baby: MobState | null; spider: MobState | null } {
    const flanks = ctx.members("flank");
    return {
        baby: flanks.find((m) => m.variant === "baby") ?? null,
        spider: flanks.find((m) => m.type === "spider") ?? null,
    };
}

export const babyZombieSpider: StratDef = {
    key: "baby_zombie_spider",
    required: ["flank", "flank"],
    baseWeight: 20,
    flags: "baby_zombie_spider",
    steps: [
        {
            name: "rideAndRaid",
            required: ["flank", "flank"],
            onEnter: (ctx) => {
                const { baby, spider } = split(ctx);
                if (baby) lockTarget(ctx.ops, baby.uid, ctx.target.id);
                if (spider) lockTarget(ctx.ops, spider.uid, ctx.target.id);
                const decision = rideDecision(spider ? [spider] : [], ctx.interop?.ride ?? false);
                if (decision === "mount" && baby && spider) ctx.ops.ride(baby.uid, spider.uid);
                // "solo" ⇒ the jockey unit simply isn't formed; both still fight
            },
            run: (ctx) => {
                const { baby, spider } = split(ctx);
                if (!baby || !spider) return true;
                ctx.ops.setMotion(spider.uid, chargeVel(spider.pos, ctx.target.pos, cfg.maxNudgeSpeed * 2));
                ctx.ops.setMotion(baby.uid, dartVel(baby.pos, ctx.target.pos, cfg.maxNudgeSpeed * 2, tickRng(ctx.tick)));
                return false; // staggered pressure until timeout (loop law)
            },
            isBroken: (ctx) => split(ctx).spider === null,
        },
    ],
};