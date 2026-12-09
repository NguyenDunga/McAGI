/**
 * mobs/buildledger.ts — in-flight enderman build state (M4 WP2). The
 * skeleton-bursts precedent: module state keyed by mob uid, reset hook for
 * tests. `takeDue` releases at most ONE cell per call — the fireAt schedule
 * (≥4t apart) plus one-per-phase keeps the 07 rate limit honest even after
 * a gaze suspension delays the build.
 */
import type { PlanCell } from "./boxplan.js";

export interface BuildOwner {
    type: string;
    squadId: number;
}

interface Build {
    cells: PlanCell[];
    /** placement ledger — the teardown source (exact reverse, M4 gate) */
    placedCells: PlanCell[];
    /** consecutive gaze-suspended ticks (07: >5s breaks the step) */
    suspended: number;
    /** who owns it — the dead-member teardown fallback's lookup key */
    owner?: BuildOwner;
}

const builds = new Map<number, Build>();

export function startBuild(uid: number, cells: PlanCell[], owner?: BuildOwner): void {
    builds.set(uid, { cells, placedCells: [], suspended: 0, owner });
}

/** Lookup by owner — the onExit fallback when the builder already died
 * (the member is gone from state, but the build must still reverse). */
export function findBuildUid(owner: BuildOwner): number | null {
    const entries: [number, Build][] = [];
    builds.forEach((b, uid) => entries.push([uid, b])); // no iterator protocol (Rhino)
    for (const [uid, b] of entries) {
        if (b.owner && b.owner.type === owner.type && b.owner.squadId === owner.squadId) return uid;
    }
    return null;
}

/** The earliest due, unplaced cell — or null (waiting / done / no build).
 * Releasing marks it placed: the caller emits ops.place for exactly this. */
export function takeDue(uid: number, tick: number): PlanCell | null {
    const build = builds.get(uid);
    if (!build) return null;
    const cell = build.cells.find((c) => !c.placed && c.fireAt <= tick);
    if (!cell) return null;
    cell.placed = true;
    build.placedCells.push(cell);
    return cell;
}

export function buildDone(uid: number): boolean {
    const build = builds.get(uid);
    return build !== undefined && build.cells.every((c) => c.placed);
}

/** Placed-cell count — the mined-through detector's input (07 failure). */
export function placedCount(uid: number): number {
    return builds.get(uid)?.placedCells.length ?? 0;
}

/** Exact reverse of the placement ledger — onExit teardown (M4 gate law:
 * every build order reverses exactly; 12/14). */
export function teardownOrder(uid: number): PlanCell[] {
    return (builds.get(uid)?.placedCells ?? []).slice().reverse();
}

export function dropBuild(uid: number): void {
    builds.delete(uid);
}

/** Gaze-suspension accounting (07 deterrence): consecutive suspended ticks;
 * any placement resets the count. >100t (5s) breaks the strat step. */
export function noteSuspended(uid: number): number {
    const b = builds.get(uid);
    if (!b) return 0;
    b.suspended++;
    return b.suspended;
}

export function noteActive(uid: number): void {
    const b = builds.get(uid);
    if (b) b.suspended = 0;
}

export function suspensionBroken(uid: number, limitTicks: number): boolean {
    return (builds.get(uid)?.suspended ?? 0) > limitTicks;
}

export function resetBuilds(): void {
    builds.clear();
}