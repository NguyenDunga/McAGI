/**
 * primitives/motion.ts — L4: velocity plans + fling solver (design/03).
 * Pure; clamping laws are the caller's responsibility to enforce via
 * config.maxNudgeSpeed. Creeper exemption: L4 never walks a creeper —
 * only solveFling (a striker's motion-at-impact) may move one.
 */
import type { Vec3 } from "../state/state.js";
import type { ArrowConsts } from "./_types.js";
import { ARROW_CONSTS, len, solveAtTime } from "./arrow.js";

/** Howitzer shove cap for fling solves (03: clamp, not glitch). */
export const FLING_MAX_SPEED = 1.2;

/** Scale a velocity to `max` when over; direction preserved. */
export function clampNudge(v: Vec3, max: number): Vec3 {
    const s = len(v);
    if (s <= max || s < 1e-12) return { ...v };
    const k = max / s;
    return { x: v.x * k, y: v.y * k, z: v.z * k };
}

/** Tangential orbit velocity: v = ω × (p − c) ⇒ (ω·dz, 0, −ω·dx). */
export function strafeOrbitVel(pos: Vec3, center: Vec3, omega: number): Vec3 {
    return { x: omega * (pos.z - center.z), y: 0, z: -omega * (pos.x - center.x) };
}

/** Unit vector away from `center`, × speed — the backpedal impulse. */
export function backpedalVel(pos: Vec3, center: Vec3, speed: number): Vec3 {
    const dx = pos.x - center.x;
    const dz = pos.z - center.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-9) return { x: 0, y: 0, z: 0 };
    return { x: (dx / d) * speed, y: 0, z: (dz / d) * speed };
}

/** On-demand jump impulse (parkour). Default ≈ 1-block vault. */
export function jumpVel(power = 0.42): Vec3 {
    return { x: 0, y: power, z: 0 };
}

/**
 * Fling solver (launcher-side, 03 L4): velocity that carries a struck
 * creeper from `from` to `to` within `fuseTicks` under the flight model.
 * Solved exactly (affine model), then clamped: |v| > FLING_MAX_SPEED ⇒
 * null — unreachable targets report failure, never clamp-and-fire-blind.
 */
export function solveFling(from: Vec3, to: Vec3, fuseTicks: number, c: ArrowConsts = ARROW_CONSTS): Vec3 | null {
    const f = Math.max(1, Math.round(fuseTicks));
    const shot = solveAtTime(from, to, f, c);
    if (shot.miss > 0.5 || len(shot.v) > FLING_MAX_SPEED) return null;
    return shot.v;
}