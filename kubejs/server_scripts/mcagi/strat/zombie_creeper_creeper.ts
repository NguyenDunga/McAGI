/**
 * strat/zombie_creeper_creeper.ts — siege *Sapper Pair* (design/16,
 * M4.5). The breach-mouth funnel, armed. Creeper A primes (40t) frozen;
 * the zombie is the launcher — strike + motion-at-impact hurls it into a
 * breachable wall face (directed breach, not a ground burst). Creeper B
 * primes frozen beyond the expected mouth so wall-blast and fuse overlap
 * on one lane. Funnel step (15 §2 timing law): once the strike lands and
 * the debris settles, the zombie charges *through* the mouth. Devalued on
 * open field by scoring (no wall to breach — 15 §5). Anchor law (#3).
 */
import { current as cfg } from "../config/config.js";
import { lockOnPlayer, slideVel } from "../mobs/zombie.js";
import { lockTarget } from "../primitives/aggro.js";
import { prime as primeFuse, remainingFuse, strikeDelay } from "../primitives/fuse.js";
import { solveFling } from "../primitives/motion.js";
import { predictPos } from "../primitives/volley.js";
import { faceAim, funnelCenter } from "./siege.js";
import type { StratDef } from "./_types.js";

const FUSE_A = 40;
const FUSE_B = 60; // B's fuse overlaps the wall-blast lane
const FLIGHT_ESTIMATE = 10;
const STRIKE_AT = strikeDelay(FUSE_A, FLIGHT_ESTIMATE) ?? 0;
const SETTLE = 12; // debris settle before the charge (ticks, not vibes — 15 §2)

export const zombieCreeperCreeper: StratDef = {
    key: "zombie_creeper_creeper",
    required: ["shield", "demo", "demo"],
    baseWeight: 22,
    flags: "zombie_creeper_creeper",
    steps: [
        {
            name: "sapper",
            required: ["shield", "demo"],
            onEnter: (ctx) => {
                const z = ctx.member("shield");
                const cs = ctx.members("demo");
                if (z) lockOnPlayer(ctx.ops, z, ctx.target.id); // anchor first
                cs.forEach((c, i) => {
                    lockTarget(ctx.ops, c.uid, ctx.target.id);
                    primeFuse(ctx.ops, c.uid, i === 0 ? FUSE_A : FUSE_B);
                    c.busy = true;
                    c.busySinceTick = ctx.tick;
                });
            },
            run: (ctx) => {
                const z = ctx.member("shield");
                const cs = ctx.members("demo");
                if (!z || cs.length < 2) return true;
                const a = cs[0] as (typeof cs)[number];
                const elapsed = ctx.tick - a.busySinceTick;
                if (elapsed < STRIKE_AT) {
                    lockOnPlayer(ctx.ops, z, ctx.target.id); // pressure holds the fuse
                    return false;
                }
                const remaining = remainingFuse(a.busySinceTick, FUSE_A, ctx.tick);
                // directed breach: face cell when the probe read one, body otherwise
                const aim = faceAim(ctx.target.pos, ctx.terrain.structure) ?? predictPos(ctx.target, 10);
                const v = solveFling(a.pos, aim, remaining);
                if (!v) return false; // never fire blind — retry as the fuse burns
                ctx.ops.setMotion(a.uid, v);
                // funnel (15 §2): charge through the mouth once the settle window opens
                ctx.ops.setMotion(z.uid, slideVel(z.pos, funnelCenter(ctx.target.pos, ctx.terrain.structure), cfg.maxNudgeSpeed));
                return elapsed >= STRIKE_AT + SETTLE;
            },
            // zombie dies pre-strike, or both creepers die pre-impact (16)
            isBroken: (ctx) => ctx.member("shield") === null || ctx.members("demo").length < 2,
        },
    ],
};