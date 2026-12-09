/**
 * movement/locomotion.ts — ground locomotion callers (09). Straight-line
 * and directed intents; all compose into one core.ts write per tick and
 * carry their clamp tier to the caller (cosmetic default; backpedal/dart
 * are burst so MANUAL mobs keep up with sprinting players).
 */
import type { Vec3 } from "../state/state.js";
import { backpedalVel, clampNudge, strafeOrbitVel } from "../primitives/motion.js";

/** Direct approach; `arc` blends a tangential component so the mob orbits
 * the point while closing (denies doorway camping). */
export function chargeVel(from: Vec3, point: Vec3, speed: number, arc?: { center: Vec3; omega: number }): Vec3 {
    const dx = point.x - from.x;
    const dz = point.z - from.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-9 && !arc) return { x: 0, y: 0, z: 0 };
    const direct = d < 1e-9 ? { x: 0, z: 0 } : { x: (dx / d) * speed, z: (dz / d) * speed };
    if (!arc) return { x: direct.x, y: 0, z: direct.z };
    const tan = strafeOrbitVel(from, arc.center, arc.omega);
    return clampNudge({ x: direct.x + tan.x, y: 0, z: direct.z + tan.z }, speed);
}

/** Back away at half speed, facing the target (kiting look). */
export function retreatVel(from: Vec3, target: Vec3, maxSpeed: number): Vec3 {
    return backpedalVel(from, target, maxSpeed / 2);
}

/** One-shot impulse away — burst tier at the caller's core write. */
export function backpedalBurst(from: Vec3, threat: Vec3, speed: number): Vec3 {
    return backpedalVel(from, threat, speed);
}

/** Slide to the point `t` on segment a→b (body-block / arrow intercept);
 * `t` auto-clamped to [0,1] (09 law). */
export function laneSlideVel(from: Vec3, a: Vec3, b: Vec3, t: number, maxSpeed: number): Vec3 {
    const k = Math.min(1, Math.max(0, t));
    const point: Vec3 = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    const dz = point.z - from.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-9) return { x: 0, y: 0, z: 0 };
    const s = Math.min(maxSpeed, d) / d;
    return { x: dx * s, y: dy * s, z: dz * s };
}

/** Harass dart: burst toward the target with a small random lateral jitter
 * per dart (baby raider). `rng` injected (mulberry32) — deterministic. */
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