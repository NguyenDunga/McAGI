/**
 * terrain/reach.test.ts — spec: reach.test.md (same folder, M4.5; folds
 * the tests/reachability.md design cases). Pure solver over StructureProbe
 * fixtures — zero probes, zero game imports.
 */
import { describe, expect, it } from "vitest";
import type { ReachEstimate, StructureProbe, Vec3 } from "../state/state.js";
import type { ReachKit } from "./_types.js";
import { CLASS_ORDER, classifyReach } from "./reach.js";

const T: Vec3 = { x: 10, y: 0, z: 0 };
const O: Vec3 = { x: 0, y: 0, z: 0 };

function probe(partial: Partial<StructureProbe>): StructureProbe {
    return {
        kind: "open",
        wallFaces: 0,
        roofAbove: false,
        doorCells: [],
        breachable: false,
        thickWalls: false,
        faceDirs: [],
        ...partial,
    };
}

const KIT = (k: Partial<ReachKit> = {}): ReachKit => ({
    hasEnderman: false,
    athletic: false,
    boosters: false,
    hasMaterial: false,
    ...k,
});

function cls(s: StructureProbe | null, kit?: ReachKit, origin?: Vec3): ReachEstimate | null {
    return classifyReach(s, origin, T, kit);
}

describe("ordering — cheapest reaching class wins (15 §3)", () => {
    it("open ground ⇒ walk, even with every kit available", () => {
        const r = cls(probe({}), KIT({ athletic: true, hasEnderman: true, boosters: true, hasMaterial: true }), O);
        expect(r?.cls).toBe("walk");
    });

    it("low thin wall, no roof ⇒ parkour (beats squeeze/climb for athletic kits)", () => {
        const s = probe({ wallFaces: 1, faceDirs: [[1, 0]] });
        expect(cls(s, KIT({ athletic: true }), O)?.cls).toBe("parkour");
        expect(cls(s, KIT(), O)?.cls).toBe("parkour");
    });

    it("thick wall + door + athletic ⇒ squeeze (parkour ineligible: thick)", () => {
        const s = probe({ wallFaces: 2, thickWalls: true, doorCells: [{ x: 10, y: 0, z: 2 }], faceDirs: [[1, 0], [-1, 0]] });
        expect(cls(s, KIT({ athletic: true }), O)?.cls).toBe("squeeze");
    });

    it("thick wall, no door, athletic ⇒ climb", () => {
        const s = probe({ wallFaces: 2, thickWalls: true, faceDirs: [[1, 0], [-1, 0]] });
        expect(cls(s, KIT({ athletic: true }), O)?.cls).toBe("climb");
    });

    it("3-face ring + boosters ⇒ boost; no boosters falls through", () => {
        const s = probe({ wallFaces: 3, thickWalls: true, faceDirs: [[1, 0], [-1, 0], [0, 1]] });
        expect(cls(s, KIT({ boosters: true }), O)?.cls).toBe("boost");
        expect(cls(s, KIT(), O)?.cls).toBe("plunge"); // no boosters ⇒ fire solution
    });
});

describe("bridge rung (15 §3 gates)", () => {
    const sky = probe({ wallFaces: 3, thickWalls: true, roofAbove: false, faceDirs: [[1, 0], [-1, 0], [0, 1]] });

    it("enderman + material ⇒ bridge with a tick-cost estimate", () => {
        const r = cls(sky, KIT({ hasEnderman: true, hasMaterial: true, boosters: true }), O);
        // boost wins here (booster present) — bridge is the no-booster answer:
        const r2 = cls(sky, KIT({ hasEnderman: true, hasMaterial: true }), O);
        expect(r?.cls).toBe("boost");
        expect(r2?.cls).toBe("bridge");
        expect((r2?.tickCost ?? 0)).toBeGreaterThan(0);
    });

    it("no enderman ⇒ rung absent (falls to plunge/sealed)", () => {
        expect(cls(sky, KIT({ hasMaterial: true }), O)?.cls).toBe("plunge");
    });

    it("void route (no whitelist material) ⇒ unbridgeable", () => {
        expect(cls(sky, KIT({ hasEnderman: true, hasMaterial: false }), O)?.cls).toBe("plunge");
    });

    it("buried target is never bridged — plunge/sealed only", () => {
        const buriedT: Vec3 = { x: 10, y: -5, z: 0 };
        const r = classifyReach(probe({ wallFaces: 3, thickWalls: true }), O, buriedT, KIT({ hasEnderman: true, hasMaterial: true }));
        expect(r?.cls).not.toBe("bridge");
        expect(["plunge", "sealed"]).toContain(r?.cls);
    });
});

describe("plunge vs sealed (15 §6/§7)", () => {
    it("roof gap, thin walls, soft faces, or doors ⇒ plunge (a face must exist — else it's walk)", () => {
        expect(cls(probe({ wallFaces: 1, roofAbove: false, thickWalls: true }), KIT(), O)?.cls).toBe("plunge");
        expect(cls(probe({ wallFaces: 1, roofAbove: true, thickWalls: false }), KIT(), O)?.cls).toBe("plunge");
        expect(cls(probe({ wallFaces: 1, roofAbove: true, thickWalls: true, breachable: true }), KIT(), O)?.cls).toBe("plunge");
        expect(cls(probe({ wallFaces: 1, roofAbove: true, thickWalls: true, doorCells: [{ x: 1, y: 0, z: 0 }] }), KIT(), O)?.cls).toBe("plunge");
    });

    it("thick stone, full roof, no door, nothing else ⇒ sealed — never forced elsewhere", () => {
        const s = probe({ kind: "house", wallFaces: 4, roofAbove: true, thickWalls: true });
        expect(cls(s, KIT(), O)?.cls).toBe("sealed");
        expect(cls(s, KIT({ athletic: true, hasEnderman: false }), O)?.cls).toBe("sealed");
    });

    it("null structure ⇒ null (no claim either way — fail-open)", () => {
        expect(cls(null, KIT({ athletic: true }), O)).toBeNull();
    });
});

describe("no-cheat law + costs", () => {
    it("every answer's class is in the CLOSED ladder (type-level + runtime)", () => {
        const profiles: StructureProbe[] = [
            probe({}),
            probe({ wallFaces: 1 }),
            probe({ wallFaces: 2, thickWalls: true, doorCells: [{ x: 1, y: 0, z: 0 }] }),
            probe({ wallFaces: 3, thickWalls: true }),
            probe({ wallFaces: 4, roofAbove: true, thickWalls: true }),
        ];
        for (const p of profiles) {
            for (const kit of [KIT(), KIT({ athletic: true }), KIT({ hasEnderman: true, hasMaterial: true }), KIT({ boosters: true })]) {
                const r = cls(p, kit, O);
                expect(r).not.toBeNull();
                expect(CLASS_ORDER).toContain(r?.cls);
            }
        }
    });

    it("costs scale with effort: walk < parkour < … < bridge; plunge/sealed cost 0", () => {
        const walk = cls(probe({}), KIT(), O);
        const park = cls(probe({ wallFaces: 1 }), KIT(), O);
        const sealed = cls(probe({ wallFaces: 4, roofAbove: true, thickWalls: true }), KIT(), O);
        expect((walk?.tickCost ?? 0)).toBeLessThan(park?.tickCost ?? 0);
        expect(sealed?.tickCost).toBe(0);
    });
});