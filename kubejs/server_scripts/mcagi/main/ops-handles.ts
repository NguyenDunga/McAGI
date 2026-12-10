/**
 * ops-handles.ts — the structural handle types of the ops/probe seam
 * (main.md). Cast at the KubeJS boundary; never verified here. Split out
 * of ops.ts to keep the seam file under the size rule.
 */

/** Minimal structural view of a server entity — the only shape main.ts and
 * the ops seam assume. */
export interface EntityHandle {
    getType(): unknown;
    getUuid(): { toString(): string };
    isBaby?(): boolean;
    getX(): number;
    getY(): number;
    getZ(): number;
    isRemoved(): boolean;
    setTarget(target: unknown): void;
    // 1.21.1: ONLY the Vec3 overload; Rhino can't build one from JS —
    // SET via the entity's own Vec3 instance (cur.add(...) — M1-proven).
    setDeltaMovement(v: unknown): void;
    /** A real Vec3 — instance methods (add/scale/…) are callable in Rhino. */
    getDeltaMovement(): {
        x: number;
        y: number;
        z: number;
        add(x: number, y: number, z: number): unknown;
    };
    discard(): void;
    /** M2/M3 surface (canary-proven 2026-12-10) — optional per type. */
    setSwellDir?(dir: number): void;
    setYaw?(deg: number): void;
    setPitch?(deg: number): void;
    getNbt?(): NbtWriter;
    setNbt?(tag: NbtWriter): void;
    level?: LevelHandle;
}

/** NBT compound writer subset (setNbt RMW route — 18 §2: Fuse/powered). */
export interface NbtWriter {
    putShort(key: string, value: number): void;
    putBoolean(key: string, value: boolean): void;
}

/** Raw MinecraftServer surface (via `level.self().getServer()`) — the
 * permission-4 console route: `getCommands().performPrefixedCommand(
 * createCommandSourceStack(), cmd)`. Canary-proven 2026-12-10. */
export interface MinecraftServerLike {
    getCommands(): { performPrefixedCommand(source: unknown, cmd: string): void };
    createCommandSourceStack(): unknown;
}

/** The KubeJS level wrapper surface the ops/probe seam uses. `self()`
 * unwraps to the raw ServerLevel — the only route to getServer() (the
 * wrapper strips kjs$ methods and blocks getClass). */
export interface LevelHandle {
    getBlock(x: number, y: number, z: number): unknown;
    spawnEntity(type: unknown, configure: (entity: unknown) => void): void;
    self(): { getServer(): MinecraftServerLike };
}