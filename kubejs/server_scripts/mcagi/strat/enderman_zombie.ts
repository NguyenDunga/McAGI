/**
 * strat/enderman_zombie.ts — pair *Tomb* (design/05).
 * Zombie anvil-pressures the player toward a wall/cliff; enderman seals the
 * remaining exits (wall-off-exit, open side away from the anvil push) —
 * "a tomb with one door, and the door is a fist" (05 law, applied to
 * architecture). Build under 07; exact reverse on exit.
 */
import { current as cfg } from "../config/config.js";
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planBox, schedule } from "../mobs/boxplan.js";
import { laneBlockPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

export const endermanZombie: StratDef = {
    key: "enderman_zombie",
    required: ["utility", "shield"],
    baseWeight: 20,
    flags: "enderman_zombie",
    steps: [
        {
            name: "tomb",
            required: ["utility", "shield"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                const z = ctx.member("shield");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id);
                if (!ctx.build) return;
                // open side = the direction the anvil pushes INTO (toward open space)
                const cells = planBox("wall", ctx.target.pos, ent.pos, ctx.build, [[z && z.pos.x > ctx.target.pos.x ? -1 : 1, 0]]);
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                const z = ctx.member("shield");
                if (!ent || !z) return true;
                buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                const lane = laneBlockPoint(ctx.target.pos, z.pos, 0.35);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ctx.member("shield") === null || (ent !== null && suspendBroken(ent.uid));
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

