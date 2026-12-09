/**
 * strat/enderman_solo.ts — solo *Boxing* (design/05, design/07).
 * Pattern by terrain (fluids skip); build order exits→sides→roof under 07
 * plausibility; the win condition is TIME — the box holds while the squad
 * commits and reverses exactly on exit (M4 gate law). No build port or no
 * plan ⇒ fail open: regroup and rescore (14).
 */
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planBox, schedule, selectPattern } from "../mobs/boxplan.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const endermanSolo: StratDef = {
    key: "enderman_solo",
    required: ["utility"],
    baseWeight: 14,
    flags: "enderman_solo",
    steps: [
        {
            name: "box",
            required: ["utility"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id); // stay near the plan area
                if (!ctx.build) return; // fail-open: no port ⇒ no plan
                const pattern = selectPattern(ctx.terrain, ctx.terrain.enclosed > 0);
                if (pattern === null) return; // fluids nearby — skip (07)
                const cells = planBox(pattern, ctx.target.pos, ent.pos, ctx.build);
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return true;
                buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                // the box holds (win condition = time); timeout → break →
                // regroup → onExit teardown. Loop law: timeout always fires.
                return false;
            },
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ent === null || suspendBroken(ent.uid);
            },
            onExit: (ctx) => {
                const ent = ctx.member("utility");
                if (ent) {
                    teardown(ctx.ops, ent.uid); // exact reverse (12/14 law)
                    dropBuild(ent.uid);
                } else teardownSquadBuild(ctx.ops, ctx.squad.id); // dead builder still reverses
            },
        },
    ],
};

