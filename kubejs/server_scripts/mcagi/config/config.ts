/**
 * config.ts — all knobs, tier presets, per-strat kill switches
 * (plans/M1/config.plan.md, kubejs/.../config.md). Pure data + validated
 * setters — no behavior lives here. No fairness/mercy knobs exist (R3).
 */

export interface Config {
    enabled: boolean;
    tier: 1 | 2 | 3 | 4 | 5;
    squadCap: number; // 6
    cohesionRadius: number; // 20
    groupRadius: number; // 20 — inert in M1 (19)
    splitMinSquad: number; // 4 — inert in M1 (19)
    reactionTicks: number; // 12 → 1 across tiers
    cooldownMult: number; // 1.6 → 0.4
    rescoreInterval: number; // 20 (tier 5 = 10)
    rescanInterval: number; // 40
    maxNudgeSpeed: number; // 0.15 b/t
    predictWindow: number; // 40
    jumpPower: number; // 0.42 — L4 on-demand jump (09)
    stuckTicks: number; // 6 — stuck-break FSM divergence window (09)
    obstacleScanDepth: number; // 2 — parkour probe depth (09)
    slotTolerance: number; // 0.5 b — orbit-slot arrival tolerance (09)
    strats: Record<string, boolean>;
}

const DEFAULTS: Config = {
    enabled: true,
    tier: 3,
    squadCap: 6,
    cohesionRadius: 20,
    groupRadius: 20,
    splitMinSquad: 4,
    reactionTicks: 5,
    cooldownMult: 1.0,
    rescoreInterval: 20,
    rescanInterval: 40,
    maxNudgeSpeed: 0.15,
    predictWindow: 40,
    jumpPower: 0.42,
    stuckTicks: 6,
    obstacleScanDepth: 2,
    slotTolerance: 0.5,
    strats: {},
};

/** Pure knob presets merged over the current config by `/mcagi tier`. */
export const TIER_PRESETS: Record<1 | 2 | 3 | 4 | 5, Partial<Config>> = {
    1: { reactionTicks: 12, cooldownMult: 1.6, rescoreInterval: 30 },
    2: { reactionTicks: 9, cooldownMult: 1.3, rescoreInterval: 25 },
    3: { reactionTicks: 6, cooldownMult: 1.0, rescoreInterval: 20 },
    4: { reactionTicks: 3, cooldownMult: 0.7, rescoreInterval: 15 },
    5: { reactionTicks: 1, cooldownMult: 0.4, rescoreInterval: 10 },
};

export const current: Config = structuredClone(DEFAULTS);

function isTier(v: unknown): v is 1 | 2 | 3 | 4 | 5 {
    return v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
}

const NUMERIC_KEYS = [
    "squadCap",
    "cohesionRadius",
    "groupRadius",
    "splitMinSquad",
    "reactionTicks",
    "cooldownMult",
    "rescoreInterval",
    "rescanInterval",
    "maxNudgeSpeed",
    "predictWindow",
    "jumpPower",
    "stuckTicks",
    "obstacleScanDepth",
    "slotTolerance",
] as const;

/** Machine-readable key list — `/mcagi schema` + CLI autocomplete (20 §3). */
export const CONFIG_KEYS: readonly string[] = ["enabled", "tier"].concat(NUMERIC_KEYS);
export const TIERS: readonly number[] = [1, 2, 3, 4, 5];

/** Typed + validated. Unknown key / bad value ⇒ false, config untouched. */
export function set(key: string, value: unknown): boolean {
    if (key === "enabled") {
        if (typeof value === "boolean") current.enabled = value;
        return typeof value === "boolean";
    }
    if (key === "tier") {
        if (isTier(value)) current.tier = value;
        return isTier(value);
    }
    if (
        (NUMERIC_KEYS as readonly string[]).includes(key) &&
        typeof value === "number" &&
        value > 0
    ) {
        (current as unknown as Record<string, number>)[key] = value;
        return true;
    }
    return false;
}

export function applyTier(t: number): boolean {
    if (!isTier(t)) return false;
    Object.assign(current, TIER_PRESETS[t], { tier: t });
    return true;
}

/** Kill switches only ever subtract — unknown key ⇒ enabled (fail-open). */
export function isStratEnabled(key: string): boolean {
    return current.strats[key] !== false;
}

export function setStrat(key: string, on: boolean): void {
    current.strats[key] = on;
}

export function resetConfig(): void {
    Object.assign(current, structuredClone(DEFAULTS));
}
