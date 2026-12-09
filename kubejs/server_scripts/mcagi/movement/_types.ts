/**
 * movement/_types.ts — movement catalog contracts (design/09, M4 WP1).
 * Types only. The catalog is pure planning over injected state; `core.ts`
 * is the ONLY file importing primitives/motion.js.
 */
import type { Vec3 } from "../state/state.js";

/** Who drives a mob's movement (09 policy table). */
export type PathPolicy = "vanilla" | "steered" | "manual";

/** Clamp tier per write (09 caps): cosmetic ≤ maxNudgeSpeed · burst ≤ 2× ·
 * tech = L4-owned (fling 1.2). Caps never apply to vanilla-driven motion. */
export type ClampTier = "cosmetic" | "burst" | "tech";

export type Hazard = "none" | "lava" | "fire" | "cactus" | "water";

/** One spot answer for movement probes (guards + parkour). */
export interface MoveSample {
    solid: boolean;
    hazard: Hazard;
}

/** Spot-probe port (mirrors TerrainProbe; null = failure, never throws). */
export interface MoveProbe {
    blockAt(x: number, y: number, z: number): MoveSample | null;
}

/** Mob hitbox (width × height) — the 09 squeeze-matrix law. */
export interface Hitbox {
    width: number;
    height: number;
}

/** Local cached step map for takeHeight/parkour — ≤40 probes per full
 * scan, cached per strat-step run, never rescanned mid-step (08 law). */
export interface StepMap {
    /** support y of the column (solid top), or null when unprobed/air */
    stepAt(x: number, z: number): number | null;
    /** probes consumed while building — the budget assertion */
    probes: number;
}

/** What callers pass down: pure data, no game refs (design/11 canon). */
export interface MovementIntent {
    to: Vec3;
    policy?: PathPolicy;
    tier?: ClampTier;
}