/**
 * strat/dummy.ts — the M1 commit-loop exercise strat (plans/M1/strat.plan.md).
 * Exists ONLY to drive advance / isBroken / timeout paths through the loop.
 * No entity mutation — steps read ctx counters and target position only.
 */
import type { StratDef } from "./_types.js";

export const dummy: StratDef = {
    key: "dummy",
    required: ["shield"],
    baseWeight: 10,
    flags: "dummy",
    steps: [
        {
            name: "approach",
            required: ["shield"],
            // advance: 40 ticks of brain-phase time
            run: (ctx) => ctx.squad.stepTick >= 40,
            // break: target fled far away
            isBroken: (ctx) => {
                const t = ctx.target;
                return Math.hypot(t.pos.x, t.pos.y, t.pos.z) > 64;
            },
        },
        {
            name: "hold",
            required: ["shield"],
            timeoutMult: 2, // never completes — timeout path: 60 × mult × 2
            run: () => false,
            isBroken: () => false,
        },
    ],
};
