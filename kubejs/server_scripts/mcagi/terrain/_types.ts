/**
 * terrain/_types.ts — TerrainProbe port + scan input (terrain.plan.md, M3 WP2).
 * Types only — no logic. The probe is injected (ops-seam purity shape):
 * zero KubeJS imports, no chunk loads, fail-open on every miss.
 */
import type { Vec3 } from "../state/state.js";

/** One spot answer. `solid` drives ceiling/ledge/cover reads; `lava` the hazard. */
export interface BlockSample {
    solid: boolean;
    lava: boolean;
}

/** Spot-probe port. null = probe failure or unloaded chunk — main.ts must
 * NEVER force-load a chunk to answer, and never throws (14 fail-open). */
export interface TerrainProbe {
    blockAt(x: number, y: number, z: number): BlockSample | null;
}

/** One scan's inputs — everything a step would otherwise re-look-up. */
export interface ScanInput {
    /** the squad focus target (geometry anchor for every term) */
    target: Vec3;
    /** ranged members' positions — the shot lanes coverInLane ray-marches */
    ranged: Vec3[];
    /** player positions — crowd counts these with zero probes */
    players: Vec3[];
}