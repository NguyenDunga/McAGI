/**
 * world.ts — the world-read adapters the pure layers refuse to own
 * (main.md): removed-entity sweep, position-snapshot refresh at rescan
 * (law: never per-tick), and the M1 LOS flag sampling. Real sight-line
 * checks land with the primitives milestones.
 */
import { mobs, players, squads, type Uuid, type Vec3 } from "../state/state.js";
import { current } from "../config/config.js";
import { rescan } from "../brain/index.js";
import { posOf, unregisterMob } from "./registry.js";
import type { EntityHandle } from "./ops.js";

/** rescan + everything it wraps: sweep the gone, refresh pos, rescan,
 * then re-sample the LOS flag so dissolves/binds see fresh truth. */
export function rescanWithWorld(): void {
    const gone: Uuid[] = [];
    mobs.forEach((m, uuid) => {
        if ((m.entity as EntityHandle).isRemoved()) gone.push(uuid);
    }); // no iterator protocol (Rhino)
    for (const uuid of gone) unregisterMob(uuid);
    mobs.forEach((m) => {
        m.pos = posOf(m.entity as EntityHandle);
    });
    rescan(current);
    sampleLos();
}

/** M1 LOS adapter: seen ⇔ within 2× cohesionRadius of the squad's target. */
export function sampleLos(): void {
    const range = current.cohesionRadius * 2;
    mobs.forEach((m) => {
        const squad = squads.get(m.squadId);
        const t = squad?.target != null ? players.get(squad.target) : undefined;
        const d = t !== undefined ? dist(m.pos, t.pos) : Infinity;
        m.lastSeenTarget = d <= range;
    }); // no iterator protocol (Rhino)
}

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
