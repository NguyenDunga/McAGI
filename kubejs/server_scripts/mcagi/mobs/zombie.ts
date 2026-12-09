/**
 * mobs/zombie.ts — shield behavior (mobs/zombie.md, design/06).
 * Pure geometry helpers; strats execute the plans via ctx.ops.
 * M4: baby raider profile appended (variant-resolved; never spawn or
 * convert — R2/R3: profiles activate only on naturally occurring babies).
 */
import { clampNudge } from "../primitives/motion.js";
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

/** Anvil steering point: `side` × perpendicular to the player's path —
 * body-blocks steer the player BETWEEN the anvils (05 `zombie_zombie`);
 * flat-still players get a flat offset (never NaN). */
export function anvilPoint(playerPos: Vec3, vel: Vec3, side: 1 | -1, offset = 3): Vec3 {
    const h = Math.hypot(vel.x, vel.z);
    if (h < 1e-9) return { x: playerPos.x + side * offset, y: playerPos.y, z: playerPos.z };
    return {
        x: playerPos.x + (-vel.z / h) * offset * side,
        y: playerPos.y,
        z: playerPos.z + (vel.x / h) * offset * side,
    };
}

export const zombieBehavior: MobBehavior = {
    type: "zombie",
    roles: ["shield", "any"],
};

// ── M4: baby raider profile (mobs/README.md variants; design/06) ──

/** Raider role preference: flanks ahead of adults (design/06). */
export const RAIDER_ROLES: Array<MobBehavior["roles"][number]> = ["flank", "shield", "any"];

/** Harass dart: burst toward the target with lateral jitter (rng injected —
 * deterministic). Burst tier is applied by the caller's core write. */
export function dartVel(from: Vec3, target: Vec3, speed: number, rng: () => number): Vec3 {
    const dx = target.x - from.x;
    const dz = target.z - from.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-9) return { x: 0, y: 0, z: 0 };
    const ux = dx / d;
    const uz = dz / d;
    const jitter = (rng() * 2 - 1) * 0.5;
    return clampNudge({ x: (ux - uz * jitter) * speed, y: 0, z: (uz + ux * jitter) * speed }, speed);
}

/** Decoy jitter-orbit anchor: a point wobbling around `anchor` — ghosting
 * lets the baby weave through ally slots (allies are nonexistent in math). */
export function decoyPoint(anchor: Vec3, tick: number, wobble = 0.75): Vec3 {
    return {
        x: anchor.x + Math.sin(tick * 0.35) * wobble,
        y: anchor.y,
        z: anchor.z + Math.cos(tick * 0.35) * wobble,
    };
}

/** Jockey availability (VERIFY #7): mount only when a spider is present AND
 * interop `startRiding` is verified; otherwise degrade to solo harass. */
export function rideDecision(spiders: MobState[], interopRide: boolean): "mount" | "solo" {
    return spiders.length > 0 && interopRide ? "mount" : "solo";
}

export const raiderBehavior: MobBehavior = {
    type: "zombie",
    roles: RAIDER_ROLES,
    profile: "raider",
};