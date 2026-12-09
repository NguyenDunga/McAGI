/**
 * strat/enderman_squad.ts — *Bait-box + Builder route* (design/05, 07).
 * Not a cage — a shaped approach corridor: step pyramid from enderman to
 * player (bridge gaps, step over walls) while the front duo holds aggro —
 * the bait IS the mechanic (vanilla look rule satisfied naturally).
 * Build under 07 plausibility; exact reverse on exit.
 */
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planRoute, schedule } from "../mobs/boxplan.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const endermanSquad: StratDef = {
    key: "enderman_squad",
    required: ["utility", "shield", "range"], // front duo + enderman (design/05)
    baseWeight: 15,
    flags: "enderman_squad",
    steps: [
        {
            name: "route",
            required: ["utility", "shield", "range"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id);
                if (!ctx.build) return; // fail-open
                const cells = planRoute(ent.pos, ctx.target.pos, ctx.build);
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return true;
                buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                return false; // route holds; timeout → regroup (loop law)
            },
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ent === null || suspendBroken(ent.uid);
            },
            onExit: (ctx) => {
                const ent = ctx.member("utility");
                if (ent) {
                    teardown(ctx.ops, ent.uid);
                    dropBuild(ent.uid);
                } else teardownSquadBuild(ctx.ops, ctx.squad.id); // dead builder still reverses
            },
        },
    ],
};