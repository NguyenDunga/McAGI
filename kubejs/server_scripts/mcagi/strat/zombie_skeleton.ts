/**
 * strat/zombie_skeleton.ts — pair *Shield & Volley* (design/05).
 * Zombie body-blocks the lane between player and skeleton; skeleton fires
 * burst volleys over the zombie's shoulder (beat 2 aims through beat 1's
 * knockback — 03 L2); zombie peels to interpose when the player closes.
 * Broken if either dies (member missing).
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { laneBlockPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { funnelCenter } from "./siege.js";
import type { StratDef } from "./_types.js";

const ORBIT_OMEGA = 0.05;
const LANE_T = 0.35; // interpose near the player side (mobs/zombie.ts)
const PEEL_DIST = 2;

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const zombieSkeleton: StratDef = {
    key: "zombie_skeleton",
    required: ["shield", "range"],
    baseWeight: 18,
    flags: "zombie_skeleton",
    steps: [
        {
            // One looping beat (loop law: a step that never completes would
            // starve the volley behind a timeout): lane block + burst volley
            // + peel, every brain phase, until break.
            name: "shieldVolley",
            required: ["shield", "range"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const s = ctx.member("range");
                if (!z || !s) return true;
                // lane block; peel to interpose when the player closes in.
                // M4.5 (16): re-route THROUGH an open breach mouth when the
                // structure probe shows one (funnel law, 15 §2 rung 4).
                const closing = dist(ctx.target.pos, s.pos) < PEEL_DIST;
                const lane = laneBlockPoint(funnelCenter(ctx.target.pos, ctx.terrain.structure), s.pos, closing ? 0.5 : LANE_T);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return false; // loops until timeout → break → regroup → rescore
            },
            isBroken: (ctx) => ctx.member("shield") === null || ctx.member("range") === null,
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};