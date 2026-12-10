/**
 * scenariosM3.ts — the M3 artillery acceptance walk (plans/M3 gate):
 * zombie_creeper (launch/trapdoor) + skeleton_creeper (airburst/line-clear)
 * committed as isolated pairs (solo competitors killswitched off), with the
 * capture-bus checks that lock the gate: live fuse primes, fling arrival
 * within ±2t of the solver prediction, terrain scans within the ≤40-probe
 * budget, zero fail-open errors. Pure data — vitest-tested headless.
 */
import { HOSTILE_MOBS } from "./actions.js";
import type { VCheck, VScenario, VStep } from "./verify.js";

function clearSteps(t: number): VStep[] {
    return HOSTILE_MOBS.map((m) => ({ t, cmd: `kill @e[type=minecraft:${m}]` }));
}

const m3Steps: VStep[] = [
    { t: 1, cmd: "time set night" },
    { t: 1, cmd: "gamerule doMobSpawning false" },
    { t: 1, cmd: "effect give {player} minecraft:resistance 300 4" },
    { t: 1, cmd: "mcagi tier 4" },
    // isolate the artillery keys — solo competitors would out-tie-break
    { t: 1, cmd: "mcagi strat zombie off" },
    { t: 1, cmd: "mcagi strat creeper off" },
    { t: 1, cmd: "mcagi strat skeleton off" },
    // built arena (user directive: consistent every run). A hollow bedrock
    // box — solid shell then hollow interior — guarantees floor + clear air +
    // walls that contain the pair. Bedrock is blast-proof: the launch
    // detonates inside. Small (±6) so it fits the bot's loaded chunk.
    // NOTE: `~+N` is NOT valid relative syntax here ("Expected double") —
    // plain `~N` is the supported form (user-proven 2026-12-10).
    { t: 1, cmd: "execute at {player} run fill ~-6 ~-1 ~-6 ~6 ~8 ~6 minecraft:bedrock" },
    { t: 1, cmd: "execute at {player} run fill ~-5 ~ ~-5 ~5 ~7 ~5 minecraft:air" },
].concat(
    clearSteps(1),
    // wave 1: zombie_creeper pair, spawned near the box centre (the bot's own
    // loaded chunk ⇒ the floor/air fills there are reliable).
    [
        { t: 2, cmd: "execute at {player} run summon minecraft:zombie ~1 ~1 ~" },
        { t: 2, cmd: "execute at {player} run summon minecraft:creeper ~2 ~1 ~" },
        { t: 8, cmd: "mcagi dump" },
        { t: 14, cmd: "mcagi dump" },
    ],
    clearSteps(16),
    // wave 2: skeleton_creeper pair (airburst/line-clear)
    [
        { t: 18, cmd: "execute at {player} run summon minecraft:skeleton ~1 ~1 ~" },
        { t: 18, cmd: "execute at {player} run summon minecraft:creeper ~2 ~1 ~" },
        { t: 24, cmd: "mcagi dump" },
        { t: 30, cmd: "mcagi dump" },
    ],
    clearSteps(32),
    // leave the world as found
    [
        { t: 34, cmd: "mcagi strat zombie on" },
        { t: 34, cmd: "mcagi strat creeper on" },
        { t: 34, cmd: "mcagi strat skeleton on" },
        { t: 34, cmd: "gamerule doMobSpawning true" },
        { t: 34, cmd: "mcagi tier 3" },
        { t: 34, cmd: "mcagi dump" },
    ],
);

const ERR_RE = /fling-arrival uid=\d+ t=\d+ err=(-?\d+)t/;
const PROBE_RE = /terrain scan probes=(\d+)/;

const m3Checks: VCheck[] = [
    {
        name: "artillery strat commits (zombie_creeper / skeleton_creeper)",
        ok: (v) => v.has(/strat=(zombie_creeper|skeleton_creeper)/),
    },
    { name: "fuse primes live (setSwellDir + NBT route)", ok: (v) => v.has(/fuse-prime uid=\d+ t=\d+ fuse=\d+/) },
    {
        name: "fling arrival within ±2t of solver prediction",
        ok: (v) => {
            const lines = v.matching(ERR_RE);
            if (lines.length === 0) return false;
            return lines.every((l) => {
                const m = ERR_RE.exec(l);
                return m !== null && Math.abs(Number(m[1])) <= 2;
            });
        },
        detail: (v) => String(v.matching(ERR_RE).length) + " arrivals in window",
    },
    {
        name: "terrain scan within ≤40-probe budget",
        ok: (v) => {
            const lines = v.matching(PROBE_RE);
            if (lines.length === 0) return false;
            return lines.every((l) => {
                const m = PROBE_RE.exec(l);
                const n = m !== null ? Number(m[1]) : -1;
                return n >= 1 && n <= 40;
            });
        },
        detail: (v) => String(v.matching(PROBE_RE).length) + " scans in window",
    },
    {
        name: "ops clean — zero fail-open errors",
        ok: (v) => v.errorCount() === 0,
        detail: (v) => (v.errors().length > 0 ? (v.errors()[0] as string) : "clean"),
    },
];

export const M3_SCENARIO: VScenario = {
    name: "m3",
    blurb: "M3 artillery acceptance: pairs commit, fuse lives, ±2t arrival, scan budget",
    steps: m3Steps,
    checks: m3Checks,
};