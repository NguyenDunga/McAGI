/**
 * config/config.test.ts — spec: config.test.md (same folder).
 * Imports config.ts only. Every test starts from resetConfig().
 */
import { describe, expect, it, beforeEach } from "vitest";
import {
    applyTier,
    current,
    isStratEnabled,
    resetConfig,
    set,
    setStrat,
    TIER_PRESETS,
} from "./config.js";

beforeEach(() => resetConfig());

describe("defaults", () => {
    it("match config.md exactly", () => {
        expect(current.squadCap).toBe(6);
        expect(current.cohesionRadius).toBe(20);
        expect(current.rescanInterval).toBe(40);
        expect(current.rescoreInterval).toBe(20);
        expect(current.predictWindow).toBe(40);
        expect(current.enabled).toBe(true);
    });
});

describe("tiers", () => {
    it("applyTier applies preset knobs, leaves absent ones unchanged", () => {
        const before = current.squadCap;
        expect(applyTier(5)).toBe(true);
        expect(current.tier).toBe(5);
        expect(current.rescoreInterval).toBe(TIER_PRESETS[5].rescoreInterval);
        expect(current.squadCap).toBe(before);
    });

    it("reactionTicks and cooldownMult are monotonic decreasing 1→5", () => {
        let prevR = Infinity;
        let prevC = Infinity;
        for (const t of [1, 2, 3, 4, 5] as const) {
            const p = TIER_PRESETS[t];
            expect(p.reactionTicks!).toBeLessThan(prevR);
            expect(p.cooldownMult!).toBeLessThan(prevC);
            prevR = p.reactionTicks!;
            prevC = p.cooldownMult!;
        }
        applyTier(5);
        expect(current.rescoreInterval).toBe(10);
    });

    it("invalid tiers rejected, config untouched", () => {
        const tier = current.tier;
        for (const bad of [0, 6, 1.5, "3", null]) {
            expect(applyTier(bad as number)).toBe(false);
        }
        expect(current.tier).toBe(tier);
    });
});

describe("validated setters", () => {
    it("accepts valid values", () => {
        expect(set("squadCap", 8)).toBe(true);
        expect(current.squadCap).toBe(8);
        expect(set("enabled", false)).toBe(true);
        expect(current.enabled).toBe(false);
    });

    it("rejects unknown keys, bad types, non-positive numbers — untouched", () => {
        const cap = current.squadCap;
        expect(set("squadCap", -1)).toBe(false);
        expect(set("cohesionRadius", "abc")).toBe(false);
        expect(set("nope", 1)).toBe(false);
        expect(current.squadCap).toBe(cap);
        expect(current.cohesionRadius).toBe(20);
    });
});

describe("kill switches", () => {
    it("unknown strat key is enabled (fail-open)", () => {
        expect(isStratEnabled("never_registered")).toBe(true);
    });

    it("setStrat toggles; resetConfig restores all", () => {
        setStrat("dummy", false);
        expect(isStratEnabled("dummy")).toBe(false);
        setStrat("dummy", true);
        expect(isStratEnabled("dummy")).toBe(true);
        setStrat("dummy", false);
        resetConfig();
        expect(isStratEnabled("dummy")).toBe(true);
    });
});
