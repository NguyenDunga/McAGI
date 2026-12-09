/**
 * brain/scoring.ts — strat scoring (plans/M1/brain.plan.md).
 * Full 04 terrain formula, fed the cached TerrainBonus (zero in M1).
 * Deterministic tie-break: highest registry index.
 * SKELETON — full M1 implementation lands in WP4.
 */
import { zeroTerrain, type SquadState, type TerrainBonus } from "../state/state.js";
import type { StratDef } from "../strat/_types.js";

export interface ScoredStrat {
    strat: StratDef;
    score: number;
    registryIndex: number;
}

export function terrainTerms(t: TerrainBonus): number {
    return (
        t.lavaNear * 3 +
        t.ledgeNear * 2 +
        t.coverInLane * 2 +
        t.openSky * 1 +
        t.enclosed * 2 +
        t.crowd * Math.min(t.crowd, 3)
    );
}

export function score(strat: StratDef, squad: SquadState, registryIndex: number): ScoredStrat {
    const terrain = squad.terrain ?? zeroTerrain();
    // TODO(WP4): + sync/spectacle/whiff terms per design/04 (M2+).
    return { strat, score: strat.baseWeight + terrainTerms(terrain), registryIndex };
}

/** Argmax with deterministic tie-break: highest registry index wins. */
export function pickBest(scored: ScoredStrat[]): ScoredStrat | null {
    let best: ScoredStrat | null = null;
    for (const s of scored) {
        if (
            best === null ||
            s.score > best.score ||
            (s.score === best.score && s.registryIndex > best.registryIndex)
        ) {
            best = s;
        }
    }
    return best;
}
