// actions.mjs — test-spawn macros + one-shot capture (design/20 §7).
// Thin sugar over vanilla commands; worlds persist between runs, hence
// `clearHostiles` exists (leftover mobs from prior runs form stray squads).
import { BOT_NAME } from "./paths.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function spawnMobs(session, mob, count = 1) {
    if (!mob) return "usage: spawn <mob> [count] — e.g. spawn zombie 6";
    const n = Math.max(1, Number(count) || 1);
    for (let i = 0; i < n; i++) {
        session.send(`execute at ${BOT_NAME} run summon minecraft:${mob} ~2 ~ ~`);
    }
    return `spawned ${n} ${mob} at the bot`;
}

export async function prep(session) {
    session.send("time set night");
    session.send("gamerule doMobSpawning false");
    session.send(`effect give ${BOT_NAME} minecraft:resistance 300 4`);
    return "prep: night · no natural spawns · bot resistance V for 5m";
}

export async function clearHostiles(session) {
    for (const m of ["zombie", "skeleton", "creeper", "spider", "enderman"]) {
        session.send(`kill @e[type=minecraft:${m}]`);
    }
    return "cleared leftover hostiles (worlds persist between runs)";
}

/** Run `cmd` through the bot source; collect chat replies for waitMs. */
export async function oneShot(session, cmd, waitMs = 2500) {
    const got = [];
    const off = session.onChat((m) => got.push(m));
    session.as(cmd);
    await sleep(waitMs);
    off();
    return got;
}