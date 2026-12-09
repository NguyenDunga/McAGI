/**
 * terrain/scan.ts — scanTerrain orchestrator (terrain.plan.md, M3 WP2).
 * Budget law (design/08): ≤ 40 spot probes per scan, squad creation +
 * strat commit only, never in-step. Unfilled terms stay 0 (fail-open):
 * scoring degrades to baseWeight, strats still commit (14).
 */
import { zeroTerrain, type TerrainBonus } from "../state/state.js";
import type { ScanInput, TerrainProbe } from "./_types.js";
import { countCrowd, scanColumn, scanLane, scanRing, type Budget } from "./terms.js";

/** Hard cap per scan — locked by terrain.test.ts (counting fake probe). */
export const SCAN_BUDGET = 40;

/**
 * One full TerrainBonus scan. Probe order is fixed (ring → column → lane)
 * so the budget split is deterministic: ≤24 ring, ≤8 column, ≤8 lane.
 * A throwing probe is a contract violation (TerrainProbe never throws);
 * callers wiring this to the game wrap it and fall back to zeroTerrain().
 */
export function scanTerrain(probe: TerrainProbe, input: ScanInput): TerrainBonus {
    const budget: Budget = { left: SCAN_BUDGET };
    const ring = scanRing(probe, budget, input.target);
    const column = scanColumn(probe, budget, input.target);
    const coverInLane = scanLane(probe, budget, input.target, input.ranged);
    const crowd = countCrowd(input.target, input.players);
    return { ...ring, ...column, coverInLane, crowd };
}

/** Fail-open wrapper for game wiring: any probe fault ⇒ zeroTerrain(). */
export function safeScan(probe: TerrainProbe, input: ScanInput): TerrainBonus {
    try {
        return scanTerrain(probe, input);
    } catch {
        return zeroTerrain();
    }
}