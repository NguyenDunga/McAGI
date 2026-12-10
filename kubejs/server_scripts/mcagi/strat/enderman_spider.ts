/**
 * strat/enderman_spider.ts — siege *Sealed Web* (design/16, M4.5).
 * Anti-camp ladder rungs 2+3 as one strat: the spider wrap pins the player
 * (or their structure mouth); the enderman, unobserved under wrap pressure,
 * seals the doorCells from outside under full 07 rules (build ledger,
 * ≥4t schedule, exact reverse on exit). Sealed seams get spider leap
 * slots — digging out works (07 fairness), into a web. No doors read ⇒
 * the seal rung skips and the wrap runs alone (16: skip-when-empty).
 */
import { RATE_LIMIT_TICKS, pickMaterial, type PlanCell } from "../mobs/boxplan.js";
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown } from "../mobs/buildrun.js";
import { lockTarget } from "../primitives/aggro.js";
import { holdSlotVel } from "../movement/orbit.js";
import { orbitSlot, slotPos } from "../mobs/spider.js";
import { current as cfg } from "../config/config.js";
import { sealCells } from "./siege.js";
import type { StratDef } from "./_types.js";

/** Squad-keyed seal skip — "no doors, no build" decided once on entry. */
const skipped = new Map<number, boolean>();

export const endermanSpider: StratDef = {
    key: "enderman_spider",
    required: ["utility", "flank"],
    baseWeight: 22,
    flags: "enderman_spider",
    steps: [
        {
            name: "seal",
            required: ["utility"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id);
                const doors = sealCells(ctx.terrain.structure);
                let skip = doors.length === 0 || ctx.build === undefined;
                if (!skip && ctx.build) {
                    const material = pickMaterial(ctx.build.nearby(ent.pos, 16), ctx.build.whitelist);
                    skip = material === null; // nothing whitelist-y nearby — vanilla fallback
                    if (!skip && material !== null) {
                        const cells: PlanCell[] = doors.map((d, i) => ({
                            pos: { ...d },
                            block: material,
                            fireAt: ctx.tick + i * RATE_LIMIT_TICKS,
                            placed: false,
                        }));
                        startBuild(ent.uid, cells, { type: "enderman", squadId: ctx.squad.id });
                    }
                }
                skipped.set(ctx.squad.id, skip);
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return true;
                if (skipped.get(ctx.squad.id) === true) return true; // seal skips → seams
                return buildPhase(ctx.ops, ent, ctx.target, ctx.tick) === "done";
            },
            // enderman dies or suspension >5s (07)
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ent === null || suspendBroken(ent.uid);
            },
            onExit: (ctx) => {
                const ent = ctx.member("utility");
                if (ent) {
                    teardown(ctx.ops, ent.uid); // exact reverse (12/14)
                    dropBuild(ent.uid);
                }
                skipped.delete(ctx.squad.id);
            },
        },
        {
            name: "seams",
            required: ["flank"],
            onEnter: (ctx) => {
                for (const s of ctx.members("flank")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const spiders = ctx.members("flank");
                if (spiders.length === 0) return true;
                const doors = sealCells(ctx.terrain.structure);
                const seams = doors.length > 0 ? doors : [ctx.target.pos];
                spiders.forEach((s, i) => {
                    const seam = seams[i % (seams.length || 1)] ?? ctx.target.pos;
                    const slot = slotPos(seam, orbitSlot(i, Math.max(1, spiders.length)));
                    ctx.ops.setMotion(s.uid, holdSlotVel(s.pos, slot, cfg.slotTolerance, cfg.maxNudgeSpeed));
                });
                return false; // the web holds the exits (loop law)
            },
            isBroken: (ctx) => ctx.members("flank").length < 1, // spider dies pre-seal
        },
    ],
};