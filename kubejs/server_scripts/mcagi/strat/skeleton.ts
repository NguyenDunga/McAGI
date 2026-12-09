/**
 * strat/skeleton.ts — solo *Anchor* (strat/skeleton.md, design/05).
 * Keep-range orbit + burst volleys through the shared volley brain
 * (mobs/skeleton.ts). Broken on LOS loss (vanilla rule) or death.
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { dropBurst, rangeVel, volleyPlan } from "../mobs/skeleton.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const ORBIT_OMEGA = 0.05;

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const skeleton: StratDef = {
    key: "skeleton",
    required: ["range"],
    baseWeight: 14,
    flags: "skeleton",
    steps: [
        {
            name: "volleyOrbit",
            required: ["range"],
            onEnter: (ctx) => {
                const s = ctx.member("range");
                if (s) lockTarget(ctx.ops, s.uid, ctx.target.id);
            },
            run: (ctx) => {
                const s = ctx.member("range");
                if (!s) return true;
                // keep-range strafe (or backpedal under 7) — cosmetic cap.
                ctx.ops.setMotion(s.uid, rangeVel(s.pos, ctx.target.pos, ORBIT_OMEGA, cfg.maxNudgeSpeed));
                const due = volleyPlan(s, ctx.target, ctx.tick, {
                    cooldownMult: cfg.cooldownMult,
                    predictWindow: cfg.predictWindow,
                });
                if (due) {
                    // look ≥1t before impact sells the draw (choreography law)
                    ctx.ops.lookAt(s.uid, due.look.yaw, due.look.pitch);
                    ctx.ops.shootArrow(s.uid, due.from, due.shot.v);
                }
                return false; // loops until timeout → break → regroup → rescore
            },
            isBroken: (ctx) => {
                const s = ctx.member("range");
                if (!s) return true;
                if (!s.lastSeenTarget) {
                    dropBurst(s.uid); // LOS lost — drop the schedule (18 §2)
                    return true;
                }
                return false;
            },
            onExit: (ctx) => {
                const s = ctx.member("range");
                if (s) dropBurst(s.uid);
            },
        },
    ],
};