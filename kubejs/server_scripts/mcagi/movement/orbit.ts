/**
 * movement/orbit.ts — orbital & positional geometry (09). All MANUAL-policy
 * work: the set-play precision. Ghosting law: ally hitboxes are nonexistent
 * in this math — overlapping slots are legal and expected.
 */
import type { Vec3 } from "../state/state.js";
import { backpedalVel, clampNudge, strafeOrbitVel } from "../primitives/motion.js";
import type { StepMap } from "./_types.js";

/** Radial damping gain — pulls radius error to zero without overshoot. */
const RADIAL_K = 0.5;

function horiz(a: Vec3, b: Vec3): { dx: number; dz: number; d: number } {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return { dx, dz, d: Math.hypot(dx, dz) };
}

/** Tangential velocity v = ω × (p − c) with the radius error damped. */
export function orbitVel(pos: Vec3, center: Vec3, radius: number, omega: number, maxSpeed: number): Vec3 {
    const tan = strafeOrbitVel(pos, center, omega);
    const { dx, dz, d } = horiz(pos, center);
    if (d < 1e-9) return clampNudge(tan, maxSpeed);
    const err = (d - radius) * RADIAL_K;
    return clampNudge({ x: tan.x - (dx / d) * err, y: 0, z: tan.z - (dz / d) * err }, maxSpeed);
}

/** Orbit → arrival: inside `tol` the tangential decays to zero (slot hold). */
export function holdSlotVel(pos: Vec3, point: Vec3, tol: number, maxSpeed: number): Vec3 {
    const { dx, dz, d } = horiz(pos, point);
    if (d <= tol || d < 1e-9) return { x: 0, y: 0, z: 0 };
    const s = Math.min(maxSpeed, d) / d;
    return { x: -dx * s, y: 0, z: -dz * s }; // toward the point (pos − point)
}

/** Band controller: backpedal below `min`, close above `max`, orbit inside. */
export function keepRangeVel(
    pos: Vec3,
    target: Vec3,
    min: number,
    max: number,
    omega: number,
    maxSpeed: number,
): Vec3 {
    const { d } = horiz(pos, target);
    if (d < min) return backpedalVel(pos, target, maxSpeed);
    const radius = Math.min(max, Math.max(min, d));
    return orbitVel(pos, target, radius, omega, maxSpeed);
}

/** Nearest step ≤1 block up via the cached StepMap (stair-hop, not wall).
 * Returns the landing point, or null when no step is in reach. */
export function takeHeight(pos: Vec3, map: StepMap): Vec3 | null {
    let best: Vec3 | null = null;
    for (const [dx, dz] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
    ] as const) {
        const y = map.stepAt(Math.round(pos.x) + dx, Math.round(pos.z) + dz);
        if (y === null) continue;
        if (y > pos.y + 1 || y <= pos.y) continue; // ≤1 up, strictly above
        if (!best || y > best.y) best = { x: Math.round(pos.x) + dx, y, z: Math.round(pos.z) + dz };
    }
    return best;
}

/** Peek geometry (10 duel): strafe out from behind the anchor cover. */
export function peekPoint(anchor: Vec3, coverDir: Vec3, outDist: number): Vec3 {
    const h = Math.hypot(coverDir.x, coverDir.z);
    if (h < 1e-9) return { ...anchor };
    // perpendicular to the cover direction — out from behind, not through
    return { x: anchor.x + (-coverDir.z / h) * outDist, y: anchor.y, z: anchor.z + (coverDir.x / h) * outDist };
}