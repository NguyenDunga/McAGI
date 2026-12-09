/**
 * strat/creeper_creeper.ts — pair *Double Fuse* (design/05). Two primed
 * creepers press from staggered angles — the player who dodges one meets
 * the other. Anchor law (VERIFY #3): L1 lock before each prime. The cornered
 * hiss does the kill (no striker in this composition).
 */
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

const FUSE = 30;
const STAGGER = 4; // second fuse starts 4t later — double-bang, not simultaneous

export const creeperCreeper: StratDef = {
    key: "creeper_creeper",
    required: ["demo", "demo"],
    baseWeight: 20,
    flags: "creeper_creeper",
    steps: [
        {
            name: "doubleFuse",
            required: ["demo", "demo"],
            onEnter: (ctx) => {
                const cs = ctx.members("demo");
                cs.forEach((c, i) => {
                    lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                    primeFuse(ctx.ops, c.uid, FUSE + i * STAGGER);
                    c.busy = true;
                    c.busySinceTick = ctx.tick + i * STAGGER;
                });
            },
            run: () => false, // primed = frozen anchor; timeout/hiss decides
            isBroken: (ctx) => ctx.members("demo").length < 2,
        },
    ],
};