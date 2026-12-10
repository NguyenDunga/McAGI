/**
 * scenarios.ts — shipped acceptance scenarios (design/20 §7), ported from
 * the retired CLI walks. Same doctrine: steps anchored in seconds, checks
 * evaluated against the capture bus after a settle window, no auto-retry.
 * The in-game m1 walk replaces the bot-join/bot-quit proofs with the
 * in-game equivalents (spawn → form → commit → killswitch → clear →
 * dissolve); quit-dissolve stays covered by manual arena observation.
 * Pure data + pure check predicates — vitest-tested without a server.
 */
import { HOSTILE_MOBS } from "./actions.js";
import { M3_SCENARIO } from "./scenariosM3.js";
import type { VCheck, VScenario, VStep } from "./verify.js";

function clearSteps(t: number): VStep[] {
    return HOSTILE_MOBS.map((m) => ({ t, cmd: `kill @e[type=minecraft:${m}]` }));
}

function spawnSteps(t: number, mob: string, n: number): VStep[] {
    const out: VStep[] = [];
    for (let i = 0; i < n; i++)
        out.push({ t, cmd: `execute at {player} run summon minecraft:${mob} ~2 ~ ~` });
    return out;
}

const m1Steps: VStep[] = [
    { t: 1, cmd: "time set night" },
    { t: 1, cmd: "gamerule doMobSpawning false" },
    { t: 1, cmd: "effect give {player} minecraft:resistance 300 4" },
].concat(
    clearSteps(1),
    spawnSteps(2, "zombie", 6),
    [
        { t: 9, cmd: "mcagi dump" },
        { t: 15, cmd: "mcagi dump" },
        { t: 21, cmd: "mcagi dump" },
        { t: 23, cmd: "mcagi strat dummy off" },
        { t: 25, cmd: "mcagi dump" },
    ],
    clearSteps(27),
    [{ t: 32, cmd: "mcagi dump" }],
);

const m1Checks: VCheck[] = [
    { name: "player registered (players=1)", ok: (v) => v.has(/mobs=\d+ players=1/) },
    { name: "squad forms around player", ok: (v) => v.has(/players=1 squads=[1-9]/) },
    {
        name: "strat commits and executes",
        ok: (v) => v.matching(/strat=[a-z_]+/).some((l) => /phase=executing/.test(l)),
    },
    { name: "killswitch visible in dump", ok: (v) => v.has(/killswitches: dummy/) },
    {
        name: "ops clean — zero fail-open errors",
        ok: (v) => v.errorCount() === 0,
        detail: (v) => (v.errors().length > 0 ? v.errors().slice(0, 2).join(" | ") : "clean"),
    },
    {
        name: "squad dissolves after clear",
        ok: (v) => v.matching(/mobs=0 players=1/).some((l) => /squads=0/.test(l)),
    },
];

const cmdWalkSteps: VStep[] = [
    { t: 1, cmd: "time set night" },
    { t: 1, cmd: "gamerule doMobSpawning false" },
].concat(clearSteps(1), spawnSteps(2, "zombie", 2), [
    { t: 6, cmd: "mcagi dump" },
    { t: 8, cmd: "mcagi tier 4" },
    { t: 9, cmd: "mcagi dump" },
    { t: 11, cmd: "mcagi config squadCap 4" },
    { t: 12, cmd: "mcagi config squadCap -1" }, // rejected — watch the reply
    { t: 14, cmd: "mcagi strat dummy off" },
    { t: 15, cmd: "mcagi strat dummy on" },
    { t: 16, cmd: "mcagi strat nonexistent off" }, // fail-open: stays enabled
    { t: 18, cmd: "mcagi schema" },
    { t: 20, cmd: "mcagi reload" },
    { t: 22, cmd: "mcagi dump" },
]);

export const SCENARIOS: Record<string, VScenario> = {
    m1: {
        name: "m1",
        blurb: "M1 acceptance: form → commit → killswitch → clear → dissolve",
        steps: m1Steps,
        checks: m1Checks,
    },
    "m1-commands": {
        name: "m1-commands",
        blurb: "interactive walk over every /mcagi surface, no assertions",
        steps: cmdWalkSteps,
        checks: [],
    },
    m3: M3_SCENARIO,
};

export const SCENARIO_NAMES = Object.keys(SCENARIOS);

export function scenarioByName(name: string): VScenario | null {
    return SCENARIOS[name] ?? null;
}
