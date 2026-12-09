/**
 * mobs/zombie.ts — shield behavior (mobs/zombie.md, design/06).
 * Pure geometry helpers; strats execute the plans via ctx.ops.
 * Baby raider profile: M4 (never spawn or convert — R2/R3).
 */
import type { MobState, Vec3 } from "../state/state.js";
import type { EntityOps } from "../primitives/_types.js";
import { lookAngles } from "../primitives/rotation.js";
import type { MobBehavior } from "./_types.js";

/** Point on the player→ally segment (the shot line to body-block).
 * t < 0.5 biases toward the player (zombie_skeleton uses 0.35). */
export function laneBlockPoint(playerPos: Vec3, allyPos: Vec3, t = 0.5): Vec3 {
    return {
        x: playerPos.x + (allyPos.x - playerPos.x) * t,
        y: playerPos.y + (allyPos.y - playerPos.y) * t,
        z: playerPos.z + (allyPos.z - playerPos.z) * t,
    };
}

/** L4 nudge plan: slide toward `point` at min(maxSpeed, dist). */
export function slideVel(from: Vec3, point: Vec3, maxSpeed: number): Vec3 {
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    const dz = point.z - from.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-9) return { x: 0, y: 0, z: 0 };
    const s = Math.min(maxSpeed, d) / d;
    return { x: dx * s, y: dy * s, z: dz * s };
}

/** Facing guarantee: L1 does the damage, this only sells the aim. */
export function facingAngles(from: Vec3, playerPos: Vec3): { yaw: number; pitch: number } {
    return lookAngles(from, playerPos);
}

/** L1 lock through the ops seam (the whole of onLock in M2). */
export function lockOnPlayer(ops: EntityOps, zombie: MobState, targetPlayerId: string): void {
    ops.setTarget(zombie.uid, targetPlayerId);
}

export const zombieBehavior: MobBehavior = {
    type: "zombie",
    roles: ["shield", "any"],
};