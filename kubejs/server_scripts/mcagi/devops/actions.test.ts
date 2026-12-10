/**
 * actions.test.ts — operator-console plan builders (design/20 §6).
 * Pure: plans are data; nothing here touches the game.
 */
import { describe, expect, it } from "vitest";
import {
    HOSTILE_MOBS,
    clearPlan,
    isHostileMob,
    prepPlan,
    resolvePlayer,
    spawnPlan,
} from "./actions.js";

describe("HOSTILE_MOBS", () => {
    it("is exactly the 5 registered v1 types", () => {
        expect([...HOSTILE_MOBS].sort()).toEqual(
            ["creeper", "enderman", "skeleton", "spider", "zombie"].sort(),
        );
    });
    it("isHostileMob accepts the 5 and nothing else", () => {
        for (const m of HOSTILE_MOBS) expect(isHostileMob(m)).toBe(true);
        expect(isHostileMob("cow")).toBe(false);
        expect(isHostileMob("")).toBe(false);
    });
});

describe("spawnPlan", () => {
    it("one summon per mob, player-relative, {player} placeholder", () => {
        const cmds = spawnPlan("zombie", 3);
        expect(cmds).toHaveLength(3);
        for (const c of cmds) {
            expect(c).toBe("execute at {player} run summon minecraft:zombie ~2 ~ ~");
        }
    });
    it("clamps count into [1, 32] and floors fractions", () => {
        expect(spawnPlan("zombie", 0)).toHaveLength(1);
        expect(spawnPlan("zombie", -5)).toHaveLength(1);
        expect(spawnPlan("zombie", 99)).toHaveLength(32);
        expect(spawnPlan("zombie", 2.7)).toHaveLength(2);
    });
});

describe("prepPlan / clearPlan", () => {
    it("prep: night, no natural spawns, resistance on {player}", () => {
        const p = prepPlan();
        expect(p).toContain("time set night");
        expect(p).toContain("gamerule doMobSpawning false");
        expect(p.some((c) => c.startsWith("effect give {player} minecraft:resistance"))).toBe(true);
    });
    it("clear: one kill per hostile type", () => {
        expect(clearPlan()).toHaveLength(HOSTILE_MOBS.length);
        for (const m of HOSTILE_MOBS) {
            expect(clearPlan()).toContain(`kill @e[type=minecraft:${m}]`);
        }
    });
});

describe("resolvePlayer", () => {
    it("substitutes every {player} occurrence", () => {
        expect(resolvePlayer(["a {player} b {player}"], "Steve")).toEqual(["a Steve b Steve"]);
        expect(resolvePlayer([], "Steve")).toEqual([]);
    });
});
