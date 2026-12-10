// schema.mjs — command grammar + live-schema fetch/parse (design/20 §3).
// FALLBACK is the no-server autocomplete source; tools/cli/schema.test.ts
// locks it against the pure config/strat registries so it can never drift.
export const SUBS = ["tier", "config", "strat", "dump", "reload", "schema"];
export const TIERS = [1, 2, 3, 4, 5];
export const MOBS = ["zombie", "skeleton", "creeper", "spider", "enderman"];

export const CONFIG_KEYS = [
    "enabled", "tier", "squadCap", "cohesionRadius", "groupRadius",
    "splitMinSquad", "reactionTicks", "cooldownMult", "rescoreInterval",
    "rescanInterval", "maxNudgeSpeed", "predictWindow", "jumpPower",
    "stuckTicks", "obstacleScanDepth", "slotTolerance",
];

// Registry order (append-only upstream); set-equality is what matters.
export const STRAT_KEYS = [
    "dummy", "zombie", "skeleton", "zombie_skeleton", "creeper",
    "zombie_creeper", "skeleton_creeper", "skeleton_skeleton_creeper",
    "skeleton_zombie_creeper", "enderman_solo", "enderman_squad",
    "enderman_skeleton", "enderman_creeper", "enderman_zombie", "spider",
    "spider_spider", "spider_skeleton", "spider_creeper", "spider_zombie",
    "baby_zombie", "baby_zombie_spider", "baby_zombie_skeleton",
    "baby_zombie_zombie", "baby_zombie_creeper", "zombie_skeleton_skeleton",
    "zombie_zombie", "creeper_creeper", "skeleton_skeleton",
    "zombie_skeleton_spider", "zombie_zombie_skeleton_skeleton_creeper",
    "spider_zombie_skeleton_skeleton_creeper", "zombie_skeleton_creeper",
    "full_squad",
];

export const FALLBACK = {
    version: "v1", subs: SUBS, tiers: TIERS, keys: CONFIG_KEYS, strats: STRAT_KEYS,
};

/** Parse `/mcagi schema` chat lines; null when the bundle predates it. */
export function parseSchema(lines) {
    if (!lines.some((l) => /^schema v\d+/.test(l))) return null;
    const out = { version: "v1", subs: [], tiers: [], keys: [], strats: [] };
    for (const l of lines) {
        for (const p of Object.keys(out)) {
            if (Array.isArray(out[p]) && l.startsWith(p + ":")) {
                out[p].push(...l.slice(p.length + 1).trim().split(/\s+/).filter(Boolean));
            }
        }
    }
    out.tiers = out.tiers.map(Number);
    return out;
}

/** Ask the live server for its schema; FALLBACK when it can't answer. */
export async function fetchSchema(session, waitMs = 1500) {
    const got = [];
    const off = session.onChat((m) => got.push(m));
    session.as("mcagi schema");
    await new Promise((r) => setTimeout(r, waitMs));
    off();
    return parseSchema(got) ?? FALLBACK;
}