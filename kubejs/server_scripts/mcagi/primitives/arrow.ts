/**
 * primitives/arrow.ts — L2: ballistic solver (design/03). Pure math; the
 * only path to the world is EntityOps.shootArrow (main.ts boundary).
 * Constants are provisional 1.21 values, regression-locked by
 * primitives.test.ts — the VERIFY #4 fit swaps numbers, never solver code.
 */
import type { Vec3 } from "../state/state.js";
import type { ArrowConsts, Shot } from "./_types.js";

/** Flight model (locked): per tick `v.y -= g; v *= drag; p += v`. */
export const ARROW_CONSTS: ArrowConsts = { gravity: 0.06, drag: 0.99 };

/** Provisional vanilla arrow-hit knockback on a player (arena fit re-locks). */
export const ARROW_KB: Vec3 = { x: 0.4, y: 0.3, z: 0 };

/** Vanilla 10t post-damage invulnerability + 1t landing margin. Arrivals
 * closer than this deal zero damage — beats are spaced by it, never wasted. */
export const PLAYER_IFRAME_GAP = 11;

/** Max arrow launch speed (≈ charged bow). Makes "flattenest" meaningful:
 * below this speed floor every distance would solve at T_MIN. */
export const ARROW_MAX_SPEED = 3.0;

/** Miss tolerance (blocks) — VERIFY #4 fit criterion. */
export const TOL = 1.0;

const T_MIN = 4;
const T_MAX = 80;

export function len(v: Vec3): number {
    return Math.hypot(v.x, v.y, v.z);
}

/** Σ_{k=1..T} drag^k — displacement per unit initial velocity (affine term). */
export function dragSum(drag: number, ticks: number): number {
    if (drag === 1) return ticks;
    return (drag * (1 - Math.pow(drag, ticks))) / (1 - drag);
}

/** Per-tick positions of a flight (tests + apex sampling). */
export function simulatePath(from: Vec3, v0: Vec3, c: ArrowConsts, ticks: number): Vec3[] {
    const v = { ...v0 };
    const p = { ...from };
    const pts: Vec3[] = [];
    for (let i = 0; i < ticks; i++) {
        v.y -= c.gravity;
        v.x *= c.drag;
        v.y *= c.drag;
        v.z *= c.drag;
        p.x += v.x;
        p.y += v.y;
        p.z += v.z;
        pts.push({ ...p });
    }
    return pts;
}

export function simulate(from: Vec3, v0: Vec3, c: ArrowConsts, ticks: number): Vec3 {
    const pts = simulatePath(from, v0, c, ticks);
    return pts.length > 0 ? (pts[pts.length - 1] as Vec3) : { ...from };
}

/** Highest y reached during a flight. */
export function apexOf(from: Vec3, v0: Vec3, c: ArrowConsts, ticks: number): number {
    let apex = from.y;
    for (const p of simulatePath(from, v0, c, ticks)) apex = Math.max(apex, p.y);
    return apex;
}

/**
 * Solve for flight time T exactly. The model is affine in v0
 * (p_T = v0·S(T) + gravityOffset), so closed form + one (1 − drag)/... -gain
 * correction pass converges to machine precision.
 */
export function solveAtTime(from: Vec3, to: Vec3, ticks: number, c: ArrowConsts): Shot {
    const t = Math.max(1, Math.round(ticks));
    const s = dragSum(c.drag, t);
    let v: Vec3 = { x: (to.x - from.x) / t, y: (to.y - from.y) / t + 0.5 * c.gravity * t, z: (to.z - from.z) / t };
    let miss = Infinity;
    for (let pass = 0; pass < 3; pass++) {
        const end = simulate(from, v, c, t);
        const err: Vec3 = { x: to.x - end.x, y: to.y - end.y, z: to.z - end.z };
        miss = len(err);
        if (miss < 1e-6) break;
        const g = (1 - c.drag) / (c.drag * (1 - Math.pow(c.drag, t)));
        v = { x: v.x + err.x * g, y: v.y + err.y * g, z: v.z + err.z * g };
    }
    return { v, ticks: t, miss };
}

/**
 * Flattenest reachable shot: smallest flight time whose solution stays
 * within ARROW_MAX_SPEED and tolerance. Degenerate from≈to ⇒ zero shot.
 * Unreachable ⇒ null (caller degrades; never fires blind).
 */
export function solveBallistics(from: Vec3, to: Vec3, c: ArrowConsts = ARROW_CONSTS): Shot | null {
    if (len({ x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }) < 0.1)
        return { v: { x: 0, y: 0, z: 0 }, ticks: 1, miss: 0 };
    for (let t = T_MIN; t <= T_MAX; t++) {
        const shot = solveAtTime(from, to, t, c);
        if (shot.miss <= TOL && len(shot.v) <= ARROW_MAX_SPEED) return shot;
    }
    return null;
}