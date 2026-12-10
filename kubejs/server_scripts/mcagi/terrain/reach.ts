/**
 * terrain/reach.ts — ReachClass solver (design/15 §3, M4.5 WP2).
 * The squad answers: can anyone physically reach the player's stand point,
 * and by what? Pure over the cached StructureProbe + column reads + kit
 * gates — never probes on its own, never mid-step. The class list is CLOSED
 * (type-level no-cheat law): walk < parkour < squeeze < climb < boost <
 * bridge < plunge < sealed, cheapest effort first. Athletic means the mobs'
 * EXISTING movement (09) — never teleport, flight, or NoAI.
 */
import type { ReachClass, ReachEstimate, StructureProbe, Vec3 } from "../state/state.js";
import type { ReachKit } from "./_types.js";

/** The closed ladder — effort order IS the registry law (index = effort). */
export const CLASS_ORDER: readonly ReachClass[] = [
    "walk",
    "parkour",
    "squeeze",
    "climb",
    "boost",
    "bridge",
    "plunge",
    "sealed",
];

/** Tick-cost model (15 §3): cells × per + fixed. bridge = the athletic-
 * expensive answer (cells × 4t build + travel), so it only outranks
 * "nobody reaches physically". */
const COST: Record<ReachClass, { per: number; fixed: number }> = {
    walk: { per: 2, fixed: 4 },
    parkour: { per: 4, fixed: 6 },
    squeeze: { per: 4, fixed: 8 },
    climb: { per: 6, fixed: 8 },
    boost: { per: 6, fixed: 12 },
    bridge: { per: 6, fixed: 12 },
    plunge: { per: 0, fixed: 0 }, // fire — no body travel
    sealed: { per: 0, fixed: 0 },
};

function est(cls: ReachClass, dist: number): ReachEstimate {
    const c = COST[cls];
    return { cls, tickCost: Math.round(dist * c.per) + c.fixed };
}

/** Buried targets are never bridged or dug (15 §3) — mobs never mine. */
function buried(target: Vec3, origin: Vec3 | undefined): boolean {
    return origin !== undefined && origin.y - target.y >= 3;
}

/**
 * Classify reachability. `structure === null` ⇒ no claim (null — scoring
 * and strats fail open). Geometry is heuristic-by-design: the probe reads
 * are approximations of 09's kits, locked by reach.test.ts profiles.
 */
export function classifyReach(
    s: StructureProbe | null,
    origin: Vec3 | undefined,
    target: Vec3,
    kit: ReachKit | undefined,
): ReachEstimate | null {
    if (s === null) return null;
    const dist = origin === undefined ? 8 : Math.hypot(origin.x - target.x, origin.y - target.y, origin.z - target.z);
    const athletic = kit?.athletic === true;
    const enderman = kit?.hasEnderman === true;
    const boosters = kit?.boosters === true;
    // walk: open ground — vanilla pathing reaches (doors included)
    if (s.wallFaces === 0 && !s.roofAbove && s.doorCells.length === 0) return est("walk", dist);
    // parkour: low thin obstacles — vault/stairHop/scramble/drop chains
    if (s.wallFaces >= 1 && !s.thickWalls && !s.roofAbove) return est("parkour", dist);
    // squeeze: 1-wide/1-high gaps (door cells) — baby/spider kit only
    if (athletic && s.doorCells.length > 0) return est("squeeze", dist);
    // climb: wall faces within the spider/baby climb kit
    if (athletic && s.wallFaces >= 2 && !s.roofAbove) return est("climb", dist);
    // boost: blast-boost or step-pyramid up to height, or over a low ring
    if (boosters && (s.wallFaces >= 3 || (origin !== undefined && target.y - origin.y >= 2))) return est("boost", dist);
    // bridge: enderman-built path — composition + material gates (15 §3);
    // buried targets fall through to plunge/sealed, never bridged
    if (enderman && kit?.hasMaterial === true && !buried(target, origin)) return est("bridge", dist);
    // plunge: a fire solution exists — roof gap, thin walls, soft faces, or doors
    if (!s.roofAbove || !s.thickWalls || s.breachable || s.doorCells.length > 0) return est("plunge", dist);
    return est("sealed", dist);
}