/**
 * terrain/scan.ts — scanTerrain orchestrator (terrain.plan.md, M3 WP2;
 * M4.5 WP1/WP2: structure + reach ride the SAME scan). Budget law
 * (design/08): ≤ 40 spot probes per scan, squad creation + strat commit
 * only, never in-step. Unfilled terms stay 0 / null (fail-open): scoring
 * degrades to baseWeight, strats still commit (14).
 *
 * Probe order is fixed and priority-ordered: ring → structure → column →
 * lane. Structure/reach GATE strat commits (15 §3/§6) while coverInLane is
 * a soft scoring term — when the budget binds, the lane degrades first.
 */
import { zeroTerrain, type TerrainBonus } from "../state/state.js";
import type { ScanInput, TerrainProbe } from "./_types.js";
import { classifyReach } from "./reach.js";
import { scanStructure } from "./structure.js";
import { countCrowd, scanColumn, scanLane, scanRing, type Budget } from "./terms.js";

/** Hard cap per scan — locked by terrain.test.ts (counting fake probe). */
export const SCAN_BUDGET = 40;

/**
 * One full TerrainBonus scan. A throwing probe is a contract violation
 * (TerrainProbe never throws); callers wiring this to the game wrap it and
 * fall back to zeroTerrain().
 */
export function scanTerrain(probe: TerrainProbe, input: ScanInput): TerrainBonus {
    const budget: Budget = { left: SCAN_BUDGET };
    const ring = scanRing(probe, budget, input.target);
    const structure = scanStructure(probe, budget, input.target, input.origin?.y);
    const column = scanColumn(probe, budget, input.target);
    const coverInLane = scanLane(probe, budget, input.target, input.ranged);
    const crowd = countCrowd(input.target, input.players);
    const reach = classifyReach(structure, input.origin, input.target, input.kit);
    return { ...ring, coverInLane, crowd, structure, reach, ...column };
}

/** Fail-open wrapper for game wiring: any probe fault ⇒ zeroTerrain(). */
export function safeScan(probe: TerrainProbe, input: ScanInput): TerrainBonus {
    try {
        return scanTerrain(probe, input);
    } catch {
        return zeroTerrain();
    }
}