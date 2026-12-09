/**
 * strat/zombie_creeper.ts — pair *Launcher / Trapdoor* (design/05, M3 WP4).
 * Launch: creeper primes (30t) frozen; the zombie strikes it — motion-at-
 * impact flings it under the player (solveFling, remaining fuse). Trapdoor:
 * same strike aimed at the feet cell (vanilla griefing does the floor).
 * Anchor law (VERIFY #3): L1 lock BEFORE every prime — swell is AI-gated
 * on player proximity.
 */
import type { PlayerState, TerrainBonus, Vec3 } from "../state/state.js";
import { lockOnPlayer } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse, remainingFuse, strikeDelay } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import type { StratDef } from "./_types.js";

const FUSE = 30;
const FLIGHT_ESTIMATE = 10;
/** Strike once this many ticks after prime (strikeDelay ladder, 18 §2). */
const STRIKE_AT = strikeDelay(FUSE, FLIGHT_ESTIMATE) ?? 0;
const LEAD = 10;

/** Sub-variant by cached terrain (05): hazard nearby ⇒ trapdoor. */
export function chooseVariant(t: TerrainBonus): "trapdoor" | "launch" {
    return t.lavaNear > 0 || t.ledgeNear > 0 ? "trapdoor" : "launch";
}

/** Strike aim: launch ⇒ predicted body position; trapdoor ⇒ feet cell. */
export function strikeAim(variant: "trapdoor" | "launch", target: PlayerState): Vec3 {
    return variant === "trapdoor"
        ? { x: target.pos.x, y: target.pos.y - 1, z: target.pos.z }
        : predictPos(target, LEAD);
}

export const zombieCreeper: StratDef = {
    key: "zombie_creeper",
    required: ["shield", "demo"],
    baseWeight: 20,
    flags: "zombie_creeper",
    steps: [
        {
            name: "prime",
            required: ["demo"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const c = ctx.member("demo");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id); // anchor first
                if (!c) return;
                lockTarget(ctx.ops, c.uid, ctx.target.id);
                primeFuse(ctx.ops, c.uid, FUSE);
                c.busy = true; // busy in flight (03 L4); fuse clock starts here
                c.busySinceTick = ctx.tick;
            },
            run: () => true, // primed on entry — advance to the strike window
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("shield") === null,
        },
        {
            name: "strike",
            required: ["shield"],
            onEnter: (ctx) => {
                // squad pressure holds the player beside the fuse while it burns
                const z = ctx.member("shield");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id);
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const c = ctx.member("demo");
                if (!z || !c) return true;
                if (ctx.tick - c.busySinceTick < STRIKE_AT) return false;
                const remaining = remainingFuse(c.busySinceTick, FUSE, ctx.tick);
                const aim = strikeAim(chooseVariant(ctx.terrain), ctx.target);
                const v = solveFling(c.pos, aim, remaining);
                if (!v) return false; // never fire blind — retry as the fuse burns
                ctx.ops.setMotion(c.uid, v);
                return true; // struck — detonation follows; member loss breaks
            },
            isBroken: (ctx) => ctx.member("demo") === null || ctx.member("shield") === null,
        },
    ],
};