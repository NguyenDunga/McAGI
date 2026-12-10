/**
 * strat/creeper_creeper_creeper.ts — triple *Fuse Triangle* (design/16,
 * M4.5). Zero launchers — pure inert law. Three creepers prime at
 * staggered fuses (35/45/55t) around the player: a triangle of hissing
 * fuses with no safe bearing. Each detonation doubles as demolition (15
 * §2), so later fuses gain clearer plunge lines — the ring eats its own
 * cover. Anchor law (VERIFY #3): L1 lock BEFORE every prime. This strat
 * never writes creeper motion, ever.
 */
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse } from "../primitives/fuse.js";
import type { StratDef } from "./_types.js";

/** Staggered fuses — the player commits away from the short one; the long
 * detonates behind (16). */
const FUSES: readonly number[] = [35, 45, 55];

export const creeperCreeperCreeper: StratDef = {
    key: "creeper_creeper_creeper",
    required: ["demo", "demo", "demo"],
    baseWeight: 22,
    flags: "creeper_creeper_creeper",
    steps: [
        {
            name: "fuseTriangle",
            required: ["demo"],
            onEnter: (ctx) => {
                const cs = ctx.members("demo");
                cs.forEach((c, i) => {
                    lockTarget(ctx.ops, c.uid, ctx.target.id); // anchor before swell (#3)
                    primeFuse(ctx.ops, c.uid, FUSES[i] ?? 55);
                    c.busy = true;
                    c.busySinceTick = ctx.tick;
                });
            },
            run: () => false, // primed = frozen anchors; the hiss triangle decides
            isBroken: (ctx) => ctx.members("demo").length < 3, // any dies pre-prime ⇒ break
        },
    ],
};