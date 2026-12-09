/**
 * strat/enderman_skeleton.ts — pair *Blindside Snipe* (design/05).
 * Enderman walls the sightline between player and skeleton (wall-off-exit
 * pattern, open side facing the shooter); skeleton volleys down the funnel
 * from the sealed angle. Build under 07 plausibility; reverse on exit.
 */
import { current as cfg } from "../config/config.js";
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, suspendBroken, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planBox, schedule } from "../mobs/boxplan.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const ORBIT_OMEGA = 0.05;

/** Open side faces the shooter: the wall seals every other direction. */
function openDirsToward(shooterPos: { x: number; z: number }, playerPos: { x: number; z: number }): Array<[number, number]> {
    const dx = shooterPos.x - playerPos.x;
    const dz = shooterPos.z - playerPos.z;
    if (Math.abs(dx) >= Math.abs(dz)) return [[Math.sign(dx) || 1, 0]];
    return [[0, Math.sign(dz) || 1]];
}

export const endermanSkeleton: StratDef = {
    key: "enderman_skeleton",
    required: ["utility", "range"],
    baseWeight: 20,
    flags: "enderman_skeleton",
    steps: [
        {
            name: "wallAndSnipe",
            required: ["utility", "range"],
            onEnter: (ctx) => {
                const ent = ctx.member("utility");
                const s = ctx.member("range");
                if (ent) lockTarget(ctx.ops, ent.uid, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
                if (!ent || !s || !ctx.build) return;
                const cells = planBox("wall", ctx.target.pos, ent.pos, ctx.build, openDirsToward(s.pos, ctx.target.pos));
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                const s = ctx.member("range");
                if (!ent || !s) return true;
                buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => {
                const ent = ctx.member("utility");
                return ctx.member("range") === null || (ent !== null && suspendBroken(ent.uid));
            },
            onExit: (ctx) => {
                const ent = ctx.member("utility");
                const s = ctx.member("range");
                if (ent) {
                    teardown(ctx.ops, ent.uid);
                    dropBuild(ent.uid);
                } else teardownSquadBuild(ctx.ops, ctx.squad.id); // dead builder still reverses
                if (s) dropBurst(s.uid);
            },
        },
    ],
};