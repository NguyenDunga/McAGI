/**
 * strat/enderman_creeper.ts — pair *Sealed Room* (design/05).
 * Creeper primes frozen at the center; enderman domes/walls the room around
 * the player so the blast has nowhere to go but through. Anchor law
 * (VERIFY #3): L1 lock BEFORE the prime. Build under 07; reverse on exit.
 */
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planBox, schedule, selectPattern } from "../mobs/boxplan.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

const FUSE = 30;

export const endermanCreeper: StratDef = {
    key: "enderman_creeper",
    required: ["utility", "demo"],
    baseWeight: 20,
    flags: "enderman_creeper",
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
            name: "seal",
            required: ["utility"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id);
                if (!ctx.build) return;
                const pattern = selectPattern(ctx.terrain, ctx.terrain.enclosed > 0) ?? "wall";
                const cells = planBox(pattern, ctx.target.pos, ent.pos, ctx.build);
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                if (!ent) return true;
                buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                return false; // sealed room holds; timeout → regroup
            },
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ent === null || ctx.member("demo") === null || suspendBroken(ent.uid);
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