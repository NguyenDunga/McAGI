/**
 * ops.ts — the live EntityOps seam (design/03; main.md). The ONLY place
 * cached entity refs are resolved for execution; every op is fail-open
 * (design/14) — a bad write logs and never breaks the brain loop.
 *
 * M1: setTarget/setMotion/jump. M2–M3 (2026-12-10, canary-proven):
 * shootArrow/lookAt/prime/defuse/charge via ops-l5.ts; M4 build ops stay
 * NULL until their milestone lands.
 */
import { NULL_OPS, type EntityOps } from "../primitives/_types.js";
import { recordError } from "../devops/capture.js";
import { extendL5Ops } from "./ops-l5.js";
import type { Uuid } from "../state/state.js";
import type { EntityHandle, LevelHandle, MinecraftServerLike, NbtWriter } from "./ops-handles.js";

export type { EntityHandle, LevelHandle, MinecraftServerLike, NbtWriter } from "./ops-handles.js";

const mobEnts = new Map<number, EntityHandle>();
const playerEnts = new Map<Uuid, EntityHandle>();

export function mobEntity(uid: number): EntityHandle | undefined {
    return mobEnts.get(uid);
}

/** Any bound entity's level (mob first, then player) — the ops/probe/command
 * seam's level source: this KubeJS build injects no `Server` global
 * (canary-proven); the level wrapper carries getBlock/spawnEntity/self. */
export function anyBoundLevel(): LevelHandle | null {
    let lvl: LevelHandle | null = null;
    mobEnts.forEach((e) => {
        if (lvl === null && e.level !== undefined) lvl = e.level ?? null;
    });
    if (lvl !== null) return lvl;
    playerEnts.forEach((e) => {
        if (lvl === null && e.level !== undefined) lvl = e.level ?? null;
    });
    return lvl;
}

/** Run a vanilla command as the SERVER CONSOLE (permission 4). The level
 * wrapper's own runCommand executes as each player (permission 0) — useless
 * for time/gamerule/kill/summon/tellraw — so we unwrap to the raw server:
 * `level.self().getServer().getCommands().performPrefixedCommand(
 * createCommandSourceStack(), cmd)` (canary-proven 2026-12-10). */
export function runServerCommand(cmd: string): void {
    const lvl = anyBoundLevel();
    if (lvl === null) throw new Error("no bound level — no entity joined?");
    const srv = lvl.self().getServer();
    srv.getCommands().performPrefixedCommand(srv.createCommandSourceStack(), cmd);
}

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
    return extendL5Ops(live, { guard, mobEntity });
}
