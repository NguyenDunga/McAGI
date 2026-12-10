/**
 * state/reads.ts — cached terrain-read shapes (M4.5, design/15 §1/§3).
 * Same-layer sibling of state.ts (the size rule split what state.ts owns:
 * every cached-bonus shape, design/11 §Placement). Types only — no logic;
 * produced by terrain/structure.ts + terrain/reach.ts, consumed through
 * TerrainBonus. state.ts re-exports these so import paths stay stable.
 */
import type { Vec3 } from "./state.js";

/** Cached structure read (design/15 §1) — computed with the terrain scan
 * (shared ≤40 budget, never mid-step). */
export interface StructureProbe {
    kind: "open" | "house" | "tower" | "pit" | "natural";
    /** 0–4 solid faces within 3 blocks of the target */
    wallFaces: number;
    /** solid within 4 above the target head */
    roofAbove: boolean;
    /** air cells at floor level in a wall face (≤6 — entrances/exits) */
    doorCells: Vec3[];
    /** ≥1 wall face is blast-soft (VERIFY #14 carve table; unknown ids
     * count as NOT soft — conservative, never waste fuses on stone) */
    breachable: boolean;
    /** ≥2-block-thick faces */
    thickWalls: boolean;
    /** the solid face bearings (breach aim / seal geometry) */
    faceDirs: Array<readonly [number, number]>;
}

/** Reachability classes (design/15 §3) — the ladder is CLOSED: no class
 * may require teleport, flight, or NoAI (no-cheat law). */
export type ReachClass =
    | "walk"
    | "parkour"
    | "squeeze"
    | "climb"
    | "boost"
    | "bridge"
    | "plunge"
    | "sealed";

/** Reach answer: cheapest reaching class + tick-cost estimate (15 §3). */
export interface ReachEstimate {
    cls: ReachClass;
    tickCost: number;
}