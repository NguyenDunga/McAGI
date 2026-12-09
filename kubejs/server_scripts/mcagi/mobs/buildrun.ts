/**
 * mobs/buildrun.ts — enderman build runtime (M4 WP2). The one place a strat
 * touches an in-progress build: ledger + 07 deterrence in a single per-phase
 * call. Rate limit, suspension accounting, and the teardown reverse stay
 * here — strats never call takeDue/ops.place directly.
 */
import type { EntityOps } from "../primitives/_types.js";
import type { MobState, PlayerState } from "../state/state.js";
import {
    buildDone,
    dropBuild,
    findBuildUid,
    noteActive,
    noteSuspended,
    suspensionBroken,
    takeDue,
    teardownOrder,
} from "./buildledger.js";
import { SUSPEND_BREAK_TICKS } from "./boxplan.js";
import { observed } from "./enderman.js";

export type BuildPhase = "placed" | "suspended" | "idle" | "done";

/** One brain phase of building: deterrence gate first (a watched enderman
 * places NOTHING), then at most one due cell. */
export function buildPhase(ops: EntityOps, enderman: MobState, target: PlayerState, tick: number): BuildPhase {
    if (observed(enderman.pos, target.pos, target.lookDir)) {
        noteSuspended(enderman.uid);
        return "suspended";
    }
    const cell = takeDue(enderman.uid, tick);
    if (!cell) return buildDone(enderman.uid) ? "done" : "idle";
    noteActive(enderman.uid);
    ops.place(enderman.uid, cell.pos, cell.block);
    return "placed";
}

/** Suspension >5s (100t) breaks the step (07 failure modes). */
export function suspendBroken(uid: number): boolean {
    return suspensionBroken(uid, SUSPEND_BREAK_TICKS);
}

/** Exact-reverse teardown — onExit path only (M4 gate law). */
export function teardown(ops: EntityOps, uid: number): void {
    for (const cell of teardownOrder(uid)) ops.clear(uid, cell.pos);
}

/** Dead-builder fallback (M4 gate law): when onExit's member lookup fails
 * because the enderman died mid-build, find the build by squad + type and
 * reverse it exactly — builds never outlive their squad's exit. */
export function teardownSquadBuild(ops: EntityOps, squadId: number): void {
    const uid = findBuildUid({ type: "enderman", squadId });
    if (uid === null) return;
    teardown(ops, uid);
    dropBuild(uid);
}