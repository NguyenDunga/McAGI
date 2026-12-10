/**
 * ops-l5.ts — the M2/M3 half of the live ops seam (plans/M2 §ops, plans/M3).
 * Canary-proven surface (2026-12-10, zz-probe-m3): setSwellDir/getSwellDir,
 * setYaw/setPitch, getNbt/setNbt RMW (Fuse/powered), EntityType statics +
 * level.spawnEntity(type, plainFn) (Rhino coerces fn → Consumer; moveTo is
 * ambiguous — setX/Y/Z instead). Every op fail-open via guard(); fuse/fling
 * telemetry rides recordReply so /mcagi verify m3 sees it (±2t gate).
 */
import type { EntityOps } from "../primitives/_types.js";
import { DEFAULT_FUSE } from "../primitives/fuse.js";
import { currentTick } from "../tick/tick.js";
import { recordReply } from "../devops/capture.js";
import type { EntityHandle, LevelHandle, NbtWriter } from "./ops.js";

export interface OpsHelpers {
    guard(fn: () => void): void;
    mobEntity(uid: number): EntityHandle | undefined;
}

/** The spawned-arrow surface (AbstractArrow public per 18 §secondary). */
interface Projectile {
    setX(x: number): void;
    setY(y: number): void;
    setZ(z: number): void;
    getDeltaMovement(): { x: number; y: number; z: number; add(a: number, b: number, c: number): unknown };
    setDeltaMovement(v: unknown): void;
    setOwner(o: unknown): void;
}

declare var Java: { loadClass(fqn: string): any };

let arrowType: unknown = null;
function arrowEntityType(): unknown {
    if (arrowType === null) arrowType = Java.loadClass("net.minecraft.world.entity.EntityType").ARROW;
    return arrowType;
}

const fuseWatch = new Map<number, { primeTick: number; fuse: number }>();

/** Death hook (main.ts): a primed creeper dying = its fuse expired.
 * err = actual − predicted arrival tick; the M3 gate locks |err| ≤ 2t. */
export function noteFuseDeath(uid: number, tick: number): void {
    const w = fuseWatch.get(uid);
    if (w === undefined) return;
    fuseWatch.delete(uid);
    const predicted = w.primeTick + w.fuse;
    recordReply([
        "[mcagi] fling-arrival uid=" +
            String(uid) +
            " t=" +
            String(tick) +
            " err=" +
            String(tick - predicted) +
            "t predicted=" +
            String(predicted),
    ]);
}

/** setNbt read-modify-write (18 §2 NBT route); no-NBT ⇒ silent fail-open. */
function rmw(ent: EntityHandle, write: (tag: NbtWriter) => void): void {
    const get = ent.getNbt;
    const set = ent.setNbt;
    if (get === undefined || set === undefined) return;
    const tag = get.call(ent) as NbtWriter;
    write(tag);
    set.call(ent, tag);
}

export function extendL5Ops(live: EntityOps, h: OpsHelpers): EntityOps {
    live.shootArrow = (mobUid, from, v) =>
        h.guard(() => {
            const ent = h.mobEntity(mobUid);
            const lvl: LevelHandle | undefined = ent?.level;
            if (ent === undefined || lvl === undefined) return;
            lvl.spawnEntity(arrowEntityType(), (raw) => {
                const a = raw as Projectile;
                a.setX(from.x);
                a.setY(from.y);
                a.setZ(from.z);
                const d = a.getDeltaMovement(); // the M1 Vec3-instance trick
                d.add(v.x, v.y, v.z);
                a.setDeltaMovement(d);
                a.setOwner(ent);
            });
        });
    live.lookAt = (mobUid, yawDeg, pitchDeg) =>
        h.guard(() => {
            const ent = h.mobEntity(mobUid);
            if (ent === undefined) return;
            ent.setYaw?.(yawDeg);
            ent.setPitch?.(pitchDeg);
        });
    live.prime = (mobUid, fuseTicks) =>
        h.guard(() => {
            const ent = h.mobEntity(mobUid);
            if (ent === undefined) return;
            ent.setSwellDir?.(1); // vanilla hiss+flash (18 §2)
            if (fuseTicks !== DEFAULT_FUSE) rmw(ent, (tag) => tag.putShort("Fuse", fuseTicks));
            const t = currentTick();
            fuseWatch.set(mobUid, { primeTick: t, fuse: fuseTicks });
            recordReply(["[mcagi] fuse-prime uid=" + String(mobUid) + " t=" + String(t) + " fuse=" + String(fuseTicks)]);
        });
    live.defuse = (mobUid) =>
        h.guard(() => {
            const ent = h.mobEntity(mobUid);
            if (ent === undefined) return;
            ent.setSwellDir?.(0); // abortable fuse — the legitimate feint (15 §8)
            fuseWatch.delete(mobUid);
        });
    live.charge = (mobUid, on) =>
        h.guard(() => {
            const ent = h.mobEntity(mobUid);
            if (ent === undefined) return;
            rmw(ent, (tag) => tag.putBoolean("powered", on)); // NBT route (18 §2)
        });
    return live;
}