/**
 * terrain/_types.ts — TerrainProbe port + scan input (terrain.plan.md, M3 WP2).
 * Types only — no logic. The probe is injected (ops-seam purity shape):
 * zero KubeJS imports, no chunk loads, fail-open on every miss.
 */
import type { Vec3 } from "../state/state.js";

/** One spot answer. `solid` drives ceiling/ledge/cover reads; `lava` the hazard;
 * `id` the block id for breachability (15 §1) — absent on probe failure or
 * fixtures that don't model ids (consumers must treat unknown as unclassified). */
export interface BlockSample {
    solid: boolean;
    lava: boolean;
    id?: string;
}

/** Spot-probe port. null = probe failure or unloaded chunk — main.ts must
 * NEVER force-load a chunk to answer, and never throws (14 fail-open). */
export interface TerrainProbe {
    blockAt(x: number, y: number, z: number): BlockSample | null;
}

/** Reach-solver squad inputs (design/15 §3 gates) — pure booleans, resolved
 * by the caller from squad composition + a material presence read. */
export interface ReachKit {
    /** an enderman is in the squad — the bridge rung exists at all */
    hasEnderman: boolean;
    /** spider/baby kit present — squeeze + climb reachable */
    athletic: boolean;
    /** blast boosters (demo member) or a buildable step pyramid */
    boosters: boolean;
    /** whitelist material present within 16 along the route (geometry gate) */
    hasMaterial: boolean;
}

/** One scan's inputs — everything a step would otherwise re-look-up. */
export interface ScanInput {
    /** the squad focus target (geometry anchor for every term) */
    target: Vec3;
    /** ranged members' positions — the shot lanes coverInLane ray-marches */
    ranged: Vec3[];
    /** player positions — crowd counts these with zero probes */
    players: Vec3[];
    /** M4.5: squad centroid — pit depth + reach distance anchor (optional) */
    origin?: Vec3;
    /** M4.5: reach-kit gates (absent ⇒ athletic/enderman rungs unavailable) */
    kit?: ReachKit;
}