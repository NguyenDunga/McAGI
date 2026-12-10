// m1.mjs — M1 real-player acceptance walk (migrated from scripts/bot-run.mjs).
// Proves live what vitest cannot: real PlayerEvents.loggedIn, squads formed
// around a genuine position, strat commit, chat broadcast delivery, ops-seam
// cleanliness, and clean dissolve. Times are seconds after bot spawn.
export const name = "m1";

export const steps = [
    { t: 2, send: "time set night" },
    { t: 2, send: "gamerule doMobSpawning false" },
    // worlds persist between runs — clear leftover hostiles from prior runs
    { t: 2, send: "kill @e[type=minecraft:zombie]" },
    { t: 2, send: "kill @e[type=minecraft:skeleton]" },
    { t: 2, send: "effect give mcagi-bot minecraft:resistance 300 4" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 10, send: "mcagi dump" }, // console source: squads around the real player
    { t: 16, send: "mcagi dump" },
    { t: 16, bot: "/mcagi dump" }, // player source: broadcast must reach the bot's chat
    { t: 22, send: "mcagi strat dummy off" },
    { t: 24, send: "mcagi dump" }, // killswitch visible in dump
    { t: 30, quit: true }, // loggedOut window
    { t: 36, send: "mcagi dump" }, // players=0, squads dissolved
];

export const checks = [
    { name: "loggedIn → players=1", ok: (c) => c.consoleHas(/mobs=\d+ players=1/) },
    { name: "squad forms around real player", ok: (c) => c.consoleHas(/players=1 squads=[1-9]/) },
    {
        name: "strat commits",
        ok: (c) => c.linesMatching(/strat=[a-z_]+/).some((l) => /phase=executing/.test(l)),
        detail: (c) => (c.linesMatching(/strat=/)[0] ?? "no strat line").slice(-90),
    },
    { name: "killswitch line", ok: (c) => c.consoleHas(/killswitches: dummy/) },
    {
        name: "chat broadcast reached bot",
        ok: (c) => c.chatHas(/mobs=\d+ players=1/),
        detail: (c) => `${c.chats.length} chat msgs`,
    },
    { name: "bot saw detail lines", ok: (c) => c.chatHas(/enabled=true tier=/) },
    { name: "ops clean (no op failed)", ok: (c) => !c.sawOpFailed },
    { name: "loggedOut → players=0", ok: (c) => c.consoleHas(/players=0/) },
    {
        name: "squad dissolved after target left",
        ok: (c) => c.linesMatching(/mobs=\d+ players=0/).some((l) => /squads=0/.test(l)),
    },
];