/**
 * terrain/structure.ts — StructureProbe reads (design/15 §1, M4.5 WP1).
 * The squad finally sees buildings: wall faces, roof, door gaps, and what
 * an explosion would actually remove. Pure over the injected TerrainProbe,
 * shares the scan budget (never mid-step). Unknown block ids count as NOT
 * soft — conservative: the ladder routes around stone instead of wasting
 * fuses (15 §1 wastedFuses). Fixed iteration order, no RNG.
 */
import { SOFT_BLOCKS } from "../config/config.js";
import type { StructureProbe, Vec3 } from "../state/state.js";
import type { BlockSample, TerrainProbe } from "./_types.js";
import type { Budget } from "./terms.js";

/** The four cardinal wall faces — deterministic, budget-friendly. */
const DIRS: ReadonlyArray<readonly [number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
];

/** Door-cell cap (15 §1: ≤6 entrances/exits). */
export const DOOR_CAP = 6;

/** Blast-soft classification (15 §1): known id on the config table only. */
export function isSoftBlock(id: string | undefined): boolean {
    return id !== undefined && SOFT_BLOCKS.includes(id);
}

/** Spend one probe unless the budget is exhausted (terms.ts law, local copy
 * — the shared `spend` stays private there). */
function spend(probe: TerrainProbe, budget: Budget, x: number, y: number, z: number): BlockSample | null {
    if (budget.left <= 0) return null;
    budget.left--;
    return probe.blockAt(x, y, z);
}

function solid(s: BlockSample | null): boolean {
    return s !== null && s.solid;
}

/**
 * One structure read (≤16 probes: 4 faces × 3 + roof 2 + pillar 2).
 * `originY` (squad centroid) enables the pit read; absent ⇒ never pit.
 */
export function scanStructure(probe: TerrainProbe, budget: Budget, target: Vec3, originY?: number): StructureProbe {
    const tx = Math.round(target.x);
    const tz = Math.round(target.z);
    const y = Math.round(target.y);
    let wallFaces = 0;
    let breachable = false;
    let thickWalls = false;
    const doorCells: Vec3[] = [];
    const faceDirs: Array<readonly [number, number]> = [];
    for (const [dx, dz] of DIRS) {
        const near = spend(probe, budget, tx + dx, y, tz + dz);
        const mid = spend(probe, budget, tx + 2 * dx, y, tz + 2 * dz);
        const lintel = spend(probe, budget, tx + 2 * dx, y + 1, tz + 2 * dz);
        if (solid(near) || solid(mid)) {
            wallFaces++;
            faceDirs.push([dx, dz]);
        }
        if (solid(near) && solid(mid)) thickWalls = true;
        for (const s of [near, mid, lintel]) {
            if (solid(s) && isSoftBlock(s?.id)) breachable = true;
        }
        // a "door" is just an air gap under a lintel, in a wall face (15 §1)
        if (mid !== null && !mid.solid && solid(lintel) && doorCells.length < DOOR_CAP) {
            doorCells.push({ x: tx + 2 * dx, y, z: tz + 2 * dz });
        }
    }
    let roofAbove = false;
    for (const h of [3, 4]) {
        if (solid(spend(probe, budget, tx, y + h, tz))) {
            roofAbove = true;
            break;
        }
    }
    // tower: stand point on a pillar — ground under the feet, air beside them
    let pillar = false;
    if (wallFaces <= 1 && !roofAbove) {
        const ground = spend(probe, budget, tx, y - 1, tz);
        const beside = spend(probe, budget, tx + 1, y - 1, tz);
        pillar = solid(ground) && beside !== null && !beside.solid;
    }
    let kind: StructureProbe["kind"] = "open";
    if (originY !== undefined && originY - y >= 3) kind = "pit";
    else if (pillar) kind = "tower";
    else if (wallFaces >= 3) kind = roofAbove ? "house" : "natural";
    return { kind, wallFaces, roofAbove, doorCells, breachable, thickWalls, faceDirs };
}