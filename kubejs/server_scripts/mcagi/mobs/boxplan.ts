/**
 * mobs/boxplan.ts — enderman build plans under 07 plausibility (M4 WP2).
 * Plans are pure cell lists; the in-flight build ledger lives HERE (the
 * skeleton-bursts precedent). The whitelist is INJECTED — the runtime
 * `minecraft:enderman_holdable` tag read (never frozen into config;
 * MC-155758 non-collidable filtering happens at the port).
 */
import type { Vec3 } from "../state/state.js";
import type { TerrainBonus } from "../state/state.js";
import { patternCells, routePyramid, type BoxPattern, type RawCell } from "./boxgen.js";

/** Placement rate limit: ≤1 per 4 ticks per enderman (07 rule 4). */
export const RATE_LIMIT_TICKS = 4;

/** Whitelist-material presence radius (07: within 16 of the enderman). */
export const MATERIAL_RANGE = 16;

/** First-cell reach: ≤4 blocks euclidean (07 rule 1); chains after. */
export const REACH = 4;

/** Suspension that breaks the step: >5s = 100 ticks (07 failure modes). */
export const SUSPEND_BREAK_TICKS = 100;

export interface PlanCell {
    pos: Vec3;
    block: string;
    fireAt: number;
    placed: boolean;
}

/** Input port shape (mirrors StepCtx.build — declared structurally, 11). */
export interface BuildPort {
    whitelist: ReadonlySet<string>;
    nearby(center: Vec3, radius: number): Map<string, string>;
}

const AIR = new Set(["", "minecraft:air", "air"]);

/** Pattern by terrain (07): fluids skip; cave ⇒ dome; cliff ⇒ wall; else cage. */
export function selectPattern(terrain: TerrainBonus, ceilingNear: boolean): BoxPattern | null {
    if (terrain.lavaNear > 0) return null; // fluids break shells — skip
    if (ceilingNear) return "dome";
    if (terrain.ledgeNear > 0) return "wall";
    return "cage";
}

/** Material for a cell: a whitelist block present within range (deterministic
 * pick — first sorted key). Null ⇒ the plan cannot be built here. */
function materialFor(nearby: Map<string, string>, whitelist: ReadonlySet<string>): string | null {
    for (const block of Array.from(nearby.values()).sort()) {
        if (!AIR.has(block) && whitelist.has(block)) return block;
    }
    return null;
}

/** Exported material pick — the seal/reclaim strats share the 07 whitelist
 * law through the same deterministic choice (M4.5). */
export function pickMaterial(nearby: Map<string, string>, whitelist: ReadonlySet<string>): string | null {
    return materialFor(nearby, whitelist);
}

function inPlayerHitbox(cell: Vec3, player: Vec3, height = 1.8): boolean {
    return Math.abs(cell.x + 0.5 - player.x) < 0.8 && Math.abs(cell.z + 0.5 - player.z) < 0.8 && cell.y >= player.y - 0.5 && cell.y < player.y + height;
}

/**
 * Validate + materialize generated cells (07 rules as pure predicates):
 * whitelist ∩ present-within-16 · air→whitelist adds only · first cell ≤4
 * of the enderman, later cells chain from placed cells · build order
 * non-decreasing · never inside the player hitbox. Unreachable cells are
 * SKIPPED (a hole beats no box); an empty result ⇒ null — the caller
 * degrades (never partial placement of an empty plan).
 */
function materialize(
    cells: RawCell[],
    player: Vec3,
    endermanPos: Vec3,
    port: BuildPort,
): PlanCell[] | null {
    const nearby = port.nearby(endermanPos, MATERIAL_RANGE);
    const material = materialFor(nearby, port.whitelist);
    if (material === null) return null; // whitelist-empty nearby ⇒ vanilla fallback
    const out: PlanCell[] = [];
    let lastOrder = -1;
    for (const c of cells) {
        if (c.order < lastOrder) return null; // build-order violation
        lastOrder = c.order;
        if (AIR.has(nearby.get(`${c.x},${c.y},${c.z}`) ?? "")) {
            const d = Math.hypot(c.x - endermanPos.x, c.y - endermanPos.y, c.z - endermanPos.z);
            // chain rule: ≤4 of the enderman, or adjacent to a placed cell
            const chained = out.some((p) => Math.hypot(p.pos.x - c.x, p.pos.y - c.y, p.pos.z - c.z) <= 1.01);
            if (d > REACH && !chained) continue; // unreachable, unchained — skip the cell
            if (inPlayerHitbox(c, player)) continue; // skip, never place inside
            out.push({ pos: { x: c.x, y: c.y, z: c.z }, block: material, fireAt: 0, placed: false });
        }
    }
    return out.length > 0 ? out : null;
}

/** Solo boxing plan: pattern cells around the player, validated. */
export function planBox(
    pattern: BoxPattern,
    player: Vec3,
    endermanPos: Vec3,
    port: BuildPort,
    openDirs?: Array<[number, number]>,
): PlanCell[] | null {
    return materialize(patternCells(pattern, player, openDirs), player, endermanPos, port);
}

/** Builder route (enderman_squad spine): step pyramid enderman→player. */
export function planRoute(endermanPos: Vec3, player: Vec3, port: BuildPort): PlanCell[] | null {
    return materialize(routePyramid(endermanPos, player), player, endermanPos, port);
}

/** Schedule: ≤1 placement per 4t per enderman (07 rule 4). */
export function schedule(cells: PlanCell[], startTick: number): PlanCell[] {
    return cells.map((c, i) => ({ ...c, fireAt: startTick + i * RATE_LIMIT_TICKS }));
}