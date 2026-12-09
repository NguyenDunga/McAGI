/**
 * strat/baby_zombie_zombie.ts — pair *Pup Pack* (design/05). The adult
 * anvil-pressures the front (body-block lane slide); the baby weaves
 * through the same cell on jitter-orbit darts — ghosting makes the overlap
 * legal, the sightline does the work.
 */
import { current as cfg } from "../config/config.js";
import type { MobState } from "../state/state.js";
import { decoyPoint, dartVel, laneBlockPoint, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import type { StratDef, StepCtx } from "./_types.js";

function tickRng(tick: number): () => number {
    return () => {
        const s = Math.sin(tick * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    };
}

function split(ctx: StepCtx): { baby: MobState | null; adult: MobState | null } {
    const zombies = ctx.members("shield").concat(ctx.members("flank"));
    return {
        baby: zombies.find((m) => m.type === "zombie" && m.variant === "baby") ?? null,
        adult: zombies.find((m) => m.type === "zombie" && m.variant !== "baby") ?? null,
    };
}

export const babyZombieZombie: StratDef = {
    key: "baby_zombie_zombie",
    required: ["flank", "shield"],
    baseWeight: 20,
    flags: "baby_zombie_zombie",
    steps: [
        {
            name: "pupPack",
            required: ["flank", "shield"],
            onEnter: (ctx) => {
                const { baby, adult } = split(ctx);
                if (baby) lockTarget(ctx.ops, baby.uid, ctx.target.id);
                if (adult) lockTarget(ctx.ops, adult.uid, ctx.target.id);
            },
            run: (ctx) => {
                const { baby, adult } = split(ctx);
                if (!baby || !adult) return true;
                const lane = laneBlockPoint(ctx.target.pos, adult.pos, 0.35);
                ctx.ops.setMotion(adult.uid, slideVel(adult.pos, lane, cfg.maxNudgeSpeed));
                const anchor = decoyPoint(ctx.target.pos, ctx.tick);
                ctx.ops.setMotion(baby.uid, dartVel(baby.pos, anchor, cfg.maxNudgeSpeed * 2, tickRng(ctx.tick)));
                return false; // loops until timeout (loop law)
            },
            isBroken: (ctx) => {
                const { baby, adult } = split(ctx);
                return baby === null || adult === null;
            },
        },
    ],
};