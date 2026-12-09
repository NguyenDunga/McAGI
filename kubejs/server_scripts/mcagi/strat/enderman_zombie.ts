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
                const e = ctx.member("utility");
                const z = ctx.member("shield");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                if (!e) return;
                lockTarget(ctx.ops, e.uid, ctx.target.id);
                if (!ctx.build) return;
                // open side = the direction the anvil pushes INTO (toward open space)
                const cells = planBox("wall", ctx.target.pos, e.pos, ctx.build, [[z && z.pos.x > ctx.target.pos.x ? -1 : 1, 0]]);
                if (cells) startBuild(e.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const e = ctx.member("utility");
                const z = ctx.member("shield");
                if (!e || !z) return true;
                buildPhase(ctx.ops, e, ctx.target, ctx.tick);
                const lane = laneBlockPoint(ctx.target.pos, z.pos, 0.35);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => {
                const e = ctx.member("utility");
                return ctx.member("shield") === null || (e !== null && suspendBroken(e.uid));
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

