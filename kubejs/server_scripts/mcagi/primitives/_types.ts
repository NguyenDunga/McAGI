/**
 * primitives/_types.ts — the execution seam + solver types (plans/M2).
 * The ONLY bridge from pure plans to the world: main.ts implements
 * EntityOps against KubeJS; everything else computes and never touches
 * entities. NULL_OPS keeps headless tests valid.
 */
import type { Uuid, Vec3 } from "../state/state.js";

/** The five writes the pack ever performs — keyed by uid/id; main.ts
 * resolves cached entity refs. Pure layers never hold entity handles. */
export interface EntityOps {
    /** L1 — force-target a player (null clears). */
    setTarget(mobUid: number, targetPlayerId: Uuid | null): void;
    /** L2 — spawn an owned arrow from `from` with velocity `v`. */
    shootArrow(mobUid: number, from: Vec3, v: Vec3): void;
    /** L3 — face a point (degrees; delta batching is the caller's job). */
    lookAt(mobUid: number, yawDeg: number, pitchDeg: number): void;
    /** L4 — velocity write (clamping is the caller's job). */
    setMotion(mobUid: number, v: Vec3): void;
    /** L4 — on-demand vertical impulse (parkour). */
    jump(mobUid: number, power: number): void;
    /** L5 — remote prime (swell API + NBT Fuse; 18 §2). M3. */
    prime(mobUid: number, fuseTicks: number): void;
    /** L5 — abortable fuse (swell 0; a legitimate feint, 15 §8). M3. */
    defuse(mobUid: number): void;
    /** L5 — charged blast (NBT powered; fail-open write). M3. */
    charge(mobUid: number, on: boolean): void;
    /** M4 — enderman setBlock under 07 plausibility (add-only, air→block). */
    place(mobUid: number, cell: Vec3, block: string): void;
    /** M4 — teardown clear, limited to the plan's own cells (07). */
    clear(mobUid: number, cell: Vec3): void;
    /** M4 — jockey mount (vanilla spider-jockey form; VERIFY #7). */
    ride(mobUid: number, mountUid: number): void;
}

/** No-op ops — M1-test parity and headless defaults. */
export const NULL_OPS: EntityOps = {
    setTarget: () => {},
    shootArrow: () => {},
    lookAt: () => {},
    setMotion: () => {},
    jump: () => {},
    prime: () => {},
    defuse: () => {},
    charge: () => {},
    place: () => {},
    clear: () => {},
    ride: () => {},
};

/** Flight-model constants (drag/gravity). Fitted once (VERIFY #4);
 * regression-locked by primitives.test.ts — the only version-dependent
 * numbers in the system. */
export interface ArrowConsts {
    gravity: number;
    drag: number;
}

/** A solved shot: initial velocity, flight length, residual miss. */
export interface Shot {
    v: Vec3;
    ticks: number;
    miss: number;
}

/** One beat of a burst schedule (design/03 L2, burst semantics). */
export interface BurstShot extends Shot {
    /** which arc this beat flies */
    arc: "low" | "high" | "post-dodge";
    /** absolute tick the beat releases (one arrow per release) */
    fireAt: number;
    /** absolute tick the beat lands (= fireAt + ticks) */
    arriveAt: number;
}

/** Player hit-reaction input for burst aim (03: knockback-reactive). */
export interface KnockbackCtx {
    /** player knockback resistance, 0..1 (PlayerState.knockbackRes) */
    resist: number;
}