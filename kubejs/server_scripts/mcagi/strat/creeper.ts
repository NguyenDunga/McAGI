/**
 * strat/creeper.ts — solo *Lurker* (strat/creeper.md, design/05, M3 WP4).
 * L1 lock + approach; never primes — vanilla swell does the kill (the
 * boring-death fallback, allowed only where nothing better is executable).
 * Inert law: this strat never writes creeper motion, ever.
 */
import { current as cfg } from "../config/config.js";
import type { Vec3 } from "../state/state.js";
import { l1Due, lockTarget } from "../primitives/aggro.js";
import { faceAim } from "./siege.js";
import type { StratDef } from "./_types.js";

const CORNERED = 2.5; // vanilla hiss/detonate range (design/05)

/** "re-inject within reaction latency" needs memory across phases —
 * squad-keyed, cleared on step entry (zombie.ts farSince precedent). */
const lastL1 = new Map<number, number>();

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const creeper: StratDef = {
    key: "creeper",
    required: ["demo"],
    baseWeight: 13,
    flags: "creeper",
    steps: [
        {
            name: "stalk",
            required: ["demo"],
            onEnter: (ctx) => {
                lastL1.delete(ctx.squad.id);
                const c = ctx.member("demo");
                if (c) {
                    lockTarget(ctx.ops, c.uid, ctx.target.id);
                    lastL1.set(ctx.squad.id, ctx.tick);
                }
            },
            // cornered ⇒ advance to the wait step; timeout is the give-up path
            run: (ctx) => {
                const c = ctx.member("demo");
                if (!c) return true;
                const last = lastL1.get(ctx.squad.id) ?? -1e9;
                if (l1Due(last, ctx.tick, cfg.reactionTicks)) {
                    lockTarget(ctx.ops, c.uid, ctx.target.id); // vanilla re-target loses to the next pass
                    lastL1.set(ctx.squad.id, ctx.tick);
                }
                if (dist(c.pos, ctx.target.pos) <= CORNERED) return true;
                // M4.5 (16): on a house/tower, face-adjacent counts as cornered —
                // a solo creeper prefers the breach prime over the body prime.
                const s = ctx.terrain.structure;
                if (s !== null && (s.kind === "house" || s.kind === "tower")) {
                    const face = faceAim(ctx.target.pos, s);
                    if (face !== null && dist(c.pos, face) <= CORNERED + 1) return true;
                }
                return false; // timeout is the give-up path
            },
            isBroken: () => false,
        },
        {
            name: "hold",
            required: ["demo"],
            // never completes — vanilla hiss/detonate ends it (member loss
            // breaks first); timeout is the loop-law escape.
            timeoutMult: 2,
            run: () => false,
            isBroken: (ctx) => ctx.member("demo") === null,
        },
    ],
};