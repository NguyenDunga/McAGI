/**
 * primitives/rotation.ts — L3: aim/facing math (design/03). Pure.
 * Delta batching + human-error spread are decisions; the last-written-angle
 * cache lives in the caller (primitives hold no state).
 */
import type { Vec3 } from "../state/state.js";

export interface Angles {
    yaw: number; // degrees, MC convention: yaw = -atan2(dx, dz)
    pitch: number; // degrees, from dy / horizontal
}

const RAD = 180 / Math.PI;

/** Aim angles from `from` to `to` (spec formula, design/03 L3).
 * Straight up/down defined: pitch ±90, yaw 0 — no NaN. */
export function lookAngles(from: Vec3, to: Vec3): Angles {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const horiz = Math.hypot(dx, dz);
    return {
        yaw: horiz < 1e-9 ? 0 : -Math.atan2(dx, dz) * RAD,
        pitch: horiz < 1e-9 ? (dy >= 0 ? -90 : 90) : -Math.atan2(dy, horiz) * RAD,
    };
}

/** Shortest angular difference in degrees (wrap-aware: 359° vs 1° = 2°). */
export function deltaDeg(a: number, b: number): number {
    let d = Math.abs(a - b) % 360;
    if (d > 180) d = 360 - d;
    return d;
}

/** Delta-batching decision (03 L3): write only beyond the threshold. */
export function beyondThreshold(prev: Angles | null, next: Angles, minDeg = 2): boolean {
    if (prev === null) return true;
    return deltaDeg(prev.yaw, next.yaw) > minDeg || deltaDeg(prev.pitch, next.pitch) > minDeg;
}

/** Human-error spread by tier (03: ±1.5° at 1–2, exact at 4–5;
 * tier 3 interpolates — settled reading in primitives.plan.md). */
export function humanSpreadDeg(tier: 1 | 2 | 3 | 4 | 5): number {
    return tier === 1 || tier === 2 ? 1.5 : tier === 3 ? 0.75 : 0;
}

/** Jitter angles by up to ±spread on each axis. `rng` is injected
 * (mulberry32) — deterministic, never Date/Math.random. */
export function spreadAngles(a: Angles, spreadDeg: number, rng: () => number): Angles {
    if (spreadDeg <= 0) return { ...a };
    const j = () => (rng() * 2 - 1) * spreadDeg;
    return { yaw: a.yaw + j(), pitch: a.pitch + j() };
}