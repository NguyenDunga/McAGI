/**
 * mobs/reclaim.ts — enderman block pickup & reclamation (design/15 §4,
 * M4.5 WP3). The take-down answer: whitelist ∩ 4-block reach, ≤1 pickup per
 * 4t (rate law mirrors placement), ONE held block (vanilla truth), vanilla
 * sight-deterrence drop. A pickup IS `ops.clear(cell)` under the same 07
 * plausibility as a placement (R5 covers removal-by-enderman); the held
 * block rides a ledger here (buildledger's sibling — module state, reset
 * hook for tests). Stone-tier/unknown blocks are untouchable: obsidian
 * floors and treasure chests stay safe.
 */
import type { Vec3 } from "../state/state.js";
import type { BuildPort } from "./boxplan.js";

/** Pickup reach — same 4-block rule as placement (07 rule 1, 15 §4). */
export const PICKUP_REACH = 4;

/** Rate limit mirrors placement: ≤1 pickup per 4 ticks (15 §4). */
export const PICKUP_RATE_TICKS = 4;

/** Reclamation plans are bounded — siege tempo, never endless dismantling. */
export const RECLAIM_CAP = 8;

export interface HeldBlock {
    cell: Vec3;
    block: string;
    takenAt: number;
}

const held = new Map<number, HeldBlock>();
const lastTaken = new Map<number, number>();

/** Pickable? Whitelist ∩ reach — the ONLY two gates (15 §4). */
export function canPickup(from: Vec3, cell: Vec3, block: string | undefined, whitelist: ReadonlySet<string>): boolean {
    if (block === undefined || !whitelist.has(block)) return false;
    return Math.hypot(cell.x - from.x, cell.y - from.y, cell.z - from.z) <= PICKUP_REACH;
}

export function heldOf(uid: number): HeldBlock | null {
    return held.get(uid) ?? null;
}

/** Take a block into the held ledger. False when already carrying (one
 * block at a time — vanilla) or inside the rate window. The caller emits
 * ops.clear(cell) for exactly this tick's accepted pickup. */
export function take(uid: number, cell: Vec3, block: string, tick: number): boolean {
    if (held.has(uid)) return false;
    const last = lastTaken.get(uid) ?? -1e9;
    if (tick - last < PICKUP_RATE_TICKS) return false;
    lastTaken.set(uid, tick);
    held.set(uid, { cell: { ...cell }, block, takenAt: tick });
    return true;
}

/** Deterrence (player looks ⇒ drop where it stands, 15 §4) or plan end:
 * release the held block; the caller places it back (vanilla drop). */
export function dropHeld(uid: number): HeldBlock | null {
    const h = held.get(uid) ?? null;
    held.delete(uid);
    return h;
}

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Reclamation plan (15 §4): strip wall faces — nearest pickable cells
 * first (sorted, deterministic), whitelist-filtered through the port. The
 * house is stolen, not destroyed: cells feed the enderman's own plan. */
export function reclaimPlan(from: Vec3, wallCells: Vec3[], port: BuildPort): Array<{ cell: Vec3; block: string }> {
    const nearby = port.nearby(from, 8);
    const sorted = wallCells.slice().sort((a, b) => dist(from, a) - dist(from, b));
    const out: Array<{ cell: Vec3; block: string }> = [];
    for (const cell of sorted) {
        if (out.length >= RECLAIM_CAP) break;
        const id = nearby.get(`${cell.x},${cell.y},${cell.z}`);
        if (canPickup(from, cell, id, port.whitelist)) out.push({ cell: { ...cell }, block: id as string });
    }
    return out;
}

/** Test/isolation hook. */
export function resetReclaim(): void {
    held.clear();
    lastTaken.clear();
}