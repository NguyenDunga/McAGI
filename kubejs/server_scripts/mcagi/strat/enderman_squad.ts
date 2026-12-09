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
                const e = ctx.member("utility");
                if (!e) return;
                lockTarget(ctx.ops, e.uid, ctx.target.id);
                if (!ctx.build) return; // fail-open
                const cells = planRoute(e.pos, ctx.target.pos, ctx.build);
                if (cells) startBuild(e.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const e = ctx.member("utility");
                if (!e) return true;
                buildPhase(ctx.ops, e, ctx.target, ctx.tick);
                return false; // route holds; timeout → regroup (loop law)
            },
            isBroken: (ctx) => {
                const e = ctx.member("utility");
                return e === null || suspendBroken(e.uid);
            },
            onExit: (ctx) => {
                const e = ctx.member("utility");
                if (e) {
                    teardown(ctx.ops, e.uid);
                    dropBuild(e.uid);
                } else teardownSquadBuild(ctx.ops, ctx.squad.id); // dead builder still reverses
            },
        },
    ],
};