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

/** Demand class derived from required roles (15 §5/16: fire / ladder /
 * presence). Pure — the scoring layer's only view of "what a strat does". */
export function demandOf(strat: StratDef): "fire" | "ladder" | "presence" {
    if (strat.required.includes("range")) return "fire";
    if (strat.required.includes("demo")) return "ladder";
    return "presence";
}

/** Siege terms (design/15 §5, 16): siegeValue +2 · plungeValue +2 ·
 * wastedFuses −3 · reachFit +2 · reachMismatch −4 (penalty, never ban —
 * a cornered squad still does *something*). Zero without structure/reach
 * reads (fail-open — pre-M4.5 scoring is unchanged). */
export function siegeTerms(strat: StratDef, t: TerrainBonus): number {
    const s = t.structure;
    const r = t.reach;
    if (s === null && r === null) return 0;
    const demand = demandOf(strat);
    let v = 0;
    if (s !== null && (s.kind === "house" || s.kind === "tower" || s.kind === "pit") && demand === "ladder") v += 2;
    if (s !== null && s.roofAbove && demand === "fire") v += 2;
    if (s !== null && demand === "ladder" && !s.breachable) v -= 3;
    if (r !== null) {
        if (demand === "presence" && (r.cls === "plunge" || r.cls === "sealed")) v -= 4;
        else if (demand === "fire" && r.cls === "walk") v -= 4;
        else if (demand === "fire" && r.cls === "plunge") v += 2;
        else if (demand === "presence" && r.cls !== "plunge" && r.cls !== "sealed") v += 2;
    }
    return v;
}

export function score(strat: StratDef, squad: SquadState, registryIndex: number): ScoredStrat {
    const terrain = squad.terrain ?? zeroTerrain();
    // TODO(WP4): + sync/spectacle/whiff terms per design/04 (M2+).
    return {
        strat,
        score: strat.baseWeight + terrainTerms(terrain) + siegeTerms(strat, terrain),
        registryIndex,
    };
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
