/**
 * brain/index.ts — public surface for tick/main (plans/M1/brain.plan.md).
 * Pure: zero KubeJS imports in this folder — enforced at review (grep).
 */
import { mobs, squads, phaseOf, type MobState, type SquadState } from "../state/state.js";
import type { Config } from "../config/config.js";
import type { EntityOps } from "../primitives/_types.js";
import { rescan as detectRescan } from "./detect.js";
import { tickSquad, dissolve, type BrainCtx } from "./loop.js";
import { teardownSquadBuild } from "../mobs/buildrun.js";
import { NULL_OPS } from "../primitives/_types.js";

export { rescan, selfHeal, lowestUid } from "./detect.js";
export { bindRoles } from "./roles.js";
export { score, pickBest, terrainTerms, type ScoredStrat } from "./scoring.js";
export { tickSquad, dissolve, type BrainCtx } from "./loop.js";

/** One brain phase for all squads whose leader is in `phase` (uid % 4). */
export function runBrainPass(
    phase: number,
    tick: number,
    cfg: Config,
    ops?: EntityOps,
    probe?: import("../terrain/_types.js").TerrainProbe,
): void {
    if (!cfg.enabled) return sweepDisabled(ops);
    const squadList: SquadState[] = [];
    squads.forEach((squad) => squadList.push(squad)); // no iterator protocol (Rhino)
    for (const squad of squadList) {
        if (leaderPhase(squad) === phase) tickSquad(squad.id, brainCtx(tick, cfg, ops, probe));
    }
}

/** Single-squad entry — used by tests via runPhases. */
export function tickOneSquad(
    squadId: number,
    tick: number,
    cfg: Config,
    ops?: EntityOps,
    ports?: { build?: import("../strat/_types.js").StepCtx["build"]; interop?: import("../strat/_types.js").StepCtx["interop"] },
): void {
    if (!cfg.enabled) return sweepDisabled(ops);
    const squad = squads.get(squadId);
    if (squad) tickSquad(squadId, { ...brainCtx(tick, cfg, ops), ...ports });
}

/** enabled=false sweep (14): tear down in-flight builds (M4 gate law —
 * nothing outlives the kill switch), dissolve all squads, clear busy. */
export function sweepDisabled(ops?: EntityOps): void {
    const ids: number[] = [];
    squads.forEach((_squad, id) => ids.push(id)); // snapshot — no iterator protocol (Rhino)
    for (const id of ids) teardownSquadBuild(ops ?? NULL_OPS, id);
    for (const id of ids) dissolve(id, "disabled");
    mobs.forEach((m) => {
        m.busy = false;
    });
}

export function rescanIfDue(tick: number, cfg: Config): void {
    if (tick > 0 && tick % cfg.rescanInterval === 0) detectRescan(cfg);
}

function leaderPhase(squad: SquadState): number {
    return phaseOf(mobs.get(squad.leader)?.uid ?? 0);
}

function brainCtx(
    tick: number,
    cfg: Config,
    ops?: EntityOps,
    probe?: import("../terrain/_types.js").TerrainProbe,
): BrainCtx {
    return {
        cfg,
        tick,
        ops,
        probe,
        logError: (squad, where, err) => {
            // KubeJS ConsoleJS.error takes ONE arg (proven live — 2-arg call
            // threw EvaluatorException from inside the catch, killing the tick)
            console.error(`[mcagi] ${tick} brain ${squad.id} ${where}: ${String(err)}`);
        },
    };
}
