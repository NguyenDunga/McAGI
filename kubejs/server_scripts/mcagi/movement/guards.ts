/**
 * movement/guards.ts — terrain suicide probes (09). Design law: guards
 * prevent *dumb* deaths (terrain), never *spectacle* deaths (combat) —
 * damage is never guarded; this file reads terrain probes and nothing else.
 * VANILLA/STEERED only; MANUAL skips guards entirely (choreography owns
 * its own risk — blast-boost zombies stand in the blast on purpose).
 */
import type { Vec3 } from "../state/state.js";
import type { Hazard, MoveProbe, PathPolicy } from "./_types.js";

export type GuardAction = "none" | "steer" | "stop" | "vault";

/** Hazards that mean "never walk in" (lava/fire/cactus + water routing). */
const AVOID: ReadonlySet<Hazard> = new Set<Hazard>(["lava", "fire", "cactus", "water"]);

/** How far the ground drops below an air cell (0 = solid/unknown/void). */
function dropDepthAt(probe: MoveProbe, x: number, y: number, z: number): number {
    for (let dy = 1; dy <= 6; dy++) {
        const s = probe.blockAt(x, y - dy, z);
        if (s === null) return 0; // fail-open: unknown ⇒ no action
        if (s.solid) return dy;
    }
    return 0;
}

/** What lies `d` blocks along the heading: hazard, or the deepest drop. */
function scanAhead(probe: MoveProbe, pos: Vec3, heading: Vec3, depth: number): { hazard: Hazard | null; drop: number } {
    const h = Math.hypot(heading.x, heading.z);
    if (h < 1e-9) return { hazard: null, drop: 0 };
    const ux = heading.x / h;
    const uz = heading.z / h;
    let hazard: Hazard | null = null;
    let drop = 0;
    for (let d = 1; d <= depth; d++) {
        const x = Math.floor(pos.x + ux * d);
        const y = Math.floor(pos.y);
        const z = Math.floor(pos.z + uz * d);
        const s = probe.blockAt(x, y, z);
        if (s === null) continue; // fail-open: unknown ⇒ no action
        if (AVOID.has(s.hazard)) return { hazard: s.hazard, drop: 0 };
        if (!s.solid) drop = Math.max(drop, dropDepthAt(probe, x, y, z));
    }
    return { hazard, drop };
}

/**
 * Guard decision for one brain phase. `herding` = the committed strat
 * carries a hazard-steer flag (lavaNear/ledgeNear) — the terrain kill IS
 * the play, the guard yields (09 exemption).
 */
export function guardAction(
    probe: MoveProbe,
    pos: Vec3,
    heading: Vec3,
    opts: { policy: PathPolicy; herding: boolean },
): GuardAction {
    if (opts.policy === "manual" || opts.herding) return "none";
    const { hazard, drop } = scanAhead(probe, pos, heading, 2);
    if (hazard !== null) return "steer";
    if (drop > 3) return "vault"; // jump-across if vaultable, else stop at lip
    return "none";
}