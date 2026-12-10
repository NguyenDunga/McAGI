/**
 * mobs/reclaim.test.ts — spec: reclaim.test.md (same folder, M4.5 WP3).
 * Pure ledger + plan logic; no game imports.
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
    PICKUP_RATE_TICKS,
    PICKUP_REACH,
    canPickup,
    dropHeld,
    heldOf,
    reclaimPlan,
    resetReclaim,
    take,
} from "./reclaim.js";
import type { BuildPort } from "./boxplan.js";

const WHITE = new Set(["minecraft:cobblestone", "minecraft:dirt"]);
const FROM = { x: 0, y: 0, z: 0 };

function port(blocks: Record<string, string>): BuildPort {
    const map = new Map(Object.entries(blocks));
    return { whitelist: WHITE, nearby: () => map };
}

beforeEach(() => resetReclaim());

describe("canPickup — whitelist ∩ reach (15 §4)", () => {
    it("whitelist gate: non-whitelist and unknown ids are untouchable", () => {
        const cell = { x: 1, y: 0, z: 0 };
        expect(canPickup(FROM, cell, "minecraft:dirt", WHITE)).toBe(true);
        expect(canPickup(FROM, cell, "minecraft:obsidian", WHITE)).toBe(false); // stone-tier refused
        expect(canPickup(FROM, cell, undefined, WHITE)).toBe(false); // unknown ⇒ untouchable
    });

    it("reach gate: ≤4 euclidean, >4 refused", () => {
        expect(canPickup(FROM, { x: 3, y: 0, z: 0 }, "minecraft:dirt", WHITE)).toBe(true);
        expect(canPickup(FROM, { x: 4, y: 0, z: 0 }, "minecraft:dirt", WHITE)).toBe(true); // boundary
        expect(canPickup(FROM, { x: 0, y: 0, z: 5 }, "minecraft:dirt", WHITE)).toBe(false);
        expect(PICKUP_REACH).toBe(4);
    });
});

describe("held ledger — one block, rate-limited (vanilla truth)", () => {
    it("take records the held block; a second take fails (one at a time)", () => {
        expect(take(7, { x: 1, y: 0, z: 0 }, "minecraft:dirt", 10)).toBe(true);
        expect(heldOf(7)).toEqual({ cell: { x: 1, y: 0, z: 0 }, block: "minecraft:dirt", takenAt: 10 });
        expect(take(7, { x: 2, y: 0, z: 0 }, "minecraft:dirt", 20)).toBe(false); // already carrying
    });

    it("rate limit mirrors placement: <4t since the last pickup refuses", () => {
        expect(take(7, { x: 1, y: 0, z: 0 }, "minecraft:dirt", 10)).toBe(true);
        dropHeld(7);
        expect(take(7, { x: 1, y: 0, z: 0 }, "minecraft:dirt", 10 + PICKUP_RATE_TICKS - 1)).toBe(false);
        expect(take(7, { x: 1, y: 0, z: 0 }, "minecraft:dirt", 10 + PICKUP_RATE_TICKS)).toBe(true);
    });

    it("dropHeld (deterrence / plan end) returns the block and clears the ledger", () => {
        take(7, { x: 1, y: 0, z: 0 }, "minecraft:dirt", 10);
        const h = dropHeld(7);
        expect(h?.block).toBe("minecraft:dirt");
        expect(heldOf(7)).toBeNull();
        expect(dropHeld(7)).toBeNull(); // idempotent
    });
});

describe("reclaimPlan — strip faces, nearest first, bounded (15 §4)", () => {
    it("sorted nearest-first, whitelist-filtered through the port", () => {
        const p = port({ "3,0,0": "minecraft:dirt", "1,0,0": "minecraft:obsidian", "0,1,0": "minecraft:cobblestone" });
        const plan = reclaimPlan(FROM, [{ x: 3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }], p);
        expect(plan.map((c) => c.block)).toEqual(["minecraft:cobblestone", "minecraft:dirt"]); // nearest-first; obsidian refused
        expect(plan[0]?.cell).toEqual({ x: 0, y: 1, z: 0 });
        expect(plan[1]?.cell).toEqual({ x: 3, y: 0, z: 0 });
    });

    it("empty wall list ⇒ empty plan; all-refused ⇒ empty plan", () => {
        const p = port({ "1,0,0": "minecraft:obsidian" });
        expect(reclaimPlan(FROM, [], p)).toEqual([]);
        expect(reclaimPlan(FROM, [{ x: 1, y: 0, z: 0 }], p)).toEqual([]);
    });
});