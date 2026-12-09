/**
 * strat/zombie.ts — solo *Pressure* (strat/zombie.md, design/05).
 * L1 lock → vanilla chase does the walking; the strat owns the arc, the
 * reach check, and the body-block variant when a ranged ally exists.
 * Steps call mob helpers + primitives only — never entity internals.
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { laneBlockPoint, lockOnPlayer, slideVel } from "../mobs/zombie.js";
import type { StratDef } from "./_types.js";

const REACH = 2.5;
const FAR = 24;
const FAR_TICKS = 40;
const PRESSURE_LOSE = 10;

/** "player > FAR for FAR_TICKS" needs memory across phases — squad-keyed,
 * cleared on step entry (never cross-squad, never cross-run). */
const farSince = new Map<number, number>();

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const zombie: StratDef = {
    key: "zombie",
    required: ["shield"],
    baseWeight: 12,
    flags: "zombie",
    steps: [
        {
            name: "approach",
            required: ["shield"],
            onEnter: (ctx) => {
                farSince.delete(ctx.squad.id);
                const z = ctx.member("shield");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
            },
            // reached ⇒ swing phase; timeout is the give-up path (loop law).
            run: (ctx) => {
                const z = ctx.member("shield");
                return !z || dist(z.pos, ctx.target.pos) <= REACH;
            },
            isBroken: (ctx) => {
                const z = ctx.member("shield");
                const d = z ? dist(z.pos, ctx.target.pos) : Infinity;
                if (d > FAR) {
                    const id = ctx.squad.id;
                    const since = farSince.get(id) ?? ctx.tick;
                    farSince.set(id, since);
                    return ctx.tick - since >= FAR_TICKS;
                }
                farSince.delete(ctx.squad.id);
                return false;
            },
        },
        {
            name: "pressure",
            required: ["shield"],
            // Body-block variant: slide into the player→ranged-ally shot line
            // when the squad has one; otherwise the vanilla swing does the
            // work under the L1 lock (no motion writes).
            run: (ctx) => {
                const z = ctx.member("shield");
                if (!z) return true;
                const ranged = ctx.members("range")[0];
                if (!ranged) return false;
                const lane = laneBlockPoint(ctx.target.pos, ranged.pos, 0.5);
                ctx.ops.setMotion(z.uid, slideVel(z.pos, lane, cfg.maxNudgeSpeed));
                return false;
            },
            isBroken: (ctx) => {
                const z = ctx.member("shield");
                return !z || dist(z.pos, ctx.target.pos) > PRESSURE_LOSE;
            },
        },
    ],
};