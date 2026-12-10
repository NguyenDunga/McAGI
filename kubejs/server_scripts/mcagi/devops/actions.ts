/**
 * actions.ts — pure test-spawn / arena-prep command plans (design/20 §6).
 * Returns vanilla command strings carrying a `{player}` placeholder; the
 * wiring (main/chat.ts) substitutes the calling player's name and executes
 * them through the server. Plans are data — nothing here touches the game.
 * These are operator/arena macros, never brain logic: summon and
 * effect-on-the-player are test-harness verbs the retired CLI also used;
 * the brain-only doctrine (never mob stats/effects/inventory) is untouched.
 */

export const HOSTILE_MOBS = ["zombie", "skeleton", "creeper", "spider", "enderman"];

export function isHostileMob(name: string): boolean {
    return HOSTILE_MOBS.indexOf(name) >= 0;
}

/** Summon n of a mob around the caller — capped, one command per mob. */
export function spawnPlan(mob: string, count: number): string[] {
    const n = Math.max(1, Math.min(32, Math.floor(count)));
    const cmds: string[] = [];
    for (let i = 0; i < n; i++) cmds.push(`execute at {player} run summon minecraft:${mob} ~2 ~ ~`);
    return cmds;
}

/** Arena prep: night · no natural spawns · the caller tanking for 5 minutes. */
export function prepPlan(): string[] {
    return [
        "time set night",
        "gamerule doMobSpawning false",
        "effect give {player} minecraft:resistance 300 4",
    ];
}

/** Clear leftover hostiles — worlds persist between runs, strays form squads. */
export function clearPlan(): string[] {
    return HOSTILE_MOBS.map((m) => `kill @e[type=minecraft:${m}]`);
}

/** Substitute the `{player}` placeholder with the caller's name. */
export function resolvePlayer(cmds: string[], player: string): string[] {
    return cmds.map((c) => c.split("{player}").join(player));
}
