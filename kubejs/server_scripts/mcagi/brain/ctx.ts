/**
 * brain/ctx.ts — StepCtx factory + telemetry fill-in (plans/M1/brain.plan.md).
 * Steps read the world through StepCtx only — never re-derive, never rescan.
 */
import { mobs, players, squads, telemetryLog, type MobState, type SquadState } from "../state/state.js";
import type { StepCtx } from "../strat/_types.js";
import { NULL_OPS } from "../primitives/_types.js";
import type { BrainCtx } from "./loop.js";

export function memberMobs(squad: SquadState): MobState[] {
    return squad.members.map((id) => mobs.get(id)).filter((m): m is MobState => m !== undefined);
}

export function makeCtx(squad: SquadState, ctx: BrainCtx): StepCtx {
    const target = players.get(squad.target ?? "")!;
    const members = memberMobs(squad);
    return {
        squad,
        stepIndex: squad.stepIndex,
        tick: ctx.tick,
        member: (role) => members.find((m) => m.role === role) ?? null,
        members: (role) => members.filter((m) => m.role === role),
        target,
        terrain: squad.terrain,
        group: () => (target ? [target] : []), // M1: inert (19)
        assigneeFor: () => target, // M1: inert (19)
        ops: ctx.ops ?? NULL_OPS, // M2 seam — headless default
        build: ctx.build, // M4: enderman build inputs (absent ⇒ fail open)
        interop: ctx.interop, // M4: interop availability (absent ⇒ degrade)
    };
}

/** Fill the commit's open telemetry entry (or append one post-hoc). */
export function logTelemetry(squad: SquadState, outcome: string): void {
    const entry = telemetryLog
        .slice()
        .reverse()
        .find((e) => e.outcome === "" && e.strat === squad.stratKey);
    if (entry) {
        entry.outcome = outcome;
        entry.durationTicks = squad.stepTick;
    } else {
        telemetryLog.push({
            strat: squad.stratKey ?? "?",
            score: squad.lastScore,
            outcome,
            durationTicks: squad.stepTick,
        });
    }
}

/** Leader transfer helper for loop.ts (kept here to stay under size limits). */
export function hasLiveMembers(squad: SquadState): boolean {
    return squad.members.some((id) => mobs.has(id)) && squads.has(squad.id);
}
