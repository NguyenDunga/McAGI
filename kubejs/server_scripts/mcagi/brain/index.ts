/**
 * brain/index.ts — public surface for tick/main (plans/M1/brain.plan.md).
 * Pure: zero KubeJS imports in this folder — enforced at review (grep).
 */
import { mobs, squads, phaseOf, type MobState, type SquadState } from "../state/state.js";
import type { Config } from "../config/config.js";
import type { EntityOps } from "../primitives/_types.js";
import { rescan as detectRescan } from "./detect.js";
import { tickSquad, dissolve, type BrainCtx } from "./loop.js";

export { rescan, selfHeal, lowestUid } from "./detect.js";
export { bindRoles } from "./roles.js";
export { score, pickBest, terrainTerms, type ScoredStrat } from "./scoring.js";
export { tickSquad, dissolve, type BrainCtx } from "./loop.js";

/** One brain phase for all squads whose leader is in `phase` (uid % 4). */
export function runBrainPass(phase: number, tick: number, cfg: Config, ops?: EntityOps): void {
    if (!cfg.enabled) return sweepDisabled();
    for (const squad of squads.values()) {
        if (leaderPhase(squad) === phase) tickSquad(squad.id, brainCtx(tick, cfg, ops));
    }
}

/** Single-squad entry — used by tests via runPhases. */
export function tickOneSquad(squadId: number, tick: number, cfg: Config, ops?: EntityOps): void {
    if (!cfg.enabled) return sweepDisabled();
    const squad = squads.get(squadId);
    if (squad) tickSquad(squadId, brainCtx(tick, cfg, ops));
}

/** enabled=false sweep (14): dissolve all squads, clear all busy locks. */
export function sweepDisabled(): void {
    for (const id of [...squads.keys()]) dissolve(id, "disabled");
    for (const m of mobs.values()) m.busy = false;
}

export function rescanIfDue(tick: number, cfg: Config): void {
    if (tick > 0 && tick % cfg.rescanInterval === 0) detectRescan(cfg);
}

function leaderPhase(squad: SquadState): number {
    return phaseOf(mobs.get(squad.leader)?.uid ?? 0);
}

function brainCtx(tick: number, cfg: Config, ops?: EntityOps): BrainCtx {
    return {
        cfg,
        tick,
        ops,
        logError: (squad, where, err) => {
            console.error(`[mcagi] ${tick} brain ${squad.id} ${where}:`, err);
        },
    };
}
