/**
 * mobs/boxgen.ts — box/route cell generators (M4 WP2, design/07).
 * Pure geometry; plausibility validation and the build ledger live in
 * boxplan.ts. Cells carry a build-order field: 0 floor-ring → 1 walls →
 * 2 roof (exits sealed before the roof — the OUTLINE §4.3 rule).
 */
import type { Vec3 } from "../state/state.js";

export type BoxPattern = "cage" | "wall" | "dome";

/** One generated cell before material assignment (boxplan fills it in). */
export interface RawCell extends Vec3 {
    order: number;
}

/** Full cage: the 3×3×3 shell around the player's cell, center excluded. */
export function cageCells(player: Vec3): RawCell[] {
    const cells: RawCell[] = [];
    const px = Math.floor(player.x);
    const py = Math.floor(player.y);
    const pz = Math.floor(player.z);
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
                if (dx === 0 && dy === 0 && dz === 0) continue; // the player
                cells.push({ x: px + dx, y: py + dy, z: pz + dz, order: dy === -1 ? 0 : dy === 1 ? 2 : 1 });
            }
        }
    }
    return cells;
}

/** Wall-off-exit: the cage minus the columns on the open (natural-wall)
 * side — `openDirs` lists (dx,dz) offsets left unsealed. */
export function wallCells(player: Vec3, openDirs: Array<[number, number]>): RawCell[] {
    const open = new Set(openDirs.map(([dx, dz]) => `${dx},${dz}`));
    return cageCells(player).filter((c) => {
        if (c.order !== 1) return true; // floor + roof stay
        return !open.has(`${c.x - Math.floor(player.x)},${c.z - Math.floor(player.z)}`);
    });
}

/** Ceiling dome: the roof layer over a cave mouth (radius 2 at +2 up). */
export function domeCells(player: Vec3): RawCell[] {
    const cells: RawCell[] = [];
    const px = Math.floor(player.x);
    const py = Math.floor(player.y);
    const pz = Math.floor(player.z);
    for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
            if (Math.hypot(dx, dz) > 2.5) continue;
            cells.push({ x: px + dx, y: py + 2, z: pz + dz, order: 2 });
        }
    }
    return cells;
}

/** Builder route: a step pyramid from `from` toward `to`, stopping one
 * block short (the destination cell is the player's — never placed inside
 * a hitbox). ≤16 cells. */
export function routePyramid(from: Vec3, to: Vec3): RawCell[] {
    const cells: RawCell[] = [];
    let cx = Math.floor(from.x);
    let cy = Math.floor(from.y);
    let cz = Math.floor(from.z);
    const tx = Math.floor(to.x);
    const tz = Math.floor(to.z);
    const ty = Math.floor(to.y);
    let guard = 0;
    while ((Math.abs(tx - cx) > 1 || Math.abs(tz - cz) > 1) && cells.length < 16 && guard++ < 32) {
        const dx = Math.sign(tx - cx);
        const dz = Math.sign(tz - cz);
        if (dx !== 0) cx += dx;
        else if (dz !== 0) cz += dz;
        cy += Math.sign(ty - cy); // ramp ≤1 per step (stair, not wall)
        cells.push({ x: cx, y: cy, z: cz, order: 0 });
    }
    return cells;
}

/** Pattern generator dispatch (fluid-skip decided by the caller). */
export function patternCells(pattern: BoxPattern, player: Vec3, openDirs?: Array<[number, number]>): RawCell[] {
    if (pattern === "wall") return wallCells(player, openDirs ?? []);
    if (pattern === "dome") return domeCells(player);
    return cageCells(player);
}