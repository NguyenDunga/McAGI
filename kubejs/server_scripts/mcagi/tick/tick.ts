/**
 * tick.ts — phase-stagger scheduler (plans/M1/tick.plan.md, design/01).
 * Pure — main.ts feeds it the server tick. phase = uid % 4; brain work runs
 * only for squads whose LEADER is in-phase; heavy work never per-tick.
 */
import { mobs, phaseOf, squads, type MobState, type SquadState, type Uuid } from "../state/state.js";
import type { Config } from "../config/config.js";

export const BUSY_TTL = 200; // stale busy force-clear (14)

/** The server clock — main.ts advances it once per tick (only mutator).
 * Lives here, not in state/: the scheduler owns the tick domain. */
let tickCount = 0;

export function nextTick(): number {
    tickCount++;
    return tickCount;
}

export function currentTick(): number {
    return tickCount;
}

export interface TickDeps {
    cfg: Config;
    brainPass(phase: number): void;
    rescan(): void;
    l1Pass(mob: MobState, tick: number): void;
    rescoreDue(squad: SquadState): void;
}

const lastL1 = new Map<string, number>();

export function runTick(tick: number, deps: TickDeps): void {
    const { cfg } = deps;
    sweepStaleBusy(tick); // fail-open: runs even when disabled
    if (!cfg.enabled) return;
    const phase = tick % 4;
    deps.brainPass(phase); // leader-phase filtering inside the brain pass
    l1Sweep(tick, cfg, deps);
    if (tick > 0 && tick % cfg.rescanInterval === 0) deps.rescan();
    rescoreClock(phase, deps);
}

/** L1 side: force-clear stale busy locks + decay tech cooldowns (fail-open,
 * 14; M2: techCd ticks down here — no primitive owns cooldown math). */
export function sweepStaleBusy(tick: number): void {
    mobs.forEach((m) => {
        if (m.busy && tick - m.busySinceTick > BUSY_TTL) m.busy = false;
        m.techCd.forEach((v, k) => {
            if (v > 0) m.techCd.set(k, v - 1);
        }); // no iterator protocol (Rhino)
    });
}

export function leaderInPhase(squad: SquadState, phase: number): boolean {
    const leader: MobState | undefined = mobs.get(squad.leader);
    return leader !== undefined && phaseOf(leader.uid) === phase;
}

/** L1 pass: mobs of executing squads, reaction-latency gated per mob. */
function l1Sweep(tick: number, cfg: Config, deps: TickDeps): void {
    const mobEntries: [Uuid, MobState][] = [];
    mobs.forEach((mob, id) => mobEntries.push([id, mob])); // no iterator protocol (Rhino)
    for (const [id, mob] of mobEntries) {
        const squad = squads.get(mob.squadId);
        if (!squad || squad.phase !== "executing") continue;
        const last = lastL1.get(id) ?? -Infinity;
        if (tick - last >= cfg.reactionTicks) {
            lastL1.set(id, tick);
            deps.l1Pass(mob, tick);
        }
    }
}

/** Per-squad rescoreCd — decremented only in the leader's phase; 0 ⇒ due. */
function rescoreClock(phase: number, deps: TickDeps): void {
    const squadList: SquadState[] = [];
    squads.forEach((squad) => squadList.push(squad)); // no iterator protocol (Rhino)
    for (const squad of squadList) {
        if (!leaderInPhase(squad, phase)) continue;
        if (squad.rescoreCd > 0) {
            squad.rescoreCd--;
            if (squad.rescoreCd === 0) deps.rescoreDue(squad);
        }
    }
}
