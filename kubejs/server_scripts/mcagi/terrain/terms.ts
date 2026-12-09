/**
 * terrain/terms.ts — per-term pure scanners (terrain.plan.md, M3 WP2).
 * Each term spends from a shared budget and degrades to 0 when it runs out
 * (fail-open). Deterministic: fixed iteration order, no RNG.
 */
import type { Vec3 } from "../state/state.js";
import type { BlockSample, TerrainProbe } from "./_types.js";

/** Shared probe budget — `left` decrements per blockAt, never below 0. */
export interface Budget {
    left: number;
}

/** Ring sampling for lava/ledge: 6 bearings × 2 radii = 12 columns. */
export const RING_DIRS: ReadonlyArray<readonly [number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, -1],
];
export const RING_RADII: readonly number[] = [4, 6];

/** Spend one probe unless the budget is exhausted. */
function spend(probe: TerrainProbe, budget: Budget, x: number, y: number, z: number): BlockSample | null {
    if (budget.left <= 0) return null;
    budget.left--;
    return probe.blockAt(x, y, z);
}

/**
 * lavaNear / ledgeNear (≤24 probes): per ring column, probe the ground cell
 * one below target level; lava there counts. A solid ground cell with an
 * explicitly-air cell 3 below it counts as a ledge (drop ≥ 3 approximation —
 * StructureProbe sharpens this in M4.5).
 */
export function scanRing(
    probe: TerrainProbe,
    budget: Budget,
    target: Vec3,
): { lavaNear: number; ledgeNear: number } {
    let lavaNear = 0;
    let ledgeNear = 0;
    for (const [dx, dz] of RING_DIRS) {
        for (const r of RING_RADII) {
            const gx = Math.round(target.x + r * dx);
            const gz = Math.round(target.z + r * dz);
            const ground = spend(probe, budget, gx, Math.round(target.y) - 1, gz);
            if (!ground) continue;
            if (ground.lava) {
                lavaNear++;
                continue;
            }
            if (ground.solid) {
                const below = spend(probe, budget, gx, Math.round(target.y) - 4, gz);
                if (below && !below.solid) ledgeNear++;
            }
        }
    }
    return { lavaNear, ledgeNear };
}

/**
 * openSky / enclosed (≤8 probes): column above the target, y+1..y+8.
 * First solid = ceiling height. openSky = no ceiling within 8; enclosed =
 * ceiling at ≤ 6 (cave-like). Budget exhaustion ⇒ both 0 (fail-open).
 */
export function scanColumn(
    probe: TerrainProbe,
    budget: Budget,
    target: Vec3,
): { openSky: number; enclosed: number } {
    const base = Math.round(target.y);
    let sampled = 0;
    let ceiling = 0;
    for (let h = 1; h <= 8 && budget.left > 0; h++) {
        const s = spend(probe, budget, Math.round(target.x), base + h, Math.round(target.z));
        if (s === null) continue; // probe failure — keep scanning, count nothing
        sampled++;
        if (s.solid) {
            ceiling = h;
            break;
        }
    }
    if (sampled === 0) return { openSky: 0, enclosed: 0 };
    if (ceiling === 0) return { openSky: 1, enclosed: 0 };
    return { openSky: 0, enclosed: ceiling <= 6 ? 1 : 0 };
}

/**
 * coverInLane (remaining budget): ray-march target → each ranged member,
 * counting solid blocks strictly between. Endpoints excluded; samples per
 * lane capped at 8; the shared budget caps the total (fail-open).
 */
export function scanLane(probe: TerrainProbe, budget: Budget, target: Vec3, ranged: readonly Vec3[]): number {
    let cover = 0;
    for (const m of ranged) {
        const dx = m.x - target.x;
        const dy = m.y - target.y;
        const dz = m.z - target.z;
        const dist = Math.hypot(dx, dy, dz);
        const steps = Math.min(8, Math.ceil(dist));
        for (let i = 1; i < steps; i++) {
            if (budget.left <= 0) return cover;
            const t = i / steps;
            const s = spend(
                probe,
                budget,
                Math.round(target.x + dx * t),
                Math.round(target.y + dy * t),
                Math.round(target.z + dz * t),
            );
            if (s && s.solid) cover++;
        }
    }
    return cover;
}

/** crowd: players within 8 of the target — state input, zero probes. */
export function countCrowd(target: Vec3, players: readonly Vec3[]): number {
    let n = 0;
    for (const p of players) {
        if (Math.hypot(p.x - target.x, p.y - target.y, p.z - target.z) <= 8) n++;
    }
    return n;
}