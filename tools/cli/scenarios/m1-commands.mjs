// m1-commands.mjs — interactive walk over every /mcagi surface, no asserts.
// Use with `mcagi run m1-commands` to watch the server respond by hand.
export const name = "m1-commands";

export const steps = [
    { t: 2, send: "time set night" },
    { t: 2, send: "gamerule doMobSpawning false" },
    { t: 2, send: "kill @e[type=minecraft:zombie]" },
    { t: 2, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 4, send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" },
    { t: 6, bot: "/mcagi dump" },
    { t: 8, send: "mcagi tier 4" },
    { t: 9, send: "mcagi dump" },
    { t: 11, send: "mcagi config squadCap 4" },
    { t: 12, send: "mcagi config squadCap -1" }, // rejected — watch the reply
    { t: 14, send: "mcagi strat dummy off" },
    { t: 15, send: "mcagi strat dummy on" },
    { t: 16, send: "mcagi strat nonexistent off" }, // fail-open: stays enabled
    { t: 18, send: "mcagi schema" },
    { t: 20, send: "mcagi reload" },
    { t: 22, send: "mcagi dump" },
];

export const checks = [];