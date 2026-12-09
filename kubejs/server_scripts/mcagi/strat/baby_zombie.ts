/**
 * strat/baby_zombie.ts — solo *Raid* (design/05). The baby is fast with a
 * small hitbox: harass darts in, screen the player's aim, route through
 * 1-block gaps adults can't (gapFits is the routing law, movement side).
 * Broken if the player outsprints it (>32 for 20t — fast mob gives up;
 * squad-keyed farSince memory, zombie.ts precedent).
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { dartVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef } from "./_types.js";

const GIVE_UP_DIST = 32;
const GIVE_UP_TICKS = 20;

/** Deterministic jitter source — tick-hashed, never Math.random (03 law). */
function tickRng(tick: number): () => number {
    return () => {
        const s = Math.sin(tick * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    };
}

const farSince = new Map<number, number>();

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const babyZombie: StratDef = {
    key: "baby_zombie",
    required: ["flank"],
    baseWeight: 13,
    flags: "baby_zombie",
    steps: [
        {
            name: "raid",
            required: ["flank"],
            onEnter: (ctx) => {
                farSince.delete(ctx.squad.id);
                const b = ctx.member("flank");
                if (b) lockTarget(ctx.ops, b.uid, ctx.target.id);
            },
            run: (ctx) => {
                const b = ctx.member("flank");
                if (!b) return true;
                if (dist(b.pos, ctx.target.pos) <= GIVE_UP_DIST) {
                    // burst-tier darts: the core write applies the 2× cap
                    ctx.ops.setMotion(b.uid, dartVel(b.pos, ctx.target.pos, cfg.maxNudgeSpeed * 2, tickRng(ctx.tick)));
                }
                return false; // loops until timeout or give-up (loop law)
            },
            isBroken: (ctx) => {
                const b = ctx.member("flank");
                if (!b) return true;
                if (dist(b.pos, ctx.target.pos) > GIVE_UP_DIST) {
                    const id = ctx.squad.id;
                    const since = farSince.get(id) ?? ctx.tick;
                    farSince.set(id, since);
                    return ctx.tick - since >= GIVE_UP_TICKS;
                }
                farSince.delete(ctx.squad.id);
                return false;
            },
        },
    ],
};