/**
 * registry.ts — join/leave registration adapters (main.md). The only place
 * KubeJS entities become `MobState`/`PlayerState` entries: uid + variant +
 * position snapshot at join, entity refs handed to the ops seam, clean
 * removal at death/quit. No logic beyond the 5-type filter.
 */
import {
    allocUid,
    mobs,
    players,
    type MobState,
    type PlayerState,
    type Uuid,
    type Vec3,
} from "../state/state.js";
import { bindMob, bindPlayer, releaseMob, releasePlayer, type EntityHandle } from "./ops.js";

const HOSTILE = new Set(["zombie", "skeleton", "creeper", "spider", "enderman"]);

export function posOf(e: EntityHandle): Vec3 {
    return { x: e.getX(), y: e.getY(), z: e.getZ() };
}

export function uuidOf(e: EntityHandle): Uuid {
    return String(e.getUuid());
}

/** "minecraft:zombie" → "zombie"; anything else ⇒ "" (never registered). */
export function shortType(e: EntityHandle): string {
    const raw = String(e.getType());
    const name = raw.includes(":") ? raw.slice(raw.indexOf(":") + 1) : raw;
    return HOSTILE.has(name) ? name : "";
}

export function registerMob(entity: EntityHandle): void {
    const type = shortType(entity);
    if (type === "") return;
    const uuid = uuidOf(entity);
    if (mobs.has(uuid)) return; // chunk-reload re-fire keeps first registration
    const baby = typeof entity.isBaby === "function" && entity.isBaby();
    const mob: MobState = {
        uid: allocUid(),
        type,
        entity,
        variant: baby ? "baby" : "",
        pos: posOf(entity),
        squadId: -1,
        role: null,
        techCd: new Map(),
        busy: false,
        busySinceTick: 0,
        lastSeenTarget: false,
        assignee: null,
    };
    mobs.set(uuid, mob);
    bindMob(mob.uid, entity);
}

export function unregisterMob(uuid: Uuid): void {
    const m = mobs.get(uuid);
    if (m !== undefined) {
        releaseMob(m.uid);
        mobs.delete(uuid);
    }
}

export function registerPlayer(entity: EntityHandle): void {
    const uuid = uuidOf(entity);
    if (players.has(uuid)) return;
    const p: PlayerState = {
        id: uuid,
        pos: posOf(entity),
        prevPos: posOf(entity),
        velocity: { x: 0, y: 0, z: 0 },
        group: -1,
        heldItem: null,
        knockbackRes: 0,
        lookDir: { x: 0, y: 0, z: 1 },
    };
    players.set(uuid, p);
    bindPlayer(uuid, entity);
}

export function unregisterPlayer(uuid: Uuid): void {
    releasePlayer(uuid);
    players.delete(uuid);
}
