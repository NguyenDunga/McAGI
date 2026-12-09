/**
 * brain/loop.ts — per-squad state machine (plans/M1/brain.plan.md).
 * scoring → commit(argmax) → executing → break/regroup → rescore.
 * onEnter/onExit exactly-once on every path; fail-open guards (14);
 * dissolve: squad empty / all-LOS-false / target gone.
 */
import { mobs, players, squads, telemetryLog, type MobState, type SquadState } from "../state/state.js";
import { byKey, candidates, STRATS } from "../strat/index.js";
import { bindRoles } from "./roles.js";
import { lowestUid } from "./detect.js";
import { makeCtx, logTelemetry, memberMobs } from "./ctx.js";
import { pickBest, score } from "./scoring.js";

export interface BrainCtx {
    cfg: import("../config/config.js").Config;
    tick: number;
    /** M2 ops seam — threaded to StepCtx.ops (default NULL_OPS). */
    ops?: import("../primitives/_types.js").EntityOps;
    logError(squad: SquadState, where: string, err: unknown): void;
}

/** Run one brain phase for one squad (leader-phase gated by the caller). */
export function tickSquad(squadId: number, ctx: BrainCtx): void {
    const squad = squads.get(squadId);
    if (!squad) return;
    if (!mobs.has(squad.leader) && squad.members.some((id) => mobs.has(id))) {
        squad.leader = lowestUid(squad.members.filter((id) => mobs.has(id))); // leader transfer
    }
    const members = memberMobs(squad);
    if (members.length === 0) return dissolve(squadId, "empty");
    if (squad.target !== null && !players.has(squad.target))
        return dissolve(squadId, "target-gone");
    if (!members.some((m) => m.lastSeenTarget)) return dissolve(squadId, "no-los");
    if (squad.phase === "scoring") return scoringPass(squad, ctx, members);
    if (squad.phase === "regroup") return regroupPass(squad, ctx);
    executingPass(squad, ctx, members);
}

/** rescoreCd gate → candidates → score → bind → commit argmax. */
function scoringPass(squad: SquadState, ctx: BrainCtx, members: MobState[]): void {
    if (squad.rescoreCd > 0) {
        squad.rescoreCd--;
        return;
    }
    const scored = candidates(members).map((strat) => score(strat, squad, STRATS.indexOf(strat)));
    const best = pickBest(scored);
    if (!best) {
        squad.rescoreCd = ctx.cfg.rescanInterval; // nothing viable — retry later
        return;
    }
    if (!bindRoles(members, best.strat.required)) {
        squad.rescoreCd = ctx.cfg.rescanInterval;
        return;
    }
    squad.stratKey = best.strat.key;
    squad.lastScore = best.score;
    squad.phase = "executing";
    squad.stepIndex = 0;
    squad.stepTick = 0;
    telemetryLog.push({ strat: best.strat.key, score: best.score, outcome: "", durationTicks: 0 });
    best.strat.steps[0]?.onEnter?.(makeCtx(squad, ctx));
}

/** isBroken BEFORE run; timeout 60×cooldownMult×mult; throw ⇒ break (14). */
function executingPass(squad: SquadState, ctx: BrainCtx, members: MobState[]): void {
    void members;
    const strat = squad.stratKey !== null ? byKey(squad.stratKey) : null;
    if (!strat) return breakSquad(squad, ctx, "strat-missing");
    const step = strat.steps[squad.stepIndex];
    if (!step) return regroupSquad(squad, ctx);
    squad.stepTick++;
    const stepCtx = makeCtx(squad, ctx);
    try {
        if (step.isBroken(stepCtx)) return breakSquad(squad, ctx, "broken");
        if (step.run(stepCtx)) return advance(squad, ctx, strat);
    } catch (err) {
        ctx.logError(squad, step.name, err);
        return breakSquad(squad, ctx, "error");
    }
    const limit = 60 * ctx.cfg.cooldownMult * (step.timeoutMult ?? 1);
    if (squad.stepTick > limit) breakSquad(squad, ctx, "timeout");
}

/** onExit(current) → advance → onEnter(next); last step done ⇒ regroup. */
function advance(
    squad: SquadState,
    ctx: BrainCtx,
    strat: import("../strat/_types.js").StratDef,
): void {
    strat.steps[squad.stepIndex]?.onExit?.(makeCtx(squad, ctx));
    squad.stepIndex++;
    squad.stepTick = 0;
    if (squad.stepIndex >= strat.steps.length) return regroupSquad(squad, ctx);
    strat.steps[squad.stepIndex]?.onEnter?.(makeCtx(squad, ctx));
}

/** break: onExit (if mid-step) + telemetry, then regroup. */
function breakSquad(squad: SquadState, ctx: BrainCtx, outcome: string): void {
    const strat = squad.stratKey !== null ? byKey(squad.stratKey) : null;
    strat?.steps[squad.stepIndex]?.onExit?.(makeCtx(squad, ctx));
    logTelemetry(squad, outcome);
    regroupSquad(squad, ctx);
}

function regroupPass(squad: SquadState, ctx: BrainCtx): void {
    if (squad.rescoreCd > 0) squad.rescoreCd--;
    else squad.phase = "scoring";
    void ctx;
}

function regroupSquad(squad: SquadState, ctx: BrainCtx): void {
    squad.phase = "regroup";
    squad.stratKey = null;
    squad.stepIndex = 0;
    squad.stepTick = 0;
    squad.rescoreCd = ctx.cfg.rescoreInterval;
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
