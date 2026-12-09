/**
 * movement/climb.ts — wall climbing, spiders only (09). The catalog assists
 * placement; physics stays vanilla: validation first, then the L1 re-lock —
 * the vanilla spider climb does the actual movement, untouched.
 * Freeze law: never issues intent while the spider is gaze-frozen.
 */
import type { Vec3 } from "../state/state.js";
import type { MoveProbe } from "./_types.js";

/** Max distance a perch/face candidate may sit (09: within 8 blocks). */
export const CLIMB_MAX_DIST = 8;

/** Cells checked for headroom above a valid face. */
const HEADROOM = 2;

function validFace(face: Vec3, probe: MoveProbe): boolean {
    const x = Math.floor(face.x);
    const y = Math.floor(face.y);
    const z = Math.floor(face.z);
    const wall = probe.blockAt(x, y, z);
    if (wall === null || !wall.solid) return false; // no wall face here
    for (let dy = 1; dy <= HEADROOM; dy++) {
        const up = probe.blockAt(x, y + dy, z);
        if (up === null) return false; // fail-open: unknown ⇒ reject
        if (up.solid || up.hazard === "water") return false; // headroom/fluid
    }
    return true;
}

/**
 * Validate perch/face candidates and return the closest valid one, or null.
 * `watched` (gaze-freeze predicate) short-circuits everything: the vanilla
 * freeze is a rhythm the strats exploit, never a conflict they fight.
 */
export function wallClimbTarget(
    candidates: Vec3[],
    probe: MoveProbe,
    from: Vec3,
    watched: boolean,
    maxDist = CLIMB_MAX_DIST,
): Vec3 | null {
    if (watched) return null;
    let best: Vec3 | null = null;
    let bestD = Infinity;
    for (const c of candidates) {
        const d = Math.hypot(c.x - from.x, c.y - from.y, c.z - from.z);
        if (d > maxDist || d >= bestD) continue;
        if (!validFace(c, probe)) continue;
        best = c;
        bestD = d;
    }
    return best;
}