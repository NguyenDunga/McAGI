/**
 * movement/pathpolicy.ts — who drives a mob's movement (09). Settlement
 * (18 §1 amendment): post-write override is PRIMARY; goal surgery rides the
 * NeoForge-public goalSelector as an opportunistic upgrade. NoAI is banned.
 * Pure bookkeeping — main.ts binds setPolicy/restore to lock/dissolve.
 */
import type { Vec3 } from "../state/state.js";
import { clampNudge } from "../primitives/motion.js";
import type { PathPolicy } from "./_types.js";

const policies = new Map<number, PathPolicy>();
/** Fallback detections recorded once per mob type for the session. */
const surgeryFallback = new Set<string>();

export function setPolicy(uid: number, policy: PathPolicy): void {
    policies.set(uid, policy);
}

export function getPolicy(uid: number): PathPolicy | null {
    return policies.get(uid) ?? null;
}

/** Dissolve/death transition: back to vanilla driving. */
export function restorePolicy(uid: number): void {
    policies.delete(uid);
}

/** Surgery availability, recorded once per mob type (fallback detection). */
export function recordSurgery(mobType: string, available: boolean): void {
    if (!available) surgeryFallback.add(mobType);
}

export function usesFallback(mobType: string): boolean {
    return surgeryFallback.has(mobType);
}

/** STEERED: blend the goal's computed heading with a lateral correction. */
export function steerBlend(goalVel: Vec3, lateral: Vec3, maxNudge: number): Vec3 {
    return clampNudge({ x: goalVel.x + lateral.x, y: 0, z: goalVel.z + lateral.z }, maxNudge);
}

export function resetPolicies(): void {
    policies.clear();
    surgeryFallback.clear();
}