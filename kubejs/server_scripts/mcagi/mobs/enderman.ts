/**
 * mobs/enderman.ts — utility/builder behavior (mobs/enderman.md, design/07).
 * Inert-by-law #2: NO velocity exports, no movement-kit calls — enderman
 * repositioning is vanilla teleport only (09). Plans reach the world through
 * ops.place/ops.clear under boxplan plausibility, never through motion.
 */
import type { Vec3 } from "../state/state.js";
import type { MobBehavior } from "./_types.js";
import type { BuildPort } from "./boxplan.js";

/** Deterrence geometry (07): crosshair dot > 0.95 within 16. */
export const WATCH_DOT = 0.95;
export const WATCH_RANGE = 16;

/** Is the player looking at this enderman? Pure dot-product + range. */
export function observed(endermanPos: Vec3, playerPos: Vec3, lookDir: Vec3): boolean {
    const dx = endermanPos.x - playerPos.x;
    const dy = endermanPos.y - playerPos.y;
    const dz = endermanPos.z - playerPos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > WATCH_RANGE || d < 1e-9) return false;
    const lh = Math.hypot(lookDir.x, lookDir.y, lookDir.z);
    if (lh < 1e-9) return false;
    return (dx * lookDir.x + dy * lookDir.y + dz * lookDir.z) / (d * lh) > WATCH_DOT;
}

/** Placed-count drop (player mining through) ⇒ pattern switch / abort (07). */
export function minedThrough(before: number, now: number): boolean {
    return now < before;
}

/** Cover-assist planner (design/10 — tag-state triggering is M5): up to 2
 * whitelist blocks between shooter and player, on the shot lane. */
export function coverAssistPlan(shooter: Vec3, player: Vec3, port: BuildPort, maxCells = 2): Vec3[] {
    const nearby = port.nearby(player, 16);
    const out: Vec3[] = [];
    for (const t of [0.4, 0.6]) {
        if (out.length >= maxCells) break;
        const cell = {
            x: Math.floor(player.x + (shooter.x - player.x) * t),
            y: Math.floor(player.y + 1),
            z: Math.floor(player.z + (shooter.z - player.z) * t),
        };
        const current = nearby.get(`${cell.x},${cell.y},${cell.z}`) ?? "";
        if (current !== "" && current !== "minecraft:air") continue; // not air
        const material = Array.from(nearby.values())
            .sort()
            .find((b) => b !== "" && b !== "minecraft:air" && port.whitelist.has(b));
        if (material === undefined) break; // whitelist empty ⇒ duel proceeds
        out.push(cell);
    }
    return out;
}

export const endermanBehavior: MobBehavior = {
    type: "enderman",
    roles: ["utility"],
    // No onLock/onStep: strats drive the build through the boxplan ledger;
    // registry shape is real (M2/M3 precedent). Deterrence is step-side.
};