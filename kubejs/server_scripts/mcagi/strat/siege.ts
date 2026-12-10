/**
 * strat/siege.ts — pure siege helpers (design/15 §2/§6, M4.5 WP4).
 * Anti-camp ladder rung choice + breach geometry over the CACHED
 * StructureProbe — never rescans in a step (law). "Waiting is never a
 * strat": the ladder always resolves to a rung when a structure exists.
 */
import type { StructureProbe, Vec3 } from "../state/state.js";

export type LadderRung = "breach" | "plunge" | "seal" | "bait";

/**
 * Ladder rung (15 §6): breach when the walls actually blast; plunge when
 * fire covers; seal when there are doors to take away; bait only when
 * nothing structural remains to resolve.
 */
export function ladderRung(s: StructureProbe | null, reachCls: string | null): LadderRung {
    if (s === null) return "bait"; // no structure read — pressure as usual
    if ((s.kind === "house" || s.kind === "tower" || s.kind === "pit") && s.breachable) return "breach";
    if (reachCls === "plunge") return "plunge";
    if (s.doorCells.length > 0) return "seal";
    return "bait";
}

/** Directed-breach aim: the first solid face cell adjacent to the target.
 * Null with no face read — callers fall back to body aim, never fire blind. */
export function faceAim(target: Vec3, s: StructureProbe | null): Vec3 | null {
    const d = faceDir(s, 0);
    if (d === null) return null;
    return { x: Math.round(target.x) + d[0], y: Math.round(target.y), z: Math.round(target.z) + d[1] };
}

/** The opposite face — chain breach second lane / No Safe Side pair. */
export function oppositeFaceAim(target: Vec3, s: StructureProbe | null): Vec3 | null {
    const d = faceDir(s, 1) ?? faceDir(s, 0);
    if (d === null) return null;
    return { x: Math.round(target.x) - d[0], y: Math.round(target.y), z: Math.round(target.z) - d[1] };
}

function faceDir(s: StructureProbe | null, i: number): readonly [number, number] | null {
    if (s === null || s.faceDirs.length <= i) return null;
    return s.faceDirs[i] as readonly [number, number];
}

/** Seal targets: the door cells (empty ⇒ the seal rung SKIPS — 16 test). */
export function sealCells(s: StructureProbe | null): Vec3[] {
    return s === null ? [] : s.doorCells.slice();
}

/** Wrap/funnel center: a breach mouth (open door cell) when one exists —
 * the fuse sits where the player must run (16 spider_creeper upgrade). */
export function funnelCenter(target: Vec3, s: StructureProbe | null): Vec3 {
    const d = s !== null && s.doorCells.length > 0 ? s.doorCells[0] : undefined;
    return d !== undefined ? { ...d } : { x: target.x, y: target.y, z: target.z };
}