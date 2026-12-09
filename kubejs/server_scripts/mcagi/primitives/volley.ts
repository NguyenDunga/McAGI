/**
 * primitives/volley.ts — L2 prediction + hit reaction (design/03, burst).
 * The aim math a burst is built from: velocity prediction, the friction-
 * decayed knockback shift, and the triple gate. Schedule assembly lives in
 * burst.ts. Pure.
 */
import type { PlayerState, Vec3 } from "../state/state.js";
import type { KnockbackCtx } from "./_types.js";
import { ARROW_KB } from "./arrow.js";

/** Player ground friction for the knockback shift sum (arena-fit class). */
const PLAYER_FRICTION = 0.6;

/** Horizontal direction of a velocity (zero vector if flat-still). */
export function horizDir(v: Vec3): Vec3 {
    const h = Math.hypot(v.x, v.z);
    return h < 1e-9 ? { x: 0, y: 0, z: 0 } : { x: v.x / h, y: 0, z: v.z / h };
}

/** Friction-decayed displacement sum of a velocity impulse over `ticks`. */
export function frictionShift(impulse: Vec3, ticks: number): Vec3 {
    let sum = 0;
    let f = 1;
    for (let i = 0; i < ticks; i++) {
        f *= PLAYER_FRICTION;
        sum += f;
    }
    return { x: impulse.x * sum, y: impulse.y * sum, z: impulse.z * sum };
}

/** Where beat 1's hit shoves the player by the time a later beat lands:
 * ARROW_KB × (1 − resist), friction-decayed over the flight (03 L2). */
export function knockbackShift(lowV: Vec3, kb: KnockbackCtx, ticks: number): Vec3 {
    const scale = 1 - Math.min(1, Math.max(0, kb.resist));
    const dir = horizDir(lowV);
    return frictionShift(
        { x: dir.x * ARROW_KB.x * scale, y: ARROW_KB.y * scale, z: dir.z * ARROW_KB.z * scale },
        ticks,
    );
}

/** Predicted position `ticks` ahead, optionally through a knockback impulse. */
export function predictPos(
    p: Pick<PlayerState, "pos" | "velocity">,
    ticks: number,
    kbImpulse?: Vec3,
): Vec3 {
    const shift = kbImpulse ? frictionShift(kbImpulse, ticks) : { x: 0, y: 0, z: 0 };
    return {
        x: p.pos.x + p.velocity.x * ticks + shift.x,
        y: p.pos.y + p.velocity.y * ticks + shift.y,
        z: p.pos.z + p.velocity.z * ticks + shift.z,
    };
}

/** Triple's aim: arrival point + player velocity × reaction window. */
export function postDodgePoint(target: PlayerState, reactionTicks: number): Vec3 {
    return predictPos(target, reactionTicks);
}

/** Triple gate (03): tracking confidence. M5 adaptation feeds trackedTicks;
 * M2 wires 0 ⇒ double, never fires blind. */
export function tripleConfidence(trackedTicks: number, predictWindow: number): boolean {
    return trackedTicks >= predictWindow;
}