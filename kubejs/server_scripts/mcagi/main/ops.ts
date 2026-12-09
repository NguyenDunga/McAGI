/**
 * ops.ts — the live EntityOps seam (design/03; main.md). The ONLY place
 * cached entity refs are resolved for execution; every op is fail-open
 * (design/14) — a bad write logs and never breaks the brain loop.
 *
 * M1 scope: setTarget / setMotion / jump live (canary-proven surface,
 * DUMPED-AGAINST.md). M2–M4 own the rest — shootArrow/lookAt/L5/build ops
 * stay no-ops until their milestones land.
 */
import { NULL_OPS, type EntityOps } from "../primitives/_types.js";
import type { Uuid } from "../state/state.js";

/** Minimal structural view of a server entity — the only shape main.ts and
 * the ops seam assume. Cast at the KubeJS boundary; never verified here. */
export interface EntityHandle {
    getType(): unknown;
    getUuid(): { toString(): string };
    isBaby?(): boolean;
    getX(): number;
    getY(): number;
    getZ(): number;
    isRemoved(): boolean;
    setTarget(target: unknown): void;
    setDeltaMovement(x: number, y: number, z: number): void;
    getDeltaMovement(): { x: number; y: number; z: number };
    discard(): void;
}

const mobEnts = new Map<number, EntityHandle>();
const playerEnts = new Map<Uuid, EntityHandle>();

export function bindMob(uid: number, entity: EntityHandle): void {
    mobEnts.set(uid, entity);
}
export function releaseMob(uid: number): void {
    mobEnts.delete(uid);
}
export function bindPlayer(id: Uuid, entity: EntityHandle): void {
    playerEnts.set(id, entity);
}
export function releasePlayer(id: Uuid): void {
    playerEnts.delete(id);
}
export function playerEntityOf(id: Uuid): EntityHandle | undefined {
    return playerEnts.get(id);
}

function guard(fn: () => void): void {
    try {
        fn();
    } catch (err) {
        // one arg only — KubeJS ConsoleJS.error(string) rejects (string, object)
        console.error("[mcagi] op failed (fail-open): " + String(err));
    }
}

/** Live ops over the uid/id → entity maps; NULL for everything M1 doesn't own. */
export function buildOps(): EntityOps {
    const live: EntityOps = { ...NULL_OPS };
    live.setTarget = (mobUid, targetPlayerId) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) {
                ent.setTarget(targetPlayerId !== null ? (playerEnts.get(targetPlayerId) ?? null) : null);
            }
        });
    live.setMotion = (mobUid, v) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) ent.setDeltaMovement(v.x, v.y, v.z);
        });
    live.jump = (mobUid, power) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) {
                const m = ent.getDeltaMovement();
                ent.setDeltaMovement(m.x, power, m.z);
            }
        });
    return live;
}