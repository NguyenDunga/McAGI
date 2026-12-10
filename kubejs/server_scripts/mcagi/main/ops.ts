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
import { recordError } from "../devops/capture.js";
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
    // 1.21.1 has ONLY the Vec3 overload — (double,double,double) was removed
    // (typings dump + live proof). Rhino can't build a Vec3 from JS (statics
    // don't resolve on Java.loadClass) — so we SET via the entity's own
    // Vec3 instance: cur.add(v.x-cur.x, …) yields exactly (v.x, v.y, v.z).
    setDeltaMovement(v: unknown): void;
    /** A real Vec3 — instance methods (add/scale/…) are callable in Rhino. */
    getDeltaMovement(): {
        x: number;
        y: number;
        z: number;
        add(x: number, y: number, z: number): unknown;
    };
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
        const line = "[mcagi] op failed (fail-open): " + String(err);
        console.error(line);
        recordError(line); // → /mcagi errors (design/20)
    }
}

/** Live ops over the uid/id → entity maps; NULL for everything M1 doesn't own. */
export function buildOps(): EntityOps {
    const live: EntityOps = { ...NULL_OPS };
    live.setTarget = (mobUid, targetPlayerId) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) {
                ent.setTarget(
                    targetPlayerId !== null ? (playerEnts.get(targetPlayerId) ?? null) : null,
                );
            }
        });
    const setMotionVec = (ent: EntityHandle, x: number, y: number, z: number): void => {
        const cur = ent.getDeltaMovement(); // a real Vec3 instance
        ent.setDeltaMovement(cur.add(x - cur.x, y - cur.y, z - cur.z));
    };
    live.setMotion = (mobUid, v) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) setMotionVec(ent, v.x, v.y, v.z);
        });
    live.jump = (mobUid, power) =>
        guard(() => {
            const ent = mobEnts.get(mobUid);
            if (ent !== undefined) setMotionVec(ent, 0, power, 0);
        });
    return live;
}
