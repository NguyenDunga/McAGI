/**
 * strat/full_squad.ts — *The Play* (composite finale, design/05).
 * Funnel (zombies interpose L/R, enderman walls the flanks) → volley
 * (skeletons crossfire down the funnel) → finisher by terrain: trapdoor
 * (lava/ledge), airburst (open sky). Any step break → regroup → next-best
 * (the loop, R6-28). Enderman builds under 07; exact reverse on exit.
 */
import { current as cfg } from "../config/config.js";
import { dropBuild, startBuild } from "../mobs/buildledger.js";
import { buildPhase, teardown, teardownSquadBuild } from "../mobs/buildrun.js";
import { planBox, schedule } from "../mobs/boxplan.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { anvilPoint, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { solveBallistics } from "../primitives/arrow.js";
import { prime as primeFuse, remainingFuse } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import { faceAim } from "./siege.js";
import type { StratDef } from "./_types.js";

const FUSE = 40;
const OMEGA = 0.05;

export const fullSquad: StratDef = {
    key: "full_squad",
    required: ["shield", "range", "demo", "flank", "utility"],
    baseWeight: 28,
    flags: "full_squad",
    steps: [
        {
            name: "funnel",
            required: ["shield", "utility"],
            onEnter: (ctx) => {
                for (const z of ctx.members("shield")) lockTarget(ctx.ops, z.uid, ctx.target.id);
                const ent = ctx.member("utility");
                if (!ent) return;
                lockTarget(ctx.ops, ent.uid, ctx.target.id);
                if (!ctx.build) return; // fail-open: funnel without the walls
                const cells = planBox("wall", ctx.target.pos, ent.pos, ctx.build);
                if (cells) startBuild(ent.uid, schedule(cells, ctx.tick), { type: "enderman", squadId: ctx.squad.id });
            },
            run: (ctx) => {
                const ent = ctx.member("utility");
                if (ent) buildPhase(ctx.ops, ent, ctx.target, ctx.tick);
                ctx.members("shield").forEach((z, i) => {
                    ctx.ops.setMotion(z.uid, slideVel(z.pos, anvilPoint(ctx.target.pos, ctx.target.velocity, i === 0 ? 1 : -1), cfg.maxNudgeSpeed));
                });
                return ctx.squad.stepTick >= 20; // funnel window, then the volley
            },
            isBroken: (ctx) => ctx.members("shield").length === 0,
            onExit: (ctx) => {
                const ent = ctx.member("utility");
                if (ent) {
                    teardown(ctx.ops, ent.uid);
                    dropBuild(ent.uid);
                } else teardownSquadBuild(ctx.ops, ctx.squad.id); // dead builder still reverses
            },
        },
        {
            name: "volley",
            required: ["range"],
            onEnter: (ctx) => {
                for (const s of ctx.members("range")) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const skels = ctx.members("range");
                if (skels.length === 0) return true;
                for (const s of skels) {
                    ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, OMEGA, cfg.maxNudgeSpeed));
                    const due = volleyPlan(s, ctx.target, ctx.tick, {
                        cooldownMult: cfg.cooldownMult,
                        predictWindow: cfg.predictWindow,
                    });
                    if (due) {
                        ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                        ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                    }
                }
                return ctx.squad.stepTick >= 20;
            },
            isBroken: (ctx) => ctx.members("range").length === 0,
            onExit: (ctx) => {
                for (const s of ctx.members("range")) dropBurst(s.uid);
            },
        },
        {
            name: "finisher",
            required: ["demo", "range"],
            onEnter: (ctx) => {
                const c = ctx.member("demo");
                if (!c) return;
                lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                primeFuse(ctx.ops, c.uid, FUSE);
                c.busy = true;
                c.busySinceTick = ctx.tick;
            },
            run: (ctx) => {
                const c = ctx.member("demo");
                const s = ctx.member("range");
                if (!c || !s) return true;
                if (ctx.tick - c.busySinceTick < 6) return false;
                const from = { x: s.pos.x, y: s.pos.y + 1.4, z: s.pos.z };
                const arrow = solveBallistics(from, c.pos);
                if (!arrow) return false;
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                // terrain finisher: trapdoor (hazard) under the feet; M4.5 (16):
                // house/tower ⇒ demolition — the burst lands ON the wall face.
                const hazard = ctx.terrain.lavaNear > 0 || ctx.terrain.ledgeNear > 0;
                const siegeFace = hazard ? null : faceAim(ctx.target.pos, ctx.terrain.structure);
                const aim = hazard ? { x: ctx.target.pos.x, y: ctx.target.pos.y - 1, z: ctx.target.pos.z } : (siegeFace ?? predictPos(ctx.target, remaining));
                const v = solveFling(c.pos, aim, remaining);
                if (!v) return false;
                ctx.ops.shootArrow(s.uid, from, arrow.v);
                ctx.ops.setMotion(c.uid, v);
                return true;
            },
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};

