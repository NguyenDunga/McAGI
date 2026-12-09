/**
 * mobs/skeleton.ts — range/anchor behavior (mobs/skeleton.md, design/06).
 * The shared volley brain: burst fire, one arrow per release, arrivals one
 * i-frame window apart, beat 2 aimed through beat 1's knockback (03 L2).
 * In-flight burst state lives HERE and nowhere else (mobs.plan.md law).
 */
import { consumeTech, isTechReady, type MobState, type PlayerState, type Vec3 } from "../state/state.js";
import type { BurstShot } from "../primitives/_types.js";
import { lookAngles } from "../primitives/rotation.js";
import { backpedalVel, clampNudge, strafeOrbitVel } from "../primitives/motion.js";
import { burstPlan } from "../primitives/burst.js";
import { predictPos, tripleConfidence } from "../primitives/volley.js";
import type { MobBehavior } from "./_types.js";

/** Keep-range geometry (05 `skeleton`: keep 10–14, backpedal < 7). */
export const KEEP_RANGE = 12;
export const BACKPEDAL_DIST = 7;

/** Base volley cooldown — declared next to the implementation (design/11). */
export const VOLLEY_CD = 40;

/** Prediction lead when no flight time is known yet (refined once). */
const LEAD_TICKS = 10;

export type RangeMode = "backpedal" | "orbit";

export function rangeMode(mobPos: Vec3, targetPos: Vec3): RangeMode {
    return dist(mobPos, targetPos) < BACKPEDAL_DIST ? "backpedal" : "orbit";
}

/** L4 keep-range plan: backpedal impulse under 7, orbit-strafe otherwise.
 * Always clamped to the cosmetic speed cap (never teleporty). */
export function rangeVel(mobPos: Vec3, targetPos: Vec3, omega: number, maxSpeed: number): Vec3 {
    const raw =
        rangeMode(mobPos, targetPos) === "backpedal"
            ? backpedalVel(mobPos, targetPos, maxSpeed)
            : strafeOrbitVel(mobPos, targetPos, omega);
    return clampNudge(raw, maxSpeed);
}

/** Volley-sync stagger for a second skeleton (05 crossfire: 6t steps). */
export function crossfireOffset(index: number): number {
    return index * 6;
}

export interface DueShot {
    shot: BurstShot;
    from: Vec3;
    /** aim sold with the draw — look ≥1t before impact (choreography) */
    look: { yaw: number; pitch: number };
}

interface InFlight {
    shots: BurstShot[]; // absolute fireAt/arriveAt
}

/** In-flight bursts, keyed by mob uid — the ONLY volley state (law). */
const bursts = new Map<number, InFlight>();

/** Test/isolation hook: drop all in-flight bursts. */
export function resetBursts(): void {
    bursts.clear();
}

export function eyeOf(m: MobState): Vec3 {
    return { x: m.pos.x, y: m.pos.y + 1.4, z: m.pos.z };
}

/**
 * The shared volley brain. Returns the arrow due THIS brain phase (or null
 * when waiting/starting nothing): starts a burst when the `volley` tech is
 * ready, then releases one arrow per phase on schedule. Never fires blind;
 * an unreachable solve starts nothing and consumes no cooldown.
 */
export function volleyPlan(
    skel: MobState,
    target: PlayerState,
    tick: number,
    cfgv: { cooldownMult: number; predictWindow: number },
    trackedTicks = 0,
): DueShot | null {
    const inflight = bursts.get(skel.uid);
    if (inflight) return releaseDue(skel, target, tick, inflight);
    if (!isTechReady(skel, "volley")) return null;
    const plan = solveBurst(skel, target, tick, cfgv, trackedTicks);
    if (!plan) return null;
    consumeTech(skel, "volley", VOLLEY_CD, cfgv.cooldownMult);
    bursts.set(skel.uid, { shots: plan });
    return releaseDue(skel, target, tick, bursts.get(skel.uid) as InFlight);
}

/** Two-pass aim: flattenest at a naive lead, then re-aim at its flight time. */
function solveBurst(
    skel: MobState,
    target: PlayerState,
    tick: number,
    cfgv: { predictWindow: number },
    tracked: number,
): BurstShot[] | null {
    const from = eyeOf(skel);
    const count: 2 | 3 = tripleConfidence(tracked, cfgv.predictWindow) ? 3 : 2;
    let plan = burstPlan(from, predictPos(target, LEAD_TICKS), { resist: target.knockbackRes }, { count });
    if (!plan) return null;
    const lead = Math.round(plan[0]!.ticks);
    plan = burstPlan(from, predictPos(target, lead), { resist: target.knockbackRes }, { count });
    if (!plan) return null;
    return plan.map((s) => ({ ...s, fireAt: tick + s.fireAt, arriveAt: tick + s.arriveAt }));
}

/** Fire the earliest scheduled arrow that is due; clear when done. */
function releaseDue(skel: MobState, target: PlayerState, tick: number, flight: InFlight): DueShot | null {
    const idx = flight.shots.findIndex((s) => s.fireAt <= tick);
    if (idx < 0) return null;
    const shot = flight.shots[idx] as BurstShot;
    flight.shots.splice(idx, 1);
    if (flight.shots.length === 0) bursts.delete(skel.uid);
    const from = eyeOf(skel);
    return { shot, from, look: lookAngles(from, predictPos(target, LEAD_TICKS)) };
}

/** A strat break drops the burst — staggered singles are the fallback (18). */
export function dropBurst(uid: number): void {
    bursts.delete(uid);
}

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export const skeletonBehavior: MobBehavior = {
    type: "skeleton",
    roles: ["range"],
};