/**
 * brain/lifecycle.ts — squad exit paths (split out of loop.ts, M4).
 * break (onExit + telemetry + regroup), regroup cooldown, dissolve — and
 * the M4 gate law: NO exit path orphans an in-flight build.
 */
import { mobs, squads, telemetryLog, type SquadState } from "../state/state.js";
import { byKey } from "../strat/index.js";
import { logTelemetry, makeCtx } from "./ctx.js";
import type { BrainCtx } from "./loop.js";

/** break: onExit (if mid-step) + telemetry, then regroup. */
export function breakSquad(squad: SquadState, ctx: BrainCtx, outcome: string): void {
    const strat = squad.stratKey !== null ? byKey(squad.stratKey) : null;
    strat?.steps[squad.stepIndex]?.onExit?.(makeCtx(squad, ctx));
    logTelemetry(squad, outcome);
    regroupSquad(squad, ctx);
}

export function regroupPass(squad: SquadState, ctx: BrainCtx): void {
    if (squad.rescoreCd > 0) squad.rescoreCd--;
    else squad.phase = "scoring";
    void ctx;
}

export function regroupSquad(squad: SquadState, ctx: BrainCtx): void {
    squad.phase = "regroup";
    squad.stratKey = null;
    squad.stepIndex = 0;
    squad.stepTick = 0;
    squad.rescoreCd = ctx.cfg.rescoreInterval;
}

/**
 * Dissolve WITH exit (M4 gate law): a dissolving squad must not orphan an
 * in-flight build — run the current step's onExit (exact-reverse teardown,
 * dropBurst, …) first, then dissolve. breakSquad is NOT used: no regroup,
 * no duplicate telemetry — the squad is going away.
 */
export function dissolveWithExit(squad: SquadState, ctx: BrainCtx, outcome: string): void {
    const strat = squad.stratKey !== null ? byKey(squad.stratKey) : null;
    try {
        strat?.steps[squad.stepIndex]?.onExit?.(makeCtx(squad, ctx));
    } catch (err) {
        ctx.logError(squad, "dissolve-exit", err);
    }
    dissolve(squad.id, outcome);
}

/** Dissolve: clear memberships, drop squad, log telemetry. */
export function dissolve(squadId: number, outcome: string): void {
    const squad = squads.get(squadId);
    if (!squad) return;
    for (const id of squad.members) {
        const m = mobs.get(id);
        if (m) m.squadId = -1;
    }
    squads.delete(squadId);
    logTelemetry(squad, outcome);
}