/**
 * mobs/spider.ts — flanker/wrapper behavior (mobs/spider.md, design/06).
 * Builds surround geometry by exploiting — never fighting — the vanilla
 * gaze-freeze. Wall-climb validation delegates to movement/climb (the
 * designed direction: mobs declare intent to the catalog; 09 layering).
 */
import type { Vec3 } from "../state/state.js";
import { wallClimbTarget as validateClimb } from "../movement/climb.js";
import type { MoveProbe } from "../movement/_types.js";
import type { MobBehavior } from "./_types.js";

/** Wrap orbit radius (05 `spider`: orbit inward at r=2). */
export const WRAP_RADIUS = 2;

/** Deterrence/freeze geometry — same law as enderman.observed (07 crosshair;
 * the spider variant checks the player's look vs the spider). */
export const FREEZE_DOT = 0.95;
export const FREEZE_RANGE = 16;

/** Angular slot in wrap geometry: n of `total`, evenly spread. Two spiders
 * land on opposite slots (0 and π) — the surround. */
export function orbitSlot(n: number, total: number): number {
    return (2 * Math.PI * n) / total;
}

/** World position of a wrap slot around `center` at radius r. */
export function slotPos(center: Vec3, angle: number, r = WRAP_RADIUS): Vec3 {
    return { x: center.x + Math.cos(angle) * r, y: center.y, z: center.z + Math.sin(angle) * r };
}

/** Gaze-frozen? The vanilla freeze is free — helpers gate on this. */
export function watched(spiderPos: Vec3, playerPos: Vec3, lookDir: Vec3): boolean {
    const dx = spiderPos.x - playerPos.x;
    const dy = spiderPos.y - playerPos.y;
    const dz = spiderPos.z - playerPos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > FREEZE_RANGE || d < 1e-9) return false;
    const lh = Math.hypot(lookDir.x, lookDir.y, lookDir.z);
    if (lh < 1e-9) return false;
    return (dx * lookDir.x + dy * lookDir.y + dz * lookDir.z) / (d * lh) > FREEZE_DOT;
}

/** No-op BY DESIGN (mobs/spider.md): the vanilla spider already freezes when
 * watched; the module only avoids fighting that. The empty body is the law. */
export function gazeLurk(): void {
    /* the vanilla freeze is a rhythm the strats exploit, never a conflict */
}

/** Validated climb target or null (freeze short-circuit + 8-block/fluid/
 * headroom validation inside movement/climb). */
export function wallClimbTarget(
    candidates: Vec3[],
    probe: MoveProbe,
    from: Vec3,
    isWatched: boolean,
): Vec3 | null {
    return validateClimb(candidates, probe, from, isWatched);
}

export const spiderBehavior: MobBehavior = {
    type: "spider",
    roles: ["flank"],
};